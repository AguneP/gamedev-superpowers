"""Turn the rendered sheets into the files the site loads. python media/demo-art/pack.py RENDERS_DIR [sheet,sheet]"""
import sys
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parents[2] / "web/public/handbook/assets/kit"
SPRITES = ("robot", "brute", "doll", "props")
FAR = ("night0", "night1", "dawn0", "dawn1", "snow0", "snow1", "dusk0", "dusk1", "city0", "desert0", "space0")  # too far away for a lamp to reach
source, names = Path(sys.argv[1]), sys.argv[2].split(",") if len(sys.argv) > 2 else None
OUT.mkdir(parents=True, exist_ok=True)
for path in sorted(source.glob("*.png")):
    sheet = path.stem.removesuffix("_mask").removesuffix("_normal")
    known = sheet in SPRITES or (source / f"{sheet}_mask.png").exists()
    if not known or (names and sheet not in names):
        continue
    # Only sprites take a tint, and only near scenery is lit by lamps.
    if (path.stem.endswith("_mask") and sheet not in SPRITES) or (path.stem.endswith("_normal") and sheet in FAR):
        continue
    target = OUT / f"{path.stem}.webp"
    Image.open(path).convert("RGBA").save(target, "WEBP", lossless=path.stem.endswith("_mask"), quality=90, method=6)
    print(target.name, target.stat().st_size // 1024, "KB")
