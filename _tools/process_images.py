#!/usr/bin/env python3
"""Make web copies of project photos: no metadata, upright, 480/960/1600 px, WebP + JPEG.

    python _tools/process_images.py electronavigator

Reads _tools/images/<project>.json, writes assets/images/<project>/web/ and the size
manifest _data/project_images/<project>.json. Needs Pillow (pip install pillow).
Sources can be camera originals: nothing but pixels is copied to the output.
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
WIDTHS = (480, 960, 1600)


def main(project):
    cfg = json.loads((ROOT / "_tools" / "images" / f"{project}.json").read_text("utf-8"))
    src_dir = ROOT / cfg["source_dir"]
    out_dir = ROOT / "assets" / "images" / project / "web"
    out_dir.mkdir(parents=True, exist_ok=True)
    manifest_path = ROOT / "_data" / "project_images" / f"{project}.json"
    manifest = {}

    for name, item in cfg["images"].items():
        im = ImageOps.exif_transpose(Image.open(src_dir / item["src"])).convert("RGB")
        # "blur": [left, top, right, bottom] as fractions, to hide anything left on a screen
        for box in item.get("blur", []):
            px = tuple(round(v * (im.width if i % 2 == 0 else im.height)) for i, v in enumerate(box))
            im.paste(im.crop(px).filter(ImageFilter.GaussianBlur(12)), px)
        widths = sorted({min(w, im.width) for w in WIDTHS})
        for w in widths:
            h = round(im.height * w / im.width)
            small = im.resize((w, h), Image.LANCZOS)
            # A fresh image carries no EXIF, XMP, GPS or colour-profile blocks
            clean = Image.new("RGB", small.size)
            clean.paste(small)
            clean.save(out_dir / f"{name}-{w}.webp", "WEBP", quality=item.get("webp", 78), method=6)
            clean.save(out_dir / f"{name}-{w}.jpg", "JPEG", quality=80, optimize=True, progressive=True)
        manifest[name] = {"w": im.width, "h": im.height, "widths": widths}
        print(f"{name}: {widths}")

    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", "utf-8")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: python _tools/process_images.py <project>")
    main(sys.argv[1])
