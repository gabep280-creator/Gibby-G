#!/usr/bin/env python3
"""Flag likely flubs/retakes in a raw take, before editing.

usage: find_retakes.py words.json [source.mov]

Looks for:
  - repeated words / phrases close together ("client client", "so give ... so give them")
  - a restart: a phrase that reappears after a pause, where the first attempt trails off
  - fragments: very short words right before a pause (cut-off words like "In—")
  - hard cuts in the raw video (frame jumps), since a cut usually means a re-do
Each hit prints a time range to check by re-transcribing that span on its own and by
looking at frames. Keep the LAST complete take; cut the earlier attempt at a pause or at
the raw cut point. Whisper can merge repeats, so a clean report is not proof: a raw cut
with no flag still deserves a listen.
"""
import json, re, subprocess, sys
import numpy as np

w = json.load(open(sys.argv[1]))
norm = lambda s: re.sub(r"[^a-z0-9$+]", "", s.lower())
toks = [(norm(x["w"]), x["s"], x["e"], x["w"]) for x in w]
toks = [t for t in toks if t[0]]
hits = []

# repeated n-grams (n=1..5) starting within 6 s of each other
for n in range(5, 0, -1):
    for i in range(len(toks) - n):
        a = [t[0] for t in toks[i:i + n]]
        if n == 1 and len(a[0]) < 3:
            continue  # skip "a", "to", ...
        for j in range(i + n, min(len(toks) - n + 1, i + n + (40 if n >= 3 else 12))):
            if toks[j][1] - toks[i][1] > (12 if n >= 3 else 6):
                break
            if n == 1 and j != i + 1:
                continue  # single words only count when back to back ("client client")
            if [t[0] for t in toks[j:j + n]] == a:
                if any(h[0] <= toks[i][1] <= h[1] and n <= h[3] for h in hits):
                    continue
                hits.append((toks[i][1], toks[j + n - 1][2],
                             f"repeat x{n}: '{' '.join(t[3] for t in toks[i:i+n])}' at {toks[i][1]:.2f} and {toks[j][1]:.2f}", n))

# fragment before a pause
for i in range(len(toks) - 1):
    t = toks[i]
    if t[2] - t[1] < 0.12 and len(t[0]) >= 2 and toks[i + 1][1] - t[2] > 0.25:
        hits.append((t[1], toks[i + 1][1], f"possible cut-off word '{t[3]}' at {t[1]:.2f}", 0))

for s, e, msg, _ in sorted(hits):
    print(f"[{s:6.2f}-{e:6.2f}] {msg}")
if not hits:
    print("no repeats or fragments in the transcript")

if len(sys.argv) > 2:
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", sys.argv[2], "-vf", "scale=108:192,format=gray",
                          "-f", "rawvideo", "-"], capture_output=True).stdout
    d = np.frombuffer(raw, np.uint8).reshape(-1, 192, 108).astype(float)
    df = np.abs(np.diff(d, axis=0)).mean((1, 2)); m = np.median(df) or 1
    fps = 30.0
    cuts = [round((i + 1) / fps, 2) for i, v in enumerate(df) if v > 4 * m]
    print("raw cuts (frame jumps):", cuts or "none")
