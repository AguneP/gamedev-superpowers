"""Open every lesson page of the built site and check that its demo draws.

Lesson pages load only the scripts a demo needs, so a demo can work in the test page
and still fail on its lesson page, for example when it uses a script nobody loaded.
This catches that.

    cd web && npm run build && cd .. && python tools/lesson_previews.py

Needs Playwright and Edge or Chromium (pip install playwright).
"""

import functools
import http.server
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "web/dist"

# Draws the preview canvas into a tiny canvas and counts distinct colors. A blank or
# failed preview has one color (or none); a drawn one has many.
COLORS = """(canvas) => {
  if (!canvas.width) return 0;
  const probe = document.createElement('canvas');
  probe.width = 64; probe.height = 40;
  const context = probe.getContext('2d');
  context.drawImage(canvas, 0, 0, 64, 40);
  const pixels = context.getImageData(0, 0, 64, 40).data;
  const seen = new Set();
  for (let i = 0; i < pixels.length; i += 4) seen.add(pixels[i] << 16 | pixels[i + 1] << 8 | pixels[i + 2]);
  return seen.size;
}"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve():
    handler = functools.partial(QuietHandler, directory=str(DIST))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def main():
    if not DIST.exists():
        sys.exit("web/dist is missing: run npm run build in web/ first")
    slugs = sorted(path.parent.name for path in (DIST / "lessons").glob("*/index.html"))
    server = serve()
    base = f"http://127.0.0.1:{server.server_port}"
    failures = []
    with sync_playwright() as playwright:
        channel = "msedge" if sys.platform == "win32" else None
        browser = playwright.chromium.launch(channel=channel, args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        page = browser.new_page(viewport={"width": 1100, "height": 900})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error).splitlines()[0]))
        page.on("console", lambda message: message.type == "error" and errors.append(message.text.splitlines()[0]))
        checked = 0
        for slug in slugs:
            errors.clear()
            page.goto(f"{base}/lessons/{slug}/")
            host = page.query_selector(".demo[data-slug]")
            canvas = host and host.wait_for_selector("canvas", timeout=10000)
            if not canvas:
                continue
            checked += 1
            canvas.scroll_into_view_if_needed()
            page.wait_for_timeout(1500)
            colors = canvas.evaluate(COLORS)
            if errors or colors < 4:
                failures.append((slug, host.get_attribute("data-scripts").split()[-1], colors, errors[:2]))
                print(f"FAIL {slug:32} {host.get_attribute('data-scripts').split()[-1]:16} colors={colors} {errors[:1]}")
        browser.close()
    server.shutdown()
    print(f"{checked - len(failures)} of {checked} lesson demos draw")
    # A failure names the lesson and the last script in its list, the file that defines it.
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
