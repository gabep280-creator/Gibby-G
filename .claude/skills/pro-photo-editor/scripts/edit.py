#!/usr/bin/env python3
"""Pro photo finishing pipeline.

Takes straight-out-of-camera (or phone) photos and finishes them the way a
high-end photographer's retoucher would: balanced white and exposure, recovered
highlights and opened shadows, a graded "look", natural skin retouching that keeps
pores, subject light, vignette, output sharpening and optional film grain.

Usage:
  edit.py IN [IN ...] -o OUTDIR [--look NAME|path.json] [--set key=value ...]
          [--strength 0..1] [--web] [--report]

`--set` takes JSON values: --set contrast=25 --set 'split_shadows=[200,20]'
--set 'hsl={"orange":{"sat":-8,"lum":6}}'
"""
import argparse
import io
import json
import math
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageCms, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
LOOKS_DIR = os.path.normpath(os.path.join(HERE, "..", "looks"))

try:  # iPhone HEIC
    import pillow_heif
    pillow_heif.register_heif_opener()
except Exception:  # pragma: no cover
    pass

RAW_EXT = {".cr2", ".cr3", ".nef", ".arw", ".dng", ".raf", ".orf", ".rw2", ".pef", ".srw"}

DEFAULTS = {
    # --- white balance & exposure (linear light) ---
    "auto_black": 0.8,       # 0..1 set a true black point (removes haze / washed-out shadows)
    "auto_wb": 0.5,          # 0..1 strength of automatic neutral balance
    "skin_tone": 0.8,        # 0..1 steer skin toward a healthy hue/chroma (vectorscope skin line)
    "skin_hue": 52,          # target skin hue angle in Lab degrees (lower = pinker, higher = more golden)
    "temp": 0.0,             # -100..100, + is warmer
    "tint": 0.0,             # -100..100, + is magenta
    "auto_exposure": 0.7,    # 0..1 strength pulling the subject to exposure_target
    "exposure_target": 0.52, # target subject luminance (display 0..1); face if found
    "exposure": 0.0,         # manual EV on top
    # --- tone ---
    "highlights": -30,       # -100..100 local (halo-free) highlight recovery
    "shadows": 25,           # -100..100 local shadow lift
    "whites": 8,             # -100..100
    "blacks": -6,            # -100..100 (negative = deeper)
    "contrast": 15,          # -100..100 S-curve
    "matte": 0.0,            # 0..0.15 lifted, faded blacks
    "rolloff": 0.0,          # 0..0.1 creamy, pulled-in whites
    "clarity": 12,           # -100..100 mid-frequency punch, kept off skin
    "texture": 8,            # -100..100 fine detail, kept off skin
    # --- color ---
    "vibrance": 15,          # -100..100 boosts muted colors, protects skin
    "saturation": 0,         # -100..100
    "hsl": {},               # {"orange": {"hue": 0, "sat": -5, "lum": 4}, ...}
    "split_shadows": [0, 0], # [hue deg, amount 0..100]
    "split_highlights": [0, 0],
    "bw": False,
    "bw_mix": [0.36, 0.53, 0.11],  # linear R,G,B weights for B&W conversion
    # --- people ---
    "skin_smooth": 0.35,     # 0..1 frequency-separation smoothing (pores kept)
    "blemish": 0.6,          # 0..1 small dark spot removal on skin
    "skin_even": 0.3,        # 0..1 evens out blotchy redness
    "eye_pop": 0.3,          # 0..1 iris/eye-white brightening and crispness
    "subject_light": 0.15,   # 0..1 dodge on the subject
    "bg_burn": 0.10,         # 0..1 darken surroundings for separation
    # --- finishing ---
    "vignette": 0.15,        # 0..1
    "glow": 0.0,             # 0..1 highlight bloom
    "grain": 0.0,            # 0..1 film grain
    "sharpen": 0.6,          # 0..1 output sharpening (edge-masked, skin-protected)
}

HUE_BANDS = {"red": 0, "orange": 30, "yellow": 60, "green": 120,
             "aqua": 180, "blue": 220, "purple": 275, "magenta": 320}


# ----------------------------------------------------------------- color math
def srgb_to_lin(x):
    x = np.maximum(x, 0)
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4).astype(np.float32)


def lin_to_srgb(x):
    x = np.maximum(x, 0)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(x, 1 / 2.4) - 0.055).astype(np.float32)


def lum_lin(rgb):
    return (0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]).astype(np.float32)


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def box(x, r):
    return cv2.boxFilter(x, -1, (2 * r + 1, 2 * r + 1), borderType=cv2.BORDER_REFLECT)


def guided(I, p, r, eps, s=4):
    """Fast guided filter. I: HxW guide, p: HxW or HxWxC input."""
    h, w = I.shape[:2]
    s = max(1, min(s, r))
    sw, sh = max(1, w // s), max(1, h // s)
    Is = cv2.resize(I, (sw, sh), interpolation=cv2.INTER_AREA)
    ps = cv2.resize(p, (sw, sh), interpolation=cv2.INTER_AREA)
    rs = max(1, r // s)
    if ps.ndim == 3:
        Ie = Is[..., None]
    else:
        Ie = Is
    mI = box(Is, rs)
    mp = box(ps, rs)
    mIe = mI[..., None] if ps.ndim == 3 else mI
    cov = box(ps * Ie, rs) - mIe * mp
    var = box(Is * Is, rs) - mI * mI
    vare = var[..., None] if ps.ndim == 3 else var
    a = cov / (vare + eps)
    b = mp - a * mIe
    a = cv2.resize(box(a, rs), (w, h), interpolation=cv2.INTER_LINEAR)
    b = cv2.resize(box(b, rs), (w, h), interpolation=cv2.INTER_LINEAR)
    Ib = I[..., None] if p.ndim == 3 else I
    return (a * Ib + b).astype(np.float32)


def gblur(x, sigma):
    if sigma <= 0.3:
        return x
    return cv2.GaussianBlur(x, (0, 0), sigma, borderType=cv2.BORDER_REFLECT)


# ------------------------------------------------------------------- loading
def load(path):
    ext = os.path.splitext(path)[1].lower()
    exif = None
    if ext in RAW_EXT:
        import rawpy
        with rawpy.imread(path) as raw:
            arr = raw.postprocess(use_camera_wb=True, no_auto_bright=True, output_bps=16,
                                  output_color=rawpy.ColorSpace.sRGB, gamma=(1, 1))
        lin = (arr.astype(np.float32) / 65535.0)
        return lin, None, True
    img = Image.open(path)
    img = ImageOps.exif_transpose(img)
    try:
        ex = img.getexif()
        ex[0x0112] = 1
        exif = ex.tobytes()
    except Exception:
        exif = None
    icc = img.info.get("icc_profile")
    if img.mode not in ("RGB", "I;16", "I;16B"):
        img = img.convert("RGB")
    if icc:
        try:
            src = ImageCms.ImageCmsProfile(io.BytesIO(icc))
            img = ImageCms.profileToProfile(img, src, ImageCms.createProfile("sRGB"), outputMode="RGB")
        except Exception:
            pass
    arr = np.asarray(img.convert("RGB"), dtype=np.float32) / 255.0
    return srgb_to_lin(arr), exif, False


def save(path, srgb, exif, quality=95):
    srgb = np.nan_to_num(srgb, nan=0.0, posinf=1.0, neginf=0.0)
    out = np.clip(srgb + np.random.uniform(-0.5, 0.5, srgb.shape).astype(np.float32) / 255.0, 0, 1)
    img = Image.fromarray((out * 255 + 0.5).astype(np.uint8), "RGB")
    icc = ImageCms.ImageCmsProfile(ImageCms.createProfile("sRGB")).tobytes()
    kw = dict(quality=quality, subsampling=0, optimize=True, icc_profile=icc)
    if exif:
        kw["exif"] = exif
    tmp = path + ".tmp.jpg"
    img.save(tmp, "JPEG", **kw)
    os.replace(tmp, path)
    return img


# ------------------------------------------------------------- detection
def detect_faces(srgb):
    h, w = srgb.shape[:2]
    scale = min(1.0, 1200.0 / max(h, w))
    small = cv2.resize(srgb, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
    gray = cv2.cvtColor((np.clip(small, 0, 1) * 255).astype(np.uint8), cv2.COLOR_RGB2GRAY)
    gray = cv2.equalizeHist(gray)
    md = int(min(small.shape[:2]) * 0.06)
    faces = []
    for name in ("haarcascade_frontalface_default.xml", "haarcascade_profileface.xml"):
        casc = cv2.CascadeClassifier(os.path.join(cv2.data.haarcascades, name))
        for flip in ((False, True) if "profile" in name else (False,)):
            g = cv2.flip(gray, 1) if flip else gray
            for (x, y, fw, fh) in casc.detectMultiScale(g, 1.1, 7, minSize=(md, md)):
                if flip:
                    x = g.shape[1] - x - fw
                faces.append([x / scale, y / scale, fw / scale, fh / scale])
    # non-max suppression
    faces.sort(key=lambda f: -f[2] * f[3])
    keep = []
    for f in faces:
        if all(_iou(f, k) < 0.3 for k in keep):
            keep.append(f)
    if keep:  # drop tiny false positives far smaller than the main face
        big = keep[0][2]
        keep = [f for f in keep if f[2] > big * 0.35]
    return keep[:8]


def validate_faces(srgb, faces):
    """Drop detections whose centre isn't skin-like (orange jackets, wood, pets...)."""
    keep = []
    for f in faces:
        x, y, fw, fh = f
        roi = srgb[int(y + fh * 0.45):int(y + fh * 0.75), int(x + fw * 0.3):int(x + fw * 0.7)]
        if roi.size < 30:
            continue
        lab = cv2.cvtColor(np.clip(roi, 0, 1).astype(np.float32), cv2.COLOR_RGB2Lab).reshape(-1, 3)
        L, a, b = np.median(lab, axis=0)
        hue, ch = math.degrees(math.atan2(b, a)), math.hypot(a, b)
        if not (12 < L < 97 and 3 < ch < 38 and 10 < hue < 105):
            continue
        # structure: a face has darker eyes/brows above brighter cheeks, and real detail
        box = srgb[max(0, int(y)):int(y + fh), max(0, int(x)):int(x + fw)].mean(-1)
        if box.size < 100:
            continue
        hh = box.shape[0]
        eyes = box[int(hh * 0.25):int(hh * 0.45), int(box.shape[1] * 0.15):int(box.shape[1] * 0.85)]
        cheeks = box[int(hh * 0.5):int(hh * 0.7), int(box.shape[1] * 0.25):int(box.shape[1] * 0.75)]
        if eyes.size == 0 or cheeks.size == 0:
            continue
        if box.std() > 0.035 and np.percentile(eyes, 10) < np.median(cheeks) - 0.06:
            keep.append(f)
    return keep


def _iou(a, b):
    ax2, ay2, bx2, by2 = a[0] + a[2], a[1] + a[3], b[0] + b[2], b[1] + b[3]
    iw = max(0, min(ax2, bx2) - max(a[0], b[0]))
    ih = max(0, min(ay2, by2) - max(a[1], b[1]))
    inter = iw * ih
    return inter / (a[2] * a[3] + b[2] * b[3] - inter + 1e-6)


def detect_eyes(srgb, faces):
    casc = cv2.CascadeClassifier(os.path.join(cv2.data.haarcascades, "haarcascade_eye.xml"))
    eyes = []
    for (x, y, fw, fh) in faces:
        x0, y0 = int(x), int(y)
        roi = srgb[y0:int(y + fh * 0.6), x0:int(x + fw)]
        if roi.size == 0:
            continue
        sc = min(1.0, 400.0 / max(roi.shape[:2]))
        g = cv2.cvtColor((cv2.resize(np.clip(roi, 0, 1), None, fx=sc, fy=sc) * 255).astype(np.uint8), cv2.COLOR_RGB2GRAY)
        found = casc.detectMultiScale(g, 1.1, 8, minSize=(int(fw * sc * 0.12),) * 2, maxSize=(int(fw * sc * 0.35),) * 2)
        found = sorted(found, key=lambda e: -e[2])[:2]
        for (ex, ey, ew, eh) in found:
            eyes.append([x0 + ex / sc, y0 + ey / sc, ew / sc, eh / sc])
    return eyes


def skin_mask(srgb, faces):
    """Soft skin mask learned from each face's own cheeks; works across skin tones."""
    h, w = srgb.shape[:2]
    if not faces:
        return np.zeros((h, w), np.float32)
    u8 = (np.clip(srgb, 0, 1) * 255).astype(np.uint8)
    ycc = cv2.cvtColor(u8, cv2.COLOR_RGB2YCrCb).astype(np.float32)
    mask = np.zeros((h, w), np.float32)
    for (x, y, fw, fh) in faces:
        # sample the central lower-middle of the face (cheeks/nose), avoiding eyes & hair
        sx0, sx1 = int(x + fw * 0.25), int(x + fw * 0.75)
        sy0, sy1 = int(y + fh * 0.45), int(y + fh * 0.75)
        samp = ycc[sy0:sy1, sx0:sx1].reshape(-1, 3)
        if len(samp) < 20:
            continue
        mu = np.median(samp[:, 1:], axis=0)
        sd = np.maximum(samp[:, 1:].std(axis=0), 4.0)
        d = np.sqrt((((ycc[..., 1:] - mu) / (sd * 2.2)) ** 2).sum(-1))
        m = np.clip(1.6 - d, 0, 1)
        # restrict to the region around this person (face + neck/chest), not the whole frame
        cx, cy = x + fw / 2, y + fh * 0.75
        yy, xx = np.ogrid[:h, :w]
        reg = (((xx - cx) / (fw * 1.6)) ** 2 + ((yy - cy) / (fh * 2.2)) ** 2)
        m *= np.clip(1.5 - reg, 0, 1)
        # keep out very dark/bright pixels (hair, specular)
        lum = ycc[..., 0] / 255.0
        m *= smoothstep(0.08, 0.2, lum) * (1 - smoothstep(0.92, 0.99, lum))
        mask = np.maximum(mask, m)
    r = max(1, int(max(f[2] for f in faces) * 0.02))
    return np.clip(gblur(mask, r), 0, 1).astype(np.float32)


def subject_mask(shape, faces, spread=2.6):
    h, w = shape[:2]
    yy, xx = np.mgrid[:h, :w].astype(np.float32)
    if not faces:
        cx, cy, rx, ry = w / 2, h * 0.45, w * 0.45, h * 0.45
        return np.clip(1 - (((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2), 0, 1) ** 1.5
    m = np.zeros((h, w), np.float32)
    for (x, y, fw, fh) in faces:
        cx, cy = x + fw / 2, y + fh * 0.9
        rx, ry = fw * spread, fh * spread * 1.3
        m = np.maximum(m, np.clip(1 - (((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2), 0, 1))
    return (m ** 1.2).astype(np.float32)


# --------------------------------------------------------------- operations
def auto_white_balance(lin, strength, faces):
    if strength <= 0:
        return lin, [1, 1, 1]
    small = cv2.resize(lin, (256, int(256 * lin.shape[0] / lin.shape[1]) or 1), interpolation=cv2.INTER_AREA)
    s = lin_to_srgb(np.clip(small, 0, 1))
    mx, mn = s.max(-1), s.min(-1)
    sat = (mx - mn) / (mx + 1e-4)
    L = s.mean(-1)
    sel = (sat < 0.25) & (L > 0.15) & (L < 0.92)
    px = small[sel] if sel.sum() > 300 else small.reshape(-1, 3)
    mean = np.maximum(px.mean(0), 1e-4)
    gains = mean[1] / mean
    gains = np.clip(gains, 0.9, 1.12)  # a correction, not a re-light: keep the scene's mood
    gains = 1 + (gains - 1) * strength
    # never leave skin cooler than it came in: pros keep people warm
    if faces and gains[2] > gains[0]:
        gains[2] = gains[0] + (gains[2] - gains[0]) * 0.4
    gains = gains / gains[1]
    return (lin * gains.astype(np.float32)).astype(np.float32), gains.tolist()


def auto_black_point(lin, strength):
    if strength <= 0:
        return lin, [0, 0, 0]
    small = cv2.resize(lin, (512, max(1, int(512 * lin.shape[0] / lin.shape[1]))), interpolation=cv2.INTER_AREA)
    bp = np.percentile(small.reshape(-1, 3), 0.3, axis=0)
    bp = np.minimum(bp, 0.03) * strength  # cap: never crush an intentionally foggy/low-key frame
    return np.maximum((lin - bp) / (1 - bp), 0).astype(np.float32), [round(float(b), 4) for b in bp]


def skin_tone_correct(lin, skin, strength, target_hue):
    """Portrait white balance: read the skin on a vectorscope and steer it to a healthy
    hue. 60% of the correction is applied globally (it is usually a light cast), the
    rest only on skin. Also lifts very pale/grey skin chroma a little."""
    if strength <= 0 or (skin > 0.5).sum() < 200:
        return lin, None
    s = lin_to_srgb(np.clip(lin, 0, 1))
    lab = cv2.cvtColor(s, cv2.COLOR_RGB2Lab)
    sel = skin > 0.5
    a, b = np.median(lab[..., 1][sel]), np.median(lab[..., 2][sel])
    hue = math.degrees(math.atan2(b, a))
    chroma = math.hypot(a, b)
    tgt_ch = float(np.clip(chroma, 16, 32))
    th = math.radians(target_hue + np.clip(hue - target_hue, -6, 6))  # allow natural variation
    ta, tb = tgt_ch * math.cos(th), tgt_ch * math.sin(th)
    da, db = (ta - a) * strength, (tb - b) * strength
    da, db = float(np.clip(da, -8, 8)), float(np.clip(db, -10, 10))
    w = 0.6 + 0.4 * skin
    lab[..., 1] += da * w * smoothstep(2, 15, lab[..., 0])
    lab[..., 2] += db * w * smoothstep(2, 15, lab[..., 0])
    out = cv2.cvtColor(lab, cv2.COLOR_Lab2RGB)
    return lin + (srgb_to_lin(np.clip(out, 0, 1)) - srgb_to_lin(s)), {
        "skin_hue_before": round(hue, 1), "skin_chroma_before": round(chroma, 1), "shift_ab": [round(da, 1), round(db, 1)]}


def manual_wb(lin, temp, tint):
    if not temp and not tint:
        return lin
    t, g = temp / 100.0, tint / 100.0
    gains = np.array([1 + 0.14 * t + 0.03 * g, 1 - 0.08 * g, 1 - 0.16 * t + 0.03 * g], np.float32)
    return lin * gains


def auto_exposure(lin, strength, target, faces, skin):
    Y = lum_lin(lin)
    if faces:
        vals = Y[skin > 0.5] if (skin > 0.5).sum() > 200 else np.concatenate(
            [Y[int(y):int(y + fh), int(x):int(x + fw)].ravel() for x, y, fw, fh in faces])
        target = target + 0.06  # well-lit skin sits a little above middle
    else:
        h, w = Y.shape
        wts = subject_mask(Y.shape, [], 1)
        vals = None
        cur = float(np.exp((np.log(np.maximum(Y, 0) + 1e-4) * (0.3 + wts)).sum() / (0.3 + wts).sum()))
    if vals is not None:
        cur = float(np.median(vals))
    cur_d = float(lin_to_srgb(np.array([cur]))[0])
    tgt_lin = float(srgb_to_lin(np.array([target]))[0])
    ev = math.log2(max(tgt_lin, 1e-4) / max(cur, 1e-4)) * strength
    # protect real highlight detail (white dress, cup, sky): the shoulder and local tone
    # can absorb some over-range, but not unlimited. People get more leeway than scenes.
    p995 = float(np.percentile(Y[::4, ::4], 99.5))
    ceiling = math.log2((1.7 if faces else 1.15) / max(p995, 1e-4))
    if ev > 0:
        ev = min(ev, max(ceiling, 0.0))
    ev = float(np.clip(ev, -1.5, 1.8))
    return ev, cur_d


def local_tone(lin, highlights, shadows):
    if not highlights and not shadows:
        return lin
    Y = lum_lin(lin)
    Yd = lin_to_srgb(Y)
    r = max(4, int(max(Y.shape) * 0.02))
    base = guided(Yd, Yd, r, 0.02)
    detail = Yd - base
    ws = 1 - smoothstep(0.0, 0.55, base)
    wh = smoothstep(0.45, 1.0, base)
    b2 = base.copy()
    b2 += (shadows / 100.0) * 0.30 * ws * (1 - base) * smoothstep(0.0, 0.06, base)
    b2 += (highlights / 100.0) * 0.30 * wh * np.minimum(base, 1.3)
    Y2 = np.maximum(b2 + detail, 0)
    ratio = srgb_to_lin(Y2) / np.maximum(Y, 1e-5)
    ratio = np.clip(ratio, 0.2, 6)
    return lin * ratio[..., None]


def tone_curve_lut(p):
    x = np.linspace(0, 1.6, 4097, dtype=np.float64)
    y = x.copy()
    b = -p["blacks"] / 100.0 * 0.05
    y = (y - b) / (1 - b) if b >= 0 else y * (1 + b) - b
    y = y * (1 + p["whites"] / 100.0 * 0.08)
    # highlight shoulder: anything above 0.85 rolls off smoothly instead of clipping
    k = 0.85
    over = y > k
    y[over] = k + (1 - k) * np.tanh((y[over] - k) / (1 - k))
    y = np.clip(y, 0, 1)
    # S-curve around a pivot: lower half bends down (richer shadows), upper half bends up
    # (brighter highlights); slopes meet at the pivot so there is no kink.
    a = float(np.clip(p["contrast"] / 100.0, -1, 1)) * 0.9
    pv = 0.47
    lo = y < pv
    t = np.where(lo, y / pv, (y - pv) / (1 - pv))
    y = np.where(lo, pv * (t - 0.5 * a * t * (1 - t)), pv + (1 - pv) * (t + 0.5 * a * t * (1 - t)))
    y = np.clip(y, 0, 1)
    m, ro = p["matte"], p["rolloff"]
    y = m * (1 - y) ** 2 + y * (1 - ro)
    y = np.maximum.accumulate(np.clip(y, 0, 1))
    return x.astype(np.float32), y.astype(np.float32)


def apply_curve(srgb, p):
    xs, ys = tone_curve_lut(p)
    Y = (0.2126 * srgb[..., 0] + 0.7152 * srgb[..., 1] + 0.0722 * srgb[..., 2])
    Y2 = np.interp(np.clip(Y, 0, 1.6), xs, ys).astype(np.float32)
    ratio = Y2 / np.maximum(Y, 1e-4)
    out = srgb * ratio[..., None]
    # anything still over 1 in a channel: desaturate toward white instead of hue-shifting
    mx = out.max(-1, keepdims=True)
    over = np.clip(mx - 1, 0, None)
    out = np.where(mx > 1, out + (mx - out) * np.clip(over / (mx + 1e-4) * 2, 0, 1), out)
    return np.clip(out, 0, 1.0).astype(np.float32)


def local_contrast(srgb, clarity, texture, skin):
    if not clarity and not texture:
        return srgb
    Y = 0.2126 * srgb[..., 0] + 0.7152 * srgb[..., 1] + 0.0722 * srgb[..., 2]
    d = max(srgb.shape[:2])
    out_Y = Y.copy()
    mid = 4 * Y * (1 - Y)
    if clarity:
        base = guided(Y, Y, max(3, int(d * 0.012)), 0.01)
        out_Y += (clarity / 100.0) * 0.9 * (Y - base) * mid * (1 - 0.85 * skin)
    if texture:
        base = gblur(Y, max(1.0, d * 0.0015))
        out_Y += (texture / 100.0) * 0.8 * (Y - base) * (1 - 0.9 * skin)
    ratio = np.clip(out_Y, 0, 1) / np.maximum(Y, 1e-4)
    return np.clip(srgb * np.clip(ratio, 0.5, 2)[..., None], 0, 1)


def color_adjust(srgb, p, skin):
    hsv = cv2.cvtColor(np.clip(srgb, 0, 1), cv2.COLOR_RGB2HSV)
    H, S, V = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    skin_hue = np.exp(-(((H - 25) % 360 + 360) % 360 - 0) ** 2 / (2 * 22 ** 2))  # near orange
    skin_hue = np.maximum(skin_hue, np.exp(-((H - 385) ** 2) / (2 * 22 ** 2)))
    protect = np.maximum(skin, 0.5 * skin_hue)
    if p["vibrance"]:
        v = p["vibrance"] / 100.0
        S = S + v * 0.6 * S * (1 - S) ** 1.5 * (1 - 0.7 * protect) * (1 if v > 0 else 1.6)
    if p["saturation"]:
        S = S * (1 + p["saturation"] / 100.0)
    for name, adj in (p.get("hsl") or {}).items():
        c = HUE_BANDS[name]
        dist = np.abs(((H - c + 180) % 360) - 180)
        wgt = np.where(dist < 45, 0.5 * (1 + np.cos(np.pi * dist / 45)), 0).astype(np.float32) * smoothstep(0.03, 0.15, S)
        if adj.get("hue"):
            H = (H + wgt * adj["hue"]) % 360
        if adj.get("sat"):
            S = S * (1 + wgt * adj["sat"] / 100.0)
        if adj.get("lum"):
            V = V * (1 + wgt * adj["lum"] / 100.0 * 0.6)
    hsv = np.stack([H, np.clip(S, 0, 1), np.clip(V, 0, 1)], -1).astype(np.float32)
    return cv2.cvtColor(hsv, cv2.COLOR_HSV2RGB)


def to_bw(srgb, mix):
    lin = srgb_to_lin(srgb)
    m = np.array(mix, np.float32)
    m = m / m.sum()
    Y = (lin * m).sum(-1)
    return np.repeat(lin_to_srgb(Y)[..., None], 3, -1)


def split_tone(srgb, sh, hi):
    if not sh[1] and not hi[1]:
        return srgb
    Y = 0.2126 * srgb[..., 0] + 0.7152 * srgb[..., 1] + 0.0722 * srgb[..., 2]
    out = srgb.copy()
    for (hue, amt), w in ((sh, (1 - Y) ** 2), (hi, Y ** 2)):
        if not amt:
            continue
        col = cv2.cvtColor(np.array([[[hue % 360, 1.0, 1.0]]], np.float32), cv2.COLOR_HSV2RGB)[0, 0]
        out = out + (col - col.mean())[None, None, :] * (amt / 100.0) * 0.4 * w[..., None]
    Y2 = 0.2126 * out[..., 0] + 0.7152 * out[..., 1] + 0.0722 * out[..., 2]
    out = out * (Y / np.maximum(Y2, 1e-4))[..., None]
    return np.clip(out, 0, 1)


def retouch_skin(srgb, faces, skin, p):
    if not faces or skin.max() < 0.05:
        return srgb
    fw = max(f[2] for f in faces)
    out = srgb
    # 1. blemishes: small spots darker than their surroundings
    if p["blemish"] > 0:
        k = int(fw * 0.045) | 1
        k = max(5, min(k, 31))
        u8 = (np.clip(out, 0, 1) * 255).astype(np.uint8)
        med = cv2.medianBlur(u8, k).astype(np.float32) / 255.0
        Y = out.mean(-1)
        Ym = med.mean(-1)
        spot = np.clip((Ym - Y - 0.02) / 0.05, 0, 1) * skin
        # also redness spots
        red = (out[..., 0] - out[..., 1]) - (med[..., 0] - med[..., 1])
        spot = np.maximum(spot, np.clip((red - 0.025) / 0.05, 0, 1) * skin)
        spot = cv2.dilate(spot, np.ones((3, 3), np.uint8))
        spot = gblur(spot, k * 0.15) * p["blemish"]
        out = out + (med - out) * np.clip(spot, 0, 1)[..., None]
    # 2. frequency separation: smooth the mid frequencies (blotches, uneven texture),
    #    keep the finest frequencies (pores) so skin never looks plastic.
    if p["skin_smooth"] > 0:
        fine_sigma = max(0.8, fw * 0.004)
        low = gblur(out, fine_sigma)
        fine = out - low
        Y = low.mean(-1)
        smooth = guided(Y, low, max(2, int(fw * 0.035)), 0.0015, s=2)
        res = smooth + fine * 0.85
        out = out + (res - out) * (skin * p["skin_smooth"])[..., None]
    # 3. even tone: pull local color (a/b) toward a broader average on skin
    if p["skin_even"] > 0:
        lab = cv2.cvtColor(np.clip(out, 0, 1), cv2.COLOR_RGB2Lab)
        ab = lab[..., 1:]
        avg = gblur(ab * skin[..., None], fw * 0.08) / np.maximum(gblur(skin, fw * 0.08), 1e-3)[..., None]
        lab[..., 1:] = ab + (avg - ab) * (skin * p["skin_even"] * 0.6)[..., None]
        out = cv2.cvtColor(lab, cv2.COLOR_Lab2RGB)
    return np.clip(out, 0, 1).astype(np.float32)


def eye_pop(srgb, eyes, amt):
    if amt <= 0 or not eyes:
        return srgb
    h, w = srgb.shape[:2]
    m = np.zeros((h, w), np.float32)
    for (x, y, ew, eh) in eyes:
        cv2.ellipse(m, (int(x + ew / 2), int(y + eh * 0.55)), (int(ew * 0.38), int(eh * 0.22)), 0, 0, 360, 1, -1)
    m = gblur(m, max(1.0, eyes[0][2] * 0.06))
    Y = srgb.mean(-1)
    det = Y - gblur(Y, max(1.0, eyes[0][2] * 0.05))
    out = srgb * (1 + 0.12 * amt * m)[..., None] + (det * 1.2 * amt * m)[..., None]
    return np.clip(out, 0, 1)


def light_shape(srgb, faces, p):
    h, w = srgb.shape[:2]
    lin = srgb_to_lin(srgb)
    g = np.ones((h, w), np.float32)
    if p["subject_light"] or p["bg_burn"]:
        sm = subject_mask(srgb.shape, faces)
        sm = gblur(sm, max(h, w) * 0.02)
        g *= 1 + p["subject_light"] * 0.35 * sm
        g *= 1 - p["bg_burn"] * 0.5 * (1 - sm)
    if p["vignette"]:
        yy, xx = np.mgrid[:h, :w].astype(np.float32)
        r = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2) / math.sqrt(2)
        g *= 1 - p["vignette"] * 0.75 * smoothstep(0.35, 1.05, r) ** 1.3
    lin = lin * g[..., None]
    return np.clip(lin_to_srgb(lin), 0, 1)


def glow(srgb, amt):
    if amt <= 0:
        return srgb
    Y = srgb.mean(-1)
    hi = srgb * smoothstep(0.6, 1.0, Y)[..., None]
    b = gblur(hi, max(srgb.shape[:2]) * 0.015)
    return np.clip(1 - (1 - srgb) * (1 - b * amt * 0.6), 0, 1)


def sharpen(srgb, amt, skin):
    if amt <= 0:
        return srgb
    d = max(srgb.shape[:2])
    Y = 0.2126 * srgb[..., 0] + 0.7152 * srgb[..., 1] + 0.0722 * srgb[..., 2]
    sig = max(0.6, d / 4000.0)
    det = Y - gblur(Y, sig)
    gx = cv2.Sobel(Y, cv2.CV_32F, 1, 0)
    gy = cv2.Sobel(Y, cv2.CV_32F, 0, 1)
    edge = smoothstep(0.02, 0.12, gblur(np.sqrt(gx * gx + gy * gy), 1.5))
    Y2 = Y + det * amt * 1.6 * edge * (1 - 0.75 * skin)
    ratio = np.clip(Y2, 0, 1) / np.maximum(Y, 1e-4)
    return np.clip(srgb * np.clip(ratio, 0.6, 1.6)[..., None], 0, 1)


def grain(srgb, amt, seed=7):
    if amt <= 0:
        return srgb
    rng = np.random.default_rng(seed)
    h, w = srgb.shape[:2]
    n = rng.standard_normal((h, w)).astype(np.float32)
    n = gblur(n, max(0.6, max(h, w) / 5000.0))
    n /= n.std() + 1e-6
    Y = srgb.mean(-1)
    return np.clip(srgb + (n * amt * 0.035 * (0.35 + 4 * Y * (1 - Y)))[..., None], 0, 1)


# ----------------------------------------------------------------- pipeline
def load_look(name):
    if not name:
        name = "signature"
    path = name if os.path.isfile(name) else os.path.join(LOOKS_DIR, name + ".json")
    with open(path) as f:
        look = json.load(f)
    look.pop("_about", None)
    return look


def build_params(look, sets, strength):
    p = json.loads(json.dumps(DEFAULTS))
    p.update(load_look(look))
    for s in sets or []:
        k, v = s.split("=", 1)
        if k not in DEFAULTS:
            sys.exit(f"unknown setting: {k}")
        try:
            p[k] = json.loads(v)
        except json.JSONDecodeError:
            p[k] = v
    if strength != 1.0:  # blend the creative look toward neutral
        neutral = {"contrast": 0, "clarity": 0, "texture": 0, "vibrance": 0, "saturation": 0,
                   "matte": 0, "rolloff": 0, "vignette": 0, "glow": 0, "grain": 0,
                   "subject_light": 0, "bg_burn": 0, "highlights": 0, "shadows": 0,
                   "whites": 0, "blacks": 0}
        for k, n in neutral.items():
            p[k] = n + (p[k] - n) * strength
        for k in ("split_shadows", "split_highlights"):
            p[k] = [p[k][0], p[k][1] * strength]
    return p


def process(path, p, faces_override=None):
    lin, exif, _ = load(path)
    report = {"file": os.path.basename(path), "size": [lin.shape[1], lin.shape[0]]}
    srgb0 = lin_to_srgb(np.clip(lin, 0, 1))
    faces = validate_faces(srgb0, detect_faces(srgb0)) if faces_override is None else faces_override
    report["faces"] = len(faces)

    lin, bp = auto_black_point(lin, p["auto_black"])
    report["black_point"] = bp
    lin, gains = auto_white_balance(lin, p["auto_wb"], faces)
    lin = manual_wb(lin, p["temp"], p["tint"])
    report["wb_gains"] = [round(g, 3) for g in gains]

    skin = skin_mask(lin_to_srgb(np.clip(lin, 0, 1)), faces)
    ev, cur = auto_exposure(lin, p["auto_exposure"], p["exposure_target"], faces, skin)
    ev += p["exposure"]
    report["subject_luma_before"] = round(cur, 3)
    report["exposure_ev"] = round(ev, 2)
    lin = lin * (2 ** ev)
    lin, st = skin_tone_correct(lin, skin, p["skin_tone"], p["skin_hue"])
    if st:
        report["skin_tone"] = st

    lin = local_tone(lin, p["highlights"], p["shadows"])
    srgb = lin_to_srgb(lin)
    srgb = apply_curve(srgb, p)

    srgb = retouch_skin(srgb, faces, skin, p)
    srgb = local_contrast(srgb, p["clarity"], p["texture"], skin)
    srgb = color_adjust(srgb, p, skin)
    if p["bw"]:
        srgb = to_bw(srgb, p["bw_mix"])
    srgb = split_tone(srgb, p["split_shadows"], p["split_highlights"])
    srgb = light_shape(srgb, faces, p)
    if p["eye_pop"] > 0 and faces:
        srgb = eye_pop(srgb, detect_eyes(srgb, faces), p["eye_pop"])
    srgb = glow(srgb, p["glow"])
    srgb = sharpen(srgb, p["sharpen"], skin)
    srgb = grain(srgb, p["grain"])

    Y = 0.2126 * srgb[..., 0] + 0.7152 * srgb[..., 1] + 0.0722 * srgb[..., 2]
    report["clip_hi_pct"] = round(float((srgb.max(-1) > 0.995).mean() * 100), 2)
    report["clip_lo_pct"] = round(float((Y < 0.01).mean() * 100), 2)
    report["median_luma_after"] = round(float(np.median(Y)), 3)
    return srgb, exif, report


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("inputs", nargs="+")
    ap.add_argument("-o", "--outdir", required=True)
    ap.add_argument("--look", default="signature")
    ap.add_argument("--set", action="append", default=[], help="key=json_value override")
    ap.add_argument("--strength", type=float, default=1.0, help="0..1 blend of the creative look")
    ap.add_argument("--suffix", default="_edit")
    ap.add_argument("--quality", type=int, default=95)
    ap.add_argument("--web", action="store_true", help="also write a 2048px web/social copy")
    ap.add_argument("--report", action="store_true", help="print a JSON report per image")
    a = ap.parse_args()

    p = build_params(a.look, a.set, a.strength)
    os.makedirs(a.outdir, exist_ok=True)
    for path in a.inputs:
        srgb, exif, rep = process(path, p)
        stem = os.path.splitext(os.path.basename(path))[0]
        out = os.path.join(a.outdir, f"{stem}{a.suffix}.jpg")
        img = save(out, srgb, exif, a.quality)
        rep["out"] = out
        if a.web:
            wimg = img.copy()
            wimg.thumbnail((2048, 2048), Image.LANCZOS)
            wout = os.path.join(a.outdir, f"{stem}{a.suffix}_web.jpg")
            wimg.save(wout, "JPEG", quality=90, subsampling=0, optimize=True,
                      icc_profile=img.info.get("icc_profile"))
            rep["web"] = wout
        print(json.dumps(rep) if a.report else out, flush=True)


if __name__ == "__main__":
    main()
