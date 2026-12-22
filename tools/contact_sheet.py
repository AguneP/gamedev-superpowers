"""Render every demo off-screen and lay the frames out in contact sheets.

Usage: python tools/contact_sheet.py OUT_DIR [--only slug,slug] [--at 3.2] [--width 640]
"""
import argparse
import base64
import io
from pathlib import Path

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
# demo-test.html loads every demo script; the hash names no demo, so it runs no stress test.
PAGE = (ROOT / "tools/demo-test.html").as_uri() + "#__none__"
COLUMNS, ROWS, GAP, LABEL = 3, 4, 10, 18
STEP = 1 / 60

CAPTURE = """([slug, at, step, scale]) => {
  const def = Demo.defs[slug];
  const params = Object.fromEntries(def.params.map((p) => [p.k, p.v]));
  const mouse = { x: -1, y: -1, down: false, clicked: false, inside: false };
  const input = { keys: new Set(), pressed: new Set(), mouse, auto: true };
  const state = def.init(params);
  for (let t = 0; t < at; t += step) def.update(state, step, params, input);
  const canvas = document.createElement('canvas');
  const height = def.h || 300;
  canvas.width = 640 * scale;
  canvas.height = height * scale;
  const context = canvas.getContext('2d');
  context.scale(scale, scale);
  Demo._mouse = mouse;
  def.draw(context, state, params, 640, height, input);
  def.dispose?.(state);
  return canvas.toDataURL();
}"""


def capture(only, at, scale):
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="msedge", args=["--allow-file-access-from-files", "--use-angle=d3d11"])
        page = browser.new_page()
        page.goto(PAGE)
        page.evaluate("Promise.all([document.fonts.ready, Demo.art.everything()])")
        page.wait_for_timeout(800)
        slugs = page.evaluate("Object.keys(Demo.defs)")
        for slug in only or slugs:
            data = page.evaluate(CAPTURE, [slug, at, STEP, scale]).split(",")[1]
            yield slug, Image.open(io.BytesIO(base64.b64decode(data))).convert("RGB")
        browser.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("out", type=Path)
    parser.add_argument("--only", type=lambda value: value.split(","))
    parser.add_argument("--at", type=float, default=3.2)
    parser.add_argument("--width", type=int, default=640)
    options = parser.parse_args()
    options.out.mkdir(parents=True, exist_ok=True)

    frames = list(capture(options.only, options.at, options.width / 640))
    per_sheet = COLUMNS * ROWS
    for start in range(0, len(frames), per_sheet):
        page = frames[start:start + per_sheet]
        rows = [page[k:k + COLUMNS] for k in range(0, len(page), COLUMNS)]
        heights = [max(image.height for _, image in row) + LABEL + GAP for row in rows]
        sheet = Image.new("RGB", (min(COLUMNS, len(page)) * (options.width + GAP), sum(heights)))
        pen, top = ImageDraw.Draw(sheet), 0
        for row, height in zip(rows, heights):
            for column, (slug, image) in enumerate(row):
                left = column * (options.width + GAP)
                pen.text((left + 4, top + 3), slug, fill="white")
                sheet.paste(image, (left, top + LABEL))
            top += height
        sheet.save(options.out / f"sheet-{start // per_sheet:02}.png")
    print(f"{len(frames)} demos")


if __name__ == "__main__":
    main()
