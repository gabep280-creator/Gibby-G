---
name: video-edit
description: Edit short vertical videos (Reels/TikTok/Shorts) with ffmpeg in this container — pull footage from a Google Drive link, transcribe it, auto jump-cut pauses, punch-in zooms, color and loudness correction, and burned-in word-by-word captions. Use when the user shares footage or asks to edit, cut, caption, or tighten a video.
---

# Video editing

Footage and renders live in `content/footage/` (gitignored, never commit video).

## 1. Get the footage

Chat uploads cap at 30 MB. For bigger files, have the user share a Google Drive link
("Anyone with the link"), then:

```bash
ID=<file id from /file/d/<ID>/view>
curl -sSL -o content/footage/source.mov "https://drive.usercontent.google.com/download?id=$ID&export=download&confirm=t"
```

Hosts needed in the environment allowlist: `drive.google.com`, `drive.usercontent.google.com`.

## 2. Look at it

```bash
ffprobe -v error -show_entries format=duration:stream=codec_type,width,height,r_frame_rate -of compact source.mov
ffmpeg -v error -y -i source.mov -vf "fps=1,scale=270:-2,tile=7x4" -frames:v 1 sheet.jpg   # then Read sheet.jpg
```

## 3. Transcribe (word timestamps)

```bash
pip install -q faster-whisper   # once per container
HF_HUB_DISABLE_XET=1 python3 .claude/skills/video-edit/scripts/transcribe.py source.mov words.json
```

The first run downloads the `small.en` model from Hugging Face (hosts: `huggingface.co`,
`us.aws.cdn.hf.co`). `HF_HUB_DISABLE_XET=1` is required; the Xet transfer hosts are blocked.
Read the transcript before editing. It tells you what the video is actually about.
Fix obvious mis-hearings in `words.json` (brand names, prices) before captioning.

## 4. Auto-edit

```bash
python3 .claude/skills/video-edit/scripts/autocut.py source.mov words.json cut-v1.mp4
```

Knobs: `--gap` (pause length to cut, default 0.4s), `--zoom` (punch-in, 1.12), `--face-y`,
`--caption-y` (0.66 of height), `--words-per-line` (3), `--highlight` (ASS BGR hex,
`00D7FF` = yellow), `--no-captions`. Output is 1080×1920 H.264/AAC at 30 fps, -14 LUFS, faststart.

**Prefer `--vad`.** Whisper word timings drift by up to about 0.5s, especially after long pauses
and near the end, so cutting on them can clip the start or end of real words. `--vad` cuts on
audio loudness instead (pauses longer than `--gap`, measured on raw silence) and snaps caption
words onto kept audio. Use `--pad-in 0.08 --pad-out 0.15`. A repeated last word in the transcript
(for example "years. Years.") is usually one word with bad timing, not a real repeat: check the
loudness envelope before cutting it. When the cut changes after graphics are built, retime them
with a piecewise time map (new→old word anchors) instead of editing every number.

**Brand name rule (always):** pass `--protect START,END` covering the spoken brand name
("Creative Marketing Incentives") and any stat line right after it, using audio-verified times.
Nothing is cut inside or just before it, so the natural pause and the zoom stay put. Put NO sound
effects from 0.5s before the brand name until it ends (no whoosh on the logo entrance, no counter
ticks over it). The client hears anything over or around the brand name as being cut off.

## 5. Check and deliver

Make a contact sheet of the render and Read it: caption placement, no stacked lines,
face not cropped on zoomed segments. Then send the mp4 with SendUserFile. Number versions
(`cut-v1`, `cut-v2`) and keep the source untouched. Publishing goes through the `blotato` skill.

## 6. Motion graphics and sound effects (optional)

Animated cards, stamps, counters, checklists and chips are built as an HTML page with a
deterministic `window.render(t)` (no CSS animations or timers), then rendered to a
transparent PNG sequence and composited over the cut.

1. Get each word's time in the *edited* timeline (remap `words.json` through the cut list,
   which `autocut.py` prints and recomputes the same way). Time every graphic to a spoken word.
2. Copy `examples/travel-ad-graphics.html` as a starting point. Layout on 1080×1920:
   - top pill at y≈120
   - face at 15–50%
   - captions at `--caption-y 0.575`
   - cards in the 1190–1650 zone
   - keep x within 120–960, clear of the TikTok/Reels right rail and bottom UI
   Don't invent stats, prices or claims. Illustrative mock content is fine only if the speech supports it.
3. Preview stills first (cheap):
   `node scripts/render_overlay.js graphics.html stills --stills 3.4,6.4,11.8`,
   overlay them on frames of the base cut, and Read the strip.
4. Full render: `node scripts/render_overlay.js graphics.html gfx_frames <duration>` (about a minute for 20s).
5. SFX: adapt `scripts/sfx_example.py` (synthesized whoosh, pop, ding and thud at given times) → `sfx.wav`.
6. Composite:
   ```bash
   ffmpeg -i base.mp4 -framerate 30 -i gfx_frames/%05d.png -i sfx.wav -filter_complex \
     "[0:v][1:v]overlay=0:0:eof_action=pass:format=auto,format=yuv420p[v];[2:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=0.8[s];[0:a][s]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[a]" \
     -map "[v]" -map "[a]" -c:v libx264 -crf 19 -c:a aac -b:a 192k -movflags +faststart out.mp4
   ```

## CMI videos: READ `CMI_KNOWLEDGE_BASE.md` FIRST
For any Creative Marketing Incentives (CMI) edit, `CMI_KNOWLEDGE_BASE.md` in this folder is the authority:
5 rotating styles (Signature, Skit, Say This Not That, Do the Math, 3 Ways), approved wording and
certificate names, safe zone, no silence cutting, no blank frames, end card rules and the export checklist.
Where it conflicts with older CMI notes below (e.g. autocut pause trimming, "35+", count-up nights),
the knowledge base wins.

## CMI color grade — CURRENTLY OFF (user grades manually until further notice)
Pass `--no-grade` to autocut.py: no LUT and no default eq/curves grade, so the export is neutral for the
user's own LUT. Only go back to the LUT below when the user says so.

### (paused) LUT grade
Pass `--lut content/brand/luts/timeless-elegance.cube --lut-mix 0.4` to autocut.py. The LUT replaces the default
eq/curves grade and is applied before captions; graphics are overlaid after, so brand colors stay exact.
The .cube is a licensed Rec.709 creative LUT kept out of git (content/brand/luts/ is ignored); if it is missing,
ask the user to re-attach it. For green screen footage, key and composite first, then grade the composite.


## Flubs and retakes (always, before cutting)
Run `python3 scripts/find_retakes.py words.json source.mov` on every raw take. It flags back-to-back
repeated words, repeated phrases within 6 s, cut-off words before a pause, and raw frame-jump cuts.
Then, for every flag AND every raw cut: re-transcribe that span on its own (pad with 0.5 s of silence),
read the audio envelope, and look at frames. Whisper often drops false starts ("so give" before a
restart), so a raw cut with nothing flagged still gets a listen. Keep the LAST complete take; remove the
earlier attempt by rebuilding source.mov with an ffmpeg concat at the pause or at the raw cut point
(keep raw.mov), then re-transcribe the rebuilt source before running autocut. Also listen to the first
word: if the take starts mid-word, splice a clean opener from a same-outfit video. Tell the user what was
removed.

## Green screen, 16:9 → 9:16 (when the user films wide on green)
Order: download to raw.mov → find_retakes on raw → rebuild if needed (keep 16:9) →
`python3 scripts/greenscreen.py raw.mov BACKGROUND source.mov --preview 2,8` → Read the stills →
full render (same command without --preview) → transcribe source.mov → autocut with `--lut` → graphics.
greenscreen.py auto-centers the 9:16 crop on the speaker (override with `--x 0.55`), samples the key
colour, chromakeys + despills, and composites over the background (image: slow push-in; video: looped).
Tune `--sim` up if green fringes remain, down if hair/edges get eaten; `--zoom 1.15` for a tighter frame;
`--bg-blur 6` to push the background back. A 1080p 16:9 source gives a 608px-wide crop (1.78x upscale,
soft); ask for 4K when possible. The LUT goes on in autocut, after the composite, so speaker and
background share one grade. Splices from other videos must be cropped/keyed the same way first.

## Stutter / lag check (always, on every raw)
Run `python3 scripts/fix_stutter.py raw.mov /dev/null --report`. If "repeats" is more than ~2% of frames,
the source repeats frames (choppy/laggy). Fix with `fix_stutter.py source.mov source_smooth.mov` (keeps real
frames at their times, rebuilds repeats with optical flow; audio copied), swap it in as source.mov, then cut.
If longest_freeze_s > ~0.3 s or real frames < ~10/s, lip movement was never recorded: smoothing helps head
motion but mouths won't match speech, so tell the user and ask for an original/full-quality export.

## STANDARD FORMAT (CMI, all videos from now on): face intro → infographics
Every CMI video uses this structure, smooth footage or not:
face for the first few seconds only (roughly 2-4 s, ending at the end of the first sentence or two, and
only where the raw is smooth), then fade to the branded background with full-screen infographics over
the voiceover for the rest. Do not extend the face section just because the footage stays smooth longer.
Make sure the fade finishes before the first autocut cut so it doesn't jump. Steps below.

## Voiceover section (how to build it)
Previously the rescue for choppy footage; now the standard. show the face only while the raw is smooth (end on a sentence), then fade to
`content/brand/cmi/vo-bg.png` and keep the full audio. Build source.mov by overlaying the raw with
`fade=t=out:st=FADE:d=0.45:alpha=1` on the looped background, run autocut as usual (captions stay),
and add full-screen "hero" visuals (big emoji + headline, top ~y300–1000) per line on top of the usual
lower cards; use a large centered wordmark (#wmTop) on the brand name instead of the lower third.
