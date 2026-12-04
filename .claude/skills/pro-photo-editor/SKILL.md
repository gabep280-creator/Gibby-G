---
name: pro-photo-editor
description: Finish photos like a high-end ($5k) photographer's editor and retoucher - exposure, white balance, skin-true color, natural skin retouching, subject light, a signature color grade, sharpening and export. Use whenever the user sends photos to edit, enhance, color grade, retouch, "make look professional", "give it the wow factor", or briefs a photo project. Not for generating new images or for video.
---

# Pro Photo Editor

The goal is the reaction "I paid a top photographer for this": luminous skin, clean
color, real depth, and a consistent look across the set, with nothing that reads as
"filtered". Restraint is the skill; the tools are in `scripts/`.

Read `references/craft.md` once per session before the first edit: it is the judgment
behind every setting.

## Setup (once per session)
```bash
pip install -q -r .claude/skills/pro-photo-editor/requirements.txt
```
Use opencv **4.x** (`<5`): 5.x lacks the bundled face/eye detectors.

## Workflow for every project

1. **Get the brief.** The user briefs each project. Map it onto `references/brief-template.md`.
   Missing answers get defaults (`signature` look, natural retouch, matched set). Only ask
   when a choice really changes the result and can't be shown as options instead.
2. **Find the files.** Use the original files (JPEG, HEIC, PNG or camera RAW), never a
   screenshot or a re-compressed chat preview. An image that reached you only inline,
   with no file on disk, can't be edited at full quality: say so and ask for the files.
   Work in `photo-edits/<project>/` at the repo root (gitignored: client photos are private
   and never get committed or pushed). Keep `originals/` read-only, write to `edits/`.
3. **Read each photo** before editing:
   `python3 .claude/skills/pro-photo-editor/scripts/analyze.py originals/*`
   Then look at the photos yourself (Read the image). Note the light, the cast, what is
   clipped, where faces are, and anything the script can't see (crooked horizon,
   distracting objects, closed eyes, missed focus).
4. **Proof one hero shot first.** Edit the strongest frame in the brief's look, plus 1-2
   alternate looks when the brief is open, and make a sheet:
   ```bash
   S=.claude/skills/pro-photo-editor/scripts
   python3 $S/edit.py originals/IMG_1.jpg -o proofs --look signature --report
   python3 $S/edit.py originals/IMG_1.jpg -o proofs --look golden --suffix _golden
   python3 $S/compare.py originals/IMG_1.jpg proofs/IMG_1_edit.jpg -o proofs/before_after.jpg
   python3 $S/compare.py --sheet proofs/*.jpg -o proofs/looks.jpg
   ```
   **Look at every proof yourself, including a 100% face crop**, and fix what
   `references/craft.md`'s diagnosis table finds before showing anything. Then send the
   before/after and the look sheet (SendUserFile) and ask for picks only if the brief left
   the look open. Otherwise carry on.
5. **Batch the set** with one locked recipe so the gallery matches. Auto exposure, black
   point and skin-tone correction normalize each frame to the same targets, so one recipe
   fits a set shot in changing light:
   ```bash
   python3 $S/edit.py originals/* -o edits --look signature --set skin_smooth=0.4 --web --report
   ```
   Save the final recipe as `photo-edits/<project>/recipe.json` (a look file) so the
   project can be re-run or extended later with `--look photo-edits/<project>/recipe.json`.
6. **QA the whole set** on a contact sheet: skin tone and brightness match frame to frame,
   no clipped faces, no halos, no plastic skin, horizons straight. Re-run outliers with
   per-image `--set` tweaks.
7. **Deliver**: full-res JPEGs (sRGB, quality 95, EXIF kept) and `_web` 2048px copies for
   social, sent with SendUserFile, plus a before/after of the best frame. Say in a line or
   two what was done and what you'd suggest next (an alternate look, a B&W version, crops).

## The looks (`looks/*.json`)
| look | use it for |
|---|---|
| `signature` | default luxury portrait finish: bright, clean, true color, warm skin |
| `golden` | golden hour, couples, beach, outdoor family: honey glow, soft greens |
| `cinematic` | moody: deep contrast, teal shadows, warm skin, dark edges; night, urban, menswear |
| `airy` | light & airy: weddings, maternity, newborn, florals, brunch |
| `editorial-bw` | rich B&W: headshots, fashion, emotional moments |
| `film` | portrait-film emulation: faded blacks, pastel skin, grain |
| `commercial` | crisp brand/product/real-estate/food/business headshots |

Any setting can be overridden: `--set key=value` (JSON values), `--strength 0.7` blends
the whole creative look toward neutral. Settings and ranges are documented at the top
of `scripts/edit.py` (`DEFAULTS`). For a user's reference photo ("make it look like
this"), analyze the reference, pick the closest look, and match warmth, black level,
contrast and saturation by eye with `--set`, comparing side by side.

## Beyond the local tools
- **Crop / straighten:** do it before `edit.py` with Pillow (rotate with `expand=False`
  plus a crop; keep 4:5 for Instagram portrait, 3:2 or 2:3 for prints).
- **Removing objects or people, swapping skies, fixing closed eyes, extending a crop,
  upscaling a soft or small photo:** these need generative AI. If the Higgsfield tools are
  connected (`upscale_image`, `outpaint_image`, image editing), they cost credits: tell the
  user what it costs and ask first. Always finish the result through `edit.py` so it
  matches the set.

## Never, unless the user asks
Reshape bodies or faces, change skin color/complexion or eye color, remove tattoos,
freckles, birthmarks or scars, or alter what actually happened in the photo. Never commit
or upload the user's photos anywhere they didn't ask for.
