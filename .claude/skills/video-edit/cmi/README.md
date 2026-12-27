# CMI edit templates (all five styles)
Containers get replaced, so these live in the repo. Footage and finished files stay out of git.

- `batches/2026_12_25_friday.py`: one working entry per style (f1 Standard, f2 Skit, f3 Say This Not That, f4 Do the Math, f5 3 Ways). Copy it for a new day.
- `lib.py` pipeline, `style.css` / `core.js` look and animation helpers, `render_chunk.js` overlay renderer.

Steps per video (KEY = folder name in `content/footage/`):
1. `content/footage/KEY/raw.mov`; `scripts/transcribe.py raw.mov words.json`; `scripts/fix_stutter.py raw.mov smooth.mov`.
   Do the Math also needs `examples/do-the-math/matte.py smooth.mov matte.mkv 2.8 rvm.onnx` (RobustVideoMatting v1.0.0 `rvm_mobilenetv3_fp32.onnx`).
2. `python3 batches/X.py build KEY`: read the printed transcript, it is what the captions will say.
3. `... stills KEY 2,6,10` writes `sheet.png`; `... render KEY 4`; `... remux KEY` redoes audio only.

Needs: `pip install faster-whisper opencv-python-headless onnxruntime pillow`.

Before building, check each raw's first 50 ms: if it is already at speech level the recording started mid-word.
Rebuild it with `fix_opener.py` (Sunday Dec 27: "Tr" from "Trusted", "You" from "you'll", "T" from "tax clients"), then `smooth_cuts.py --stretch` and re-transcribe. Whisper will not flag it: listen for a low first-word probability.

**Take joins (do this every time).** Gabe trims takes together in CapCut, so his head snaps at each join. After `fix_stutter.py`, find the joins (big single-frame
differences in the pauses, look at a frame strip), then `python3 smooth_cuts.py smooth_src.mov smooth.mov j1,j2,...`. Joins under full-screen graphics can stay.
If the hands change pose, use `punch=(start,end)` in the skit base (closer shot) instead. Put the skit's color switch exactly on the join.
Fill audio gaps only with real silence from the same take (check a spectrogram: no voice lines).

**Dubbing new script lines in Gabe's voice** (`voice_dub.py`, then a mix step like `batches/2026_12_25_f1b_dub.py`): `python3 -m venv --system-site-packages tts && tts/bin/pip install chatterbox-tts`,
run with `HF_HUB_DISABLE_XET=1` (the xet host is blocked here). Make 6 takes a line, keep ones whose transcript is exact and whose voice similarity is about 0.9 or more, use real recordings for any line
he already said, match tone and level to the mic, and lay room tone underneath. Lips will not match, so stay on graphics during dubbed lines.

## Rewriting a script in Gabe's voice (config driven)
1. Put the new lines in `lines_in.json` (`{"a": "..."}`) next to `vo/refA.wav` and `vo/refB.wav` (clean clips of his real voice), then run `voice_dub.py A 1,2,3` and `B 1,2,3`.
2. Pick the takes that transcribe correctly **in context**, not just alone. Generate very short lines ("Ask them.") joined to the line before, then split at the pause.
3. `dub_mix.py FOOTAGE TAKES config.json` keeps his real opener and any real lines, and matches tone, level and room sound. Example: `batches/2026_12_26_s1b_dub.json`.
