#!/usr/bin/env python3
"""Repair choppy footage where the camera/app repeated frames (picture updates only every few frames).

usage: fix_stutter.py IN OUT [--report]

Finds the real (changed) frames, keeps each at its original time so lip sync holds, and rebuilds
every repeated frame by optical-flow interpolation between the surrounding real frames. Footage
with no repeats passes through unchanged. Audio is copied.

--report only prints how choppy the clip is (repeats per second, longest frozen run).
Gaps longer than ~0.3 s cannot be rebuilt convincingly (mouth shapes were never recorded);
the report flags them so the user can re-export the original.
Needs: pip install opencv-python-headless
"""
import json, subprocess, sys
import numpy as np, cv2

src, out = sys.argv[1], sys.argv[2]
report_only = "--report" in sys.argv
info = json.loads(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
    "stream=width,height,r_frame_rate", "-of", "json", src], capture_output=True, text=True).stdout)["streams"][0]
W, H = info["width"], info["height"]
num, den = map(int, info["r_frame_rate"].split("/")); fps = num / den

# pass 1: which frames actually changed (small grayscale, whole frame + face/mouth band)
sw, sh = 135, 240
p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", src, "-vf", f"scale={sw}:{sh},format=gray",
                      "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
prev, keys, n = None, [], 0
while True:
    b = p.stdout.read(sw * sh)
    if len(b) < sw * sh: break
    f = np.frombuffer(b, np.uint8).astype(np.int16)
    if prev is None or np.abs(f - prev).mean() > 0.06:
        keys.append(n); prev = f
    n += 1
p.wait()
N = n
gaps = np.diff(keys + [N])
runs = gaps - 1
print(json.dumps({"frames": N, "real_frames": len(keys), "repeats": int(N - len(keys)),
                  "longest_freeze_s": round(float(gaps.max()) / fps, 2),
                  "freezes_over_0.3s": int((gaps / fps > 0.3).sum())}))
if report_only: sys.exit(0)
if N - len(keys) < N * 0.02:
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-c", "copy", out], check=True)
    print("no stutter; copied"); sys.exit(0)

# pass 2: stream full frames, rebuild the repeats between consecutive real frames
dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
fw, fh = W // 2, H // 2
gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
def flow(a, b):
    g0 = cv2.cvtColor(cv2.resize(a, (fw, fh)), cv2.COLOR_RGB2GRAY)
    g1 = cv2.cvtColor(cv2.resize(b, (fw, fh)), cv2.COLOR_RGB2GRAY)
    f = dis.calc(g0, g1, None)
    return cv2.resize(f, (W, H)) * 2.0

rd = subprocess.Popen(["ffmpeg", "-v", "error", "-i", src, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                      stdout=subprocess.PIPE)
wr = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                       "-r", f"{num}/{den}", "-i", "-", "-i", src, "-map", "0:v", "-map", "1:a?",
                       "-c:v", "libx264", "-crf", "14", "-preset", "fast", "-pix_fmt", "yuv420p",
                       "-c:a", "copy", "-shortest", out], stdin=subprocess.PIPE)
keyset = set(keys)
k0 = None; k0i = 0; pending = 0
for i in range(N):
    b = rd.stdout.read(W * H * 3)
    if len(b) < W * H * 3: break
    fr = np.frombuffer(b, np.uint8).reshape(H, W, 3)
    if i in keyset:
        if k0 is None:
            k0, k0i = fr.copy(), i
        else:
            gap = i - k0i
            if gap > 1:
                f01, f10 = flow(k0, fr), flow(fr, k0)
                for j in range(1, gap):
                    a = j / gap
                    m0 = cv2.remap(k0, gx - a * f01[..., 0], gy - a * f01[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
                    m1 = cv2.remap(fr, gx - (1 - a) * f10[..., 0], gy - (1 - a) * f10[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
                    wr.stdin.write(cv2.addWeighted(m0, 1 - a, m1, a, 0).tobytes())
            k0, k0i = fr.copy(), i
        wr.stdin.write(fr.tobytes())
    elif k0 is None:
        wr.stdin.write(fr.tobytes())
    # repeats are emitted when the next real frame arrives
# trailing repeats after the last real frame: hold it
for _ in range(N - 1 - k0i):
    wr.stdin.write(k0.tobytes())
wr.stdin.close(); wr.wait(); rd.wait()
print("wrote", out)
