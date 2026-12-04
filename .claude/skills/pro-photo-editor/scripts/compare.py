#!/usr/bin/env python3
"""Before/after proofs and contact sheets.

  compare.py BEFORE AFTER -o proof.jpg            side-by-side, labeled
  compare.py --sheet A.jpg B.jpg C.jpg -o sheet.jpg   grid of looks/variants (labels = file names)
"""
import argparse
import os

from PIL import Image, ImageDraw, ImageFont, ImageOps

try:
    import pillow_heif
    pillow_heif.register_heif_opener()
except Exception:
    pass


def font(sz):
    for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
              "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf"):
        if os.path.exists(f):
            return ImageFont.truetype(f, sz)
    return ImageFont.load_default()


def open_rgb(p, h):
    im = ImageOps.exif_transpose(Image.open(p)).convert("RGB")
    return im.resize((max(1, int(im.width * h / im.height)), h), Image.LANCZOS)


def label(im, text):
    d = ImageDraw.Draw(im)
    f = font(max(14, im.height // 28))
    pad = f.size // 2
    tw = d.textlength(text, font=f)
    d.rectangle([0, 0, tw + pad * 2, f.size + pad * 2], fill=(0, 0, 0))
    d.text((pad, pad), text, font=f, fill=(255, 255, 255))
    return im


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("images", nargs="+")
    ap.add_argument("-o", "--out", required=True)
    ap.add_argument("--sheet", action="store_true")
    ap.add_argument("--height", type=int, default=900)
    ap.add_argument("--cols", type=int, default=0)
    a = ap.parse_args()

    if not a.sheet:
        b, af = a.images[:2]
        ims = [label(open_rgb(b, a.height), "BEFORE"), label(open_rgb(af, a.height), "AFTER")]
        cols = 2
    else:
        ims = [label(open_rgb(p, a.height), os.path.splitext(os.path.basename(p))[0]) for p in a.images]
        cols = a.cols or min(4, len(ims))
    gap = 8
    rows = [ims[i:i + cols] for i in range(0, len(ims), cols)]
    W = max(sum(i.width for i in r) + gap * (len(r) - 1) for r in rows)
    H = sum(max(i.height for i in r) for r in rows) + gap * (len(rows) - 1)
    canvas = Image.new("RGB", (W, H), (20, 20, 20))
    y = 0
    for r in rows:
        x = 0
        for im in r:
            canvas.paste(im, (x, y))
            x += im.width + gap
        y += max(i.height for i in r) + gap
    canvas.save(a.out, quality=90)
    print(a.out)


if __name__ == "__main__":
    main()
