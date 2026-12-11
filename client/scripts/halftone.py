"""Halftone portrait for the home hero (option B).

Turns an iPhone portrait-mode photo (HEIC) into the two dot masks the hero
uses: public/portrait/halftone-light.webp and halftone-dark.webp, plus
halftone-dots.png, each dot's radius for the mouse lens (red: light theme,
green: dark; one pixel per dot, in 1/255ths of DOT_MAX cells). The masks
are white dots on transparent; the page paints them in the ink colour
(`.halftone` in app/app.css). The light mask sizes dots by darkness (ink on
paper), the dark one by lightness (paper-coloured dots on ink): one mask
would show a photo negative in the dark theme.

The person is cut out with the photo's own portrait matte (the
"portraiteffectsmatte" auxiliary image iPhones store in portrait mode), so
no background removal model is needed. The photo itself never goes in the
repo: run this once and commit only the two masks.

    py -m pip install pillow pillow-heif
    py scripts/halftone.py <photo.HEIC> [--preview <dir>]

Run from client/. The crop and the matte clean-up below are set for the photo
in use (IMG_1884); a different photo needs its own CROP and keep().
"""

import argparse
import math
from pathlib import Path

import pillow_heif
from PIL import Image, ImageDraw, ImageFilter, ImageOps

MATTE = "urn:com:apple:photo:2018:aux:portraiteffectsmatte"

# Head and shoulders, 4:5, in source pixels (left, top, right, bottom).
CROP = (1835, 1290, 2595, 2240)
W, H = 1000, 1250  # mask size; sharp up to ~500 CSS px wide on 2x screens
CELL = 10  # dot pitch in mask pixels (100 columns)
SS = 4  # supersampling for smooth dot edges
GAMMA = {"light": 1.6, "dark": 1.3}  # tone curve per theme
DOT_MAX = 0.6  # largest radius stored in halftone-dots.png, in cells


def keep(sx: float, sy: float) -> bool:
    """Clip where the matte is wrong. Around the head it bleeds into the
    bright truck behind, so above the shoulders only an oval for the head
    and a neck band that widens into the shoulders are kept."""
    if sy >= 1715:
        return True
    head = ((sx - 2213) / 101) ** 2 + ((sy - 1514) / 137) ** 2 <= 1
    neck = sy > 1598 and abs(sx - 2215) < 68 + max(0, sy - 1630) * 3.2
    stray = sx < 2150 and sy < 1690  # a mirror at the left shoulder
    return head or (neck and not stray)


def dots(
    photo: Image.Image, matte: Image.Image, theme: str
) -> tuple[Image.Image, Image.Image]:
    """The mask, and each dot's radius (one pixel per dot) for the lens."""
    cols, rows = W // CELL, H // CELL
    x0, y0, x1, y1 = CROP
    radii = Image.new("L", (cols, rows), 0)
    out = Image.new("L", (W * SS, H * SS), 0)
    draw = ImageDraw.Draw(out)
    for r in range(rows):
        for c in range(cols):
            sx = x0 + (c + 0.5) / cols * (x1 - x0)
            sy = y0 + (r + 0.5) / rows * (y1 - y0)
            m = matte.getpixel((c, r)) / 255
            if not keep(sx, sy) or m < 0.35:
                continue
            v = photo.getpixel((c, r)) / 255
            tone = (v if theme == "dark" else 1 - v) ** GAMMA[theme]
            tone = 0.08 + 0.92 * tone  # light areas keep a faint dot
            m *= min(1, (rows - r) / (rows * 0.28))  # dissolve the bottom
            rad = CELL * SS * 0.5 * 1.15 * math.sqrt(tone * min(1, m * 1.2))
            if rad < SS * 0.6:
                continue
            radii.putpixel((c, r), round(rad / (CELL * SS) / DOT_MAX * 255))
            cx = (c + 0.5 + (0.5 if r % 2 else 0)) * CELL * SS  # offset rows
            cy = (r + 0.5) * CELL * SS
            draw.ellipse((cx - rad, cy - rad, cx + rad, cy + rad), fill=255)
    return out.resize((W, H), Image.LANCZOS), radii


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("photo", type=Path, help="iPhone portrait-mode HEIC")
    ap.add_argument("--out", type=Path, default=Path("public/portrait"))
    ap.add_argument("--preview", type=Path, help="also write PNG previews here")
    args = ap.parse_args()

    heif = pillow_heif.open_heif(args.photo)
    aux = (heif[0].info.get("aux") or {}).get(MATTE)
    if not aux:
        raise SystemExit("No portrait matte: take the photo in portrait mode.")
    photo = heif[0].to_pillow().convert("L")
    matte = heif[0].get_aux_image(aux[0]).to_pillow()
    matte = matte.resize(photo.size, Image.BILINEAR)
    photo, matte = photo.crop(CROP), matte.crop(CROP)

    cols, rows = W // CELL, H // CELL
    # Open then close: drops specks and pinholes in the matte.
    matte = matte.filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(9))
    matte = matte.resize((cols, rows), Image.LANCZOS)
    photo = photo.resize((cols, rows), Image.LANCZOS)
    # Spread the person's tones over the full range (background excluded).
    photo = ImageOps.equalize(photo, mask=matte.point(lambda v: 255 if v > 128 else 0))

    args.out.mkdir(parents=True, exist_ok=True)
    radii = {}
    for theme, (paper, ink) in {
        "light": ((246, 241, 233), (28, 25, 22)),
        "dark": ((28, 25, 22), (236, 229, 216)),
    }.items():
        alpha, radii[theme] = dots(photo, matte, theme)
        mask = Image.merge("LA", (Image.new("L", (W, H), 0), alpha)).convert("RGBA")
        # Lossy alpha at 60 looks the same as lossless at half the size.
        path = args.out / f"halftone-{theme}.webp"
        mask.save(path, "WEBP", quality=90, alpha_quality=60, method=6)
        print(f"{path}  {path.stat().st_size // 1024} KB")
        if args.preview:
            args.preview.mkdir(parents=True, exist_ok=True)
            prev = Image.new("RGB", (W, H), paper)
            prev.paste(ink, mask=alpha)
            prev.save(args.preview / f"halftone-{theme}.png")
    path = args.out / "halftone-dots.png"
    zero = Image.new("L", radii["light"].size, 0)
    Image.merge("RGB", (radii["light"], radii["dark"], zero)).save(path, optimize=True)
    print(f"{path}  {path.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
