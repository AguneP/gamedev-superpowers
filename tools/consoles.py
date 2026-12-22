"""Fetch the photo of every console in data/consoles.json from Wikimedia Commons.

    python tools/consoles.py [--only nes,game-boy]

data/console-photos.json names one Commons file per photo: one for each console, under its
slug, and one for each version or model in data/consoles.json that names a `photo`. --only
takes a console's slug, which refreshes its models too, or the name of one photo. A photo on a white backdrop is
cut out: `white` is the lightness (0 to 255) that counts as backdrop. A photo with a real
background needs an `outline`, the corners of the console from 0 to 1.
Writes web/src/assets/consoles/<slug>.webp and stores the author and license the page has to
show. Needs Pillow, numpy and scipy.
"""

import argparse
import html
import io
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
CONSOLES = ROOT / "data/consoles.json"
PHOTOS = ROOT / "data/console-photos.json"
OUT = ROOT / "web/src/assets/consoles"
FETCH_WIDTH = 1280
SIZE = (960, 800)
MODEL_SIZE = (640, 540)  # Models are shown smaller than their console.
FREE = re.compile(r"public domain|cc0|cc by(-sa)? \d", re.I)


def fetch(url):
    request = urllib.request.Request(url, headers={"User-Agent": "gamedev-superpowers-photos/1.0"})
    for wait in (2, 5, 10, 20):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return response.read()
        except urllib.error.HTTPError as error:
            if error.code != 429:
                raise
            time.sleep(wait)
    raise RuntimeError(f"Commons keeps refusing {url}")


def commons(files):
    """The thumbnail address, author and license of each file, 50 files per request."""
    found = {}
    for start in range(0, len(files), 50):
        query = {
            "action": "query",
            "prop": "imageinfo",
            "iiprop": "url|extmetadata",
            "iiurlwidth": FETCH_WIDTH,
            "titles": "|".join(f"File:{name}" for name in files[start : start + 50]),
            "format": "json",
            "formatversion": 2,
        }
        reply = json.loads(fetch("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(query)))
        for page in reply["query"]["pages"]:
            if "imageinfo" not in page:
                raise SystemExit(f"Not on Commons: {page['title']}")
            found[page["title"].removeprefix("File:")] = page["imageinfo"][0]
    return found


def cut_out(image, white):
    """Clear the white backdrop, holes such as a cable loop included, and keep a soft edge."""
    pixels = np.asarray(image.convert("RGB"))
    lightness = pixels.min(axis=2)
    regions, count = ndimage.label(lightness >= white)
    if not count:
        return image.convert("RGBA")
    index = np.arange(1, count + 1)
    area = ndimage.sum_labels(np.ones_like(regions), regions, index)
    mean = ndimage.mean(lightness, regions, index)
    border = np.unique(np.concatenate([regions[0], regions[-1], regions[:, 0], regions[:, -1]]))
    hole = (area > 100) & (mean > 253)
    backdrop = np.isin(regions, np.concatenate([border[border > 0], index[hole]]))
    console = ndimage.binary_erosion(~backdrop, iterations=1)
    parts, _ = ndimage.label(console)
    console &= np.bincount(parts.ravel())[parts] > parts.size * 0.001  # Drops dust on the backdrop.
    # Edge pixels hold some of the white behind them, so they take the color next to them.
    inside = ndimage.binary_erosion(console, iterations=2)
    nearest = ndimage.distance_transform_edt(~inside, return_distances=False, return_indices=True)
    color = np.where(inside[..., None], pixels, pixels[tuple(nearest)])
    alpha = Image.fromarray((console * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    result = Image.fromarray(color.astype(np.uint8)).convert("RGBA")
    result.putalpha(alpha)
    return result


def follow(image, outline):
    """Keep what lies inside the outline, drawn at four times the size for a smooth edge."""
    mask = Image.new("L", (image.width * 4, image.height * 4))
    ImageDraw.Draw(mask).polygon([(x * mask.width, y * mask.height) for x, y in outline], fill=255)
    result = image.convert("RGBA")
    result.putalpha(mask.resize(image.size, Image.Resampling.LANCZOS))
    return result


def make(name, entry, address, size):
    image = Image.open(io.BytesIO(fetch(address)))
    if outline := entry.get("outline"):
        image = follow(image, outline)
    elif image.convert("RGBA").getchannel("A").getextrema()[0] > 0:
        image = cut_out(image, entry.get("white", 250))
    image = image.convert("RGBA")
    image = image.crop(image.getchannel("A").point(lambda a: 255 if a > 24 else 0).getbbox())
    image.thumbnail(size, Image.Resampling.LANCZOS)
    image.save(OUT / f"{name}.webp", quality=86)


def plain(value):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", value))).strip()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--only", help="console slugs or photo names to refresh, separated by commas")
    options = parser.parse_args()
    photos = json.loads(PHOTOS.read_text(encoding="utf-8"))
    consoles = json.loads(CONSOLES.read_text(encoding="utf-8"))
    models = {c["slug"]: [m["photo"] for m in c.get("models", []) if "photo" in m] for c in consoles}
    only = options.only.split(",") if options.only else list(photos)
    chosen = {name: photos[name] for slug in only for name in (slug, *models.get(slug, []))}
    details = commons([entry["file"] for entry in chosen.values()])
    OUT.mkdir(parents=True, exist_ok=True)

    for entry in chosen.values():
        info = details[entry["file"]]
        facts = {key: plain(field["value"]) for key, field in info["extmetadata"].items() if isinstance(field["value"], str)}
        license_name = facts.get("LicenseShortName", "")
        if not FREE.search(license_name):
            raise SystemExit(f"{entry['file']}: {license_name or 'no license'} is not a free license")
        # A short credit written by hand wins over the long ones some files carry.
        entry.setdefault("author", facts["Artist"])
        entry["license"] = license_name
        if "LicenseUrl" in facts:
            entry["licenseUrl"] = facts["LicenseUrl"].replace("http://", "https://")
        entry["page"] = info["descriptionurl"]

    addresses = [details[entry["file"]]["thumburl"].split("?")[0] for entry in chosen.values()]
    with ThreadPoolExecutor(3) as pool:
        sizes = [SIZE if name in models else MODEL_SIZE for name in chosen]
        list(pool.map(make, chosen, chosen.values(), addresses, sizes))
    PHOTOS.write_text(json.dumps(photos, indent=1, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    print(f"{len(chosen)} photos written")


if __name__ == "__main__":
    main()
