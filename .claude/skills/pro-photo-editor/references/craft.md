# The craft: what makes an edit look expensive

These are the habits of high-end portrait and wedding editors. Use them to judge every
proof, not just to pick settings.

## The order of decisions
1. **Read the light first.** Where is it coming from, what color is it, what is clipped?
   You cannot recover blown highlights or invent detail in crushed black; plan around them.
2. **Global correction before any look.** Straighten, crop, black point, white balance,
   exposure. A look on top of a broken base just looks broken in a different color.
3. **Skin is the reference color.** Judge white balance on the skin, not on the walls.
   Healthy skin across every complexion sits on one hue line (the vectorscope "skin
   line"): neither green/yellow (sickly) nor magenta/pink (sunburnt). `skin_tone` steers it;
   `skin_hue` ~48 is pinker, ~56 more golden.
4. **Subject first, then the world.** The eye goes to the brightest, sharpest, most
   saturated, most contrasty place. Put the subject's face there (subject_light, eye_pop)
   and quiet the rest (bg_burn, vignette, desaturated greens/blues).
5. **The look.** Contrast shape, color grade (split tone + HSL), finish (glow, grain).
6. **Retouch last-but-one, sharpen last.**

## Signatures of a premium edit
- Skin: luminous, even, warm-neutral, **pores still visible**. Plastic skin is the #1 tell
  of a cheap edit. Stay at skin_smooth <= 0.5 unless the brief says "magazine".
- Highlights roll off softly; nothing on the face is clipped. Whites are clean, not grey.
- Blacks are real (unless the look is deliberately matte/film), and shadows hold detail.
- Greens and blues are calmer than in the camera file; oranges/skin are not over-saturated.
- Eyes are crisp with a little life in the iris, never glowing or white-bleached.
- The whole gallery matches: same skin tone, same warmth, same density, frame to frame.
- Restraint. If the edit is the first thing you notice, it is overdone. Pull back ~20%.

## What never to do without being asked
Change body shape, face shape, skin color/complexion, eye color, remove tattoos, freckles,
birthmarks or scars, or alter anything that changes what really happened in the photo.

## Diagnosing a proof
| You see | Turn |
|---|---|
| washed out, grey blacks | `auto_black` up, `blacks` down, `matte` 0 |
| skin green/yellow | `skin_tone` up, or `skin_hue` down a few, `tint` + a little |
| skin orange/red | `hsl.orange.sat` down, `hsl.red.sat` down, `skin_hue` up |
| face too dark vs background | `exposure_target` up, `subject_light` up, `bg_burn` up |
| crunchy / HDR look | `clarity`, `texture`, `shadows` down |
| plastic skin | `skin_smooth` down |
| busy, distracting background | `bg_burn`, `vignette`, `hsl.green/blue sat` down |
| noisy | `texture`/`sharpen` down, add `grain` 0.2-0.3 to turn noise into texture |
| flat, lifeless | `contrast`, `vibrance`, `whites` up a little |
