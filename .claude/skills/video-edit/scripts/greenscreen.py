#!/usr/bin/env python3
"""Crop a wide (16:9) green screen take to 9:16 around the speaker, key out the green, and
composite onto a background. Output is a 1080x1920 clip with the original audio, ready to be
used as source.mov for the rest of the video-edit pipeline (retakes, autocut with --lut, graphics).

usage: greenscreen.py RAW BACKGROUND OUT [--zoom 1.0] [--sim 0.14] [--blend 0.06]
                      [--bg-blur 0] [--bg-push 1.06] [--x CENTER_FRAC] [--preview t1,t2,...]

BACKGROUND may be an image (slow push-in is added) or a video (looped, muted).
--zoom > 1 crops tighter than full height (e.g. 1.15 for a closer frame); the crop keeps the
  speaker's head in the top third.
--x overrides the auto-detected horizontal center (0..1 of frame width).
--preview writes PNG stills next to OUT instead of rendering the whole clip.
"""
import argparse, json, os, subprocess, sys
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("raw"); ap.add_argument("bg"); ap.add_argument("out")
ap.add_argument("--zoom", type=float, default=1.0)
ap.add_argument("--sim", type=float, default=0.14, help="chromakey similarity")
ap.add_argument("--blend", type=float, default=0.06, help="chromakey edge softness")
ap.add_argument("--bg-blur", type=float, default=0, help="gaussian blur sigma on the background")
ap.add_argument("--bg-push", type=float, default=1.06, help="end scale of the slow push-in on image backgrounds")
ap.add_argument("--x", type=float, help="horizontal center 0..1 (overrides detection)")
ap.add_argument("--preview")
a = ap.parse_args()

W, H = 1080, 1920
info = json.loads(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
    "stream=width,height:format=duration", "-of", "json", a.raw], capture_output=True, text=True).stdout)
sw, sh = info["streams"][0]["width"], info["streams"][0]["height"]
dur = float(info["format"]["duration"])

# --- sample frames: find the green, the key colour and the speaker ---------------------------
sw2, sh2 = 320, int(320 * sh / sw) // 2 * 2
xs, keys, junk = [], [], []
for t in np.linspace(0.5, max(0.6, dur - 0.5), 9):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.2f}", "-i", a.raw, "-frames:v", "1",
                          "-vf", f"scale={sw2}:{sh2}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         capture_output=True).stdout
    if len(raw) < sw2 * sh2 * 3: continue
    f = np.frombuffer(raw, np.uint8).reshape(sh2, sw2, 3).astype(int)
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    green = (g > r + 30) & (g > b + 30)
    if green.mean() < 0.05: sys.exit("no green screen found in this clip")
    keys.append(np.median(f[green], axis=0))
    # columns that are mostly green somewhere in the upper half bound the screen
    colg = green[: sh2 // 2].mean(0)
    span = np.where(colg > 0.3)[0]
    lo, hi = (span.min(), span.max()) if len(span) else (0, sw2 - 1)
    person = ~green; person[:, :lo] = False; person[:, hi + 1:] = False
    # weight the upper body (head/shoulders) more than the desk/bottom rows
    rows = np.arange(sh2)[:, None]
    wts = person * (rows < sh2 * 0.75)
    if wts.sum() > 50:
        xs.append((wts * np.arange(sw2)[None, :]).sum() / wts.sum() / sw2)

cx = a.x if a.x is not None else (float(np.median(xs)) if xs else 0.5)
key = np.median(keys, axis=0).astype(int)
keyhex = "0x%02X%02X%02X" % tuple(key)

ch = int(round(sh / a.zoom)) // 2 * 2
cw = int(round(ch * 9 / 16)) // 2 * 2
if cw > sw: cw = sw // 2 * 2; ch = int(cw * 16 / 9) // 2 * 2
x0 = int(min(max(cx * sw - cw / 2, 0), sw - cw)) // 2 * 2
y0 = 0 if a.zoom <= 1 else int(min(sh - ch, sh * 0.06)) // 2 * 2   # tighter crop: keep headroom small

# how much of the crop is NOT green screen and not the speaker (stands, wall, light) -> warn
print(json.dumps({"src": f"{sw}x{sh}", "crop": f"{cw}x{ch}+{x0}+{y0}", "center_x": round(cx, 3),
                  "key": keyhex, "scale": f"{W / cw:.2f}x"}))
if W / cw > 1.05:
    print(f"note: crop is {cw}px wide, upscaled {W / cw:.2f}x to 1080 (4K source keeps it sharp)")

# --- background -------------------------------------------------------------------------------
ext = os.path.splitext(a.bg)[1].lower()
is_img = ext in (".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff")
blur = f",gblur=sigma={a.bg_blur}" if a.bg_blur > 0 else ""
if is_img:
    frames = int(dur * 30) + 30
    bg_in = ["-loop", "1", "-framerate", "30", "-t", f"{dur + 1:.2f}", "-i", a.bg]
    push = (f",scale={W*2}:{H*2},zoompan=z='1+({a.bg_push}-1)*on/{frames}':x='iw/2-(iw/zoom/2)':"
            f"y='ih/2-(ih/zoom/2)':d=1:s={W}x{H}:fps=30")
    bg_f = f"[1:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}{push}{blur},setsar=1[bg]"
else:
    bg_in = ["-stream_loop", "-1", "-i", a.bg]
    bg_f = f"[1:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps=30{blur},setsar=1[bg]"

fg_f = (f"[0:v]crop={cw}:{ch}:{x0}:{y0},scale={W}:{H}:flags=lanczos,fps=30,format=yuv444p,"
        f"chromakey={keyhex}:{a.sim}:{a.blend},despill=type=green:mix=0.6:expand=0.1,format=yuva444p[fg]")
fc = f"{bg_f};{fg_f};[bg][fg]overlay=0:0:shortest=1,format=yuv420p,setsar=1[v]"

if a.preview:
    base = os.path.splitext(a.out)[0]
    for t in a.preview.split(","):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", t, "-i", a.raw] + bg_in +
                       ["-filter_complex", fc, "-map", "[v]", "-frames:v", "1", f"{base}_preview_{t}.png"], check=True)
        print(f"{base}_preview_{t}.png")
    sys.exit(0)

subprocess.run(["ffmpeg", "-v", "error", "-stats", "-y", "-i", a.raw] + bg_in +
               ["-filter_complex", fc, "-map", "[v]", "-map", "0:a?", "-t", f"{dur:.3f}",
                "-c:v", "libx264", "-crf", "14", "-preset", "fast", "-c:a", "aac", "-b:a", "256k", a.out], check=True)
print("wrote", a.out)
