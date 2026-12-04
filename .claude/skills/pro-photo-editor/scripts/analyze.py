#!/usr/bin/env python3
"""Read a photo like an editor before touching it: exposure, clipping, color cast,
faces, sharpness, noise, camera settings. Prints JSON plus plain-language notes.

  analyze.py IMG [IMG ...]
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image
from PIL.ExifTags import TAGS

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from edit import detect_faces, validate_faces, load, lin_to_srgb, skin_mask  # noqa: E402


def exif_info(path):
    try:
        ex = Image.open(path).getexif()
        d = {TAGS.get(k, k): v for k, v in ex.items()}
        d.update({TAGS.get(k, k): v for k, v in ex.get_ifd(0x8769).items()})
        keep = ("Make", "Model", "LensModel", "FNumber", "ExposureTime", "ISOSpeedRatings", "FocalLength")
        return {k: str(d[k]) for k in keep if k in d}
    except Exception:
        return {}


def analyze(path):
    lin, _, raw = load(path)
    s = lin_to_srgb(np.clip(lin, 0, 1))
    Y = 0.2126 * s[..., 0] + 0.7152 * s[..., 1] + 0.0722 * s[..., 2]
    faces = validate_faces(s, detect_faces(s))
    r = {"file": os.path.basename(path), "size": [s.shape[1], s.shape[0]], "raw": raw, "exif": exif_info(path)}
    r["luma_pct"] = {str(q): round(float(np.percentile(Y, q)), 3) for q in (1, 5, 25, 50, 75, 95, 99)}
    r["clip_hi_pct"] = round(float((s.max(-1) > 0.995).mean() * 100), 2)
    r["clip_lo_pct"] = round(float((Y < 0.01).mean() * 100), 2)
    m = lin.reshape(-1, 3).mean(0)
    r["channel_balance_rgb"] = [round(float(c / m[1]), 3) for c in m]
    hsv = cv2.cvtColor(s, cv2.COLOR_RGB2HSV)
    r["mean_saturation"] = round(float(hsv[..., 1].mean()), 3)
    g8 = (Y * 255).astype(np.uint8)
    r["sharpness_lapvar"] = round(float(cv2.Laplacian(g8, cv2.CV_64F).var()), 1)
    r["noise_est"] = round(float(np.median(np.abs(Y - cv2.medianBlur(g8, 3) / 255.0)) * 255), 2)
    r["faces"] = [[int(v) for v in f] for f in faces]
    notes = []
    if faces:
        sk = skin_mask(s, faces)
        fl = float(np.median(Y[sk > 0.5])) if (sk > 0.5).sum() > 100 else None
        r["skin_luma"] = round(fl, 3) if fl else None
        if fl and fl < 0.45:
            notes.append(f"skin is underexposed ({fl:.2f}); lift subject ~{np.log2(0.58 / fl) * 1.5:.1f} stops-ish")
        if fl and fl > 0.75:
            notes.append(f"skin is hot ({fl:.2f}); pull exposure/highlights")
    if r["clip_hi_pct"] > 2:
        notes.append(f"{r['clip_hi_pct']}% clipped highlights; detail there is gone, use highlights/rolloff to soften the edge")
    if r["clip_lo_pct"] > 5:
        notes.append("heavy crushed shadows")
    rb = r["channel_balance_rgb"]
    if rb[2] > rb[0] * 1.15:
        notes.append("cool/blue cast")
    elif rb[0] > rb[2] * 1.6:
        notes.append("strong warm/orange cast (tungsten?)")
    if r["luma_pct"]["95"] - r["luma_pct"]["5"] < 0.5:
        notes.append("flat/low contrast (haze, overcast, or backlight)")
    if r["noise_est"] > 3:
        notes.append("visible noise; keep texture/sharpen low, consider grain to mask it")
    if r["sharpness_lapvar"] < 60:
        notes.append("soft/possibly missed focus; don't oversharpen, an AI upscale/sharpen may help")
    r["notes"] = notes
    return r


if __name__ == "__main__":
    for p in sys.argv[1:]:
        print(json.dumps(analyze(p), indent=1))
