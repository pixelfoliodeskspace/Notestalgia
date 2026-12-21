"""
Batch-optimize Notestalgia book cover images into lightweight responsive WebP files.

Usage:
  1. Place high-resolution PNG/JPG/WebP covers into ./raw-covers/
  2. Run: python scripts/optimize-covers.py
  3. Commit the generated files from ./public/covers/ into git:
       - <slug>-400.webp  (grid thumbnail, ~12–25 KB)
       - <slug>-800.webp  (detail modal / hero, ~30–60 KB)
  4. In catalog.json (or Catalogue Studio), set:
       "coverThumb": "/covers/<slug>-400.webp",
       "coverImage": "/covers/<slug>-800.webp"

Requires Pillow: pip install pillow
"""

from pathlib import Path
from PIL import Image, ImageOps

RAW_DIR = Path("raw-covers")
OUT_DIR = Path("public/covers")
SIZES = [(400, 78), (800, 82)]  # (width_px, webp_quality)
SUPPORTED = {".png", ".jpg", ".jpeg", ".webp"}


def optimize_one(src: Path, out_dir: Path) -> None:
    slug = src.stem.lower().replace(" ", "-").replace("_", "-")
    with Image.open(src) as img:
        img = ImageOps.exif_transpose(img).convert("RGB")
        target_ratio = 3 / 4
        w, h = img.size
        current_ratio = w / h

        # Gently center-crop to exact 3:4 portrait aspect ratio for consistent shelves
        if current_ratio > target_ratio:
            new_w = int(h * target_ratio)
            left = (w - new_w) // 2
            img = img.crop((left, 0, left + new_w, h))
        elif current_ratio < target_ratio:
            new_h = int(w / target_ratio)
            top = (h - new_h) // 2
            img = img.crop((0, top, w, top + new_h))

        for width, quality in SIZES:
            height = round(width * 4 / 3)
            resized = img.resize((width, height), Image.Resampling.LANCZOS)
            dest = out_dir / f"{slug}-{width}.webp"
            resized.save(dest, "WEBP", quality=quality, method=6)
            kb = dest.stat().st_size / 1024
            print(f"  -> {dest} ({kb:.1f} KB)")


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    if not RAW_DIR.exists():
        RAW_DIR.mkdir(parents=True, exist_ok=True)
        print(f"Created {RAW_DIR}/. Drop raw PNG/JPG book covers there and run again.")
        return

    files = sorted(p for p in RAW_DIR.iterdir() if p.suffix.lower() in SUPPORTED)
    if not files:
        print(f"No images found in {RAW_DIR}/.")
        return

    for path in files:
        print(f"Optimizing {path.name}...")
        optimize_one(path, OUT_DIR)


if __name__ == "__main__":
    main()
