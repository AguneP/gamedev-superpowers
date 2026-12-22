"""Screenshot key pages of the built site at desktop and phone width.

    cd web && npm run build && cd .. && python tools/page_shots.py OUT_DIR [--pages home,lessons,lessons/coyote-time] [--full]

Serves web/dist on a local port, opens each page at 1280 px and 390 px wide, in dark
and light, and saves a PNG per page, width and theme. It also reports pages that
scroll sideways on a phone. Needs Playwright and Edge or Chromium.
"""

import argparse
import functools
import http.server
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "web/dist"
PAGES = [
    "/",
    "/lessons/",
    "/lessons/coyote-time/",
    "/lessons/fixed-timestep/",
    "/roadmap/",
    "/build/",
    "/symptoms/",
    "/demos/",
    "/case-studies/",
    "/daily/",
    "/learn/",
]
WIDTHS = {"desktop": (1280, 900), "phone": (390, 844)}


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(dist):
    handler = functools.partial(Quiet, directory=str(dist))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("out", type=Path)
    parser.add_argument("--pages", default=",".join(PAGES))
    parser.add_argument("--themes", default="dark,light")
    parser.add_argument("--dist", type=Path, default=DIST, help="built site to serve (default web/dist)")
    parser.add_argument("--full", action="store_true", help="capture the full page, not only the first screen")
    options = parser.parse_args()
    options.out.mkdir(parents=True, exist_ok=True)
    server = serve(options.dist)
    base = f"http://127.0.0.1:{server.server_address[1]}"
    overflow = []
    with sync_playwright() as playwright:
        try:
            browser = playwright.chromium.launch(channel="msedge" if sys.platform == "win32" else None, args=["--enable-gpu"])
        except Exception:
            browser = playwright.chromium.launch(args=["--enable-gpu"])
        for theme in options.themes.split(","):
            for label, (width, height) in WIDTHS.items():
                context = browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=1)
                context.add_init_script(f"localStorage.setItem('gfg.theme', '{theme}')")
                page = context.new_page()
                for path in options.pages.split(","):
                    # accept "lessons/x" as well as "/lessons/x/" (Git Bash rewrites leading slashes)
                    path = "/" + "/".join(part for part in path.replace("\\", "/").split("/") if part)
                    path = "/" if path in ("/", "/home") else path + "/"
                    page.goto(base + path, wait_until="networkidle")
                    page.evaluate("document.fonts.ready")
                    page.wait_for_timeout(600)
                    name = path.strip("/").replace("/", "_") or "home"
                    page.screenshot(path=str(options.out / f"{name}-{label}-{theme}.png"), full_page=options.full)
                    wide = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
                    if wide > 0:
                        overflow.append(f"{path} at {width}px scrolls sideways by {wide}px")
                context.close()
        browser.close()
    server.shutdown()
    print("\n".join(overflow) or "no sideways scroll")
    print(f"saved to {options.out}")


if __name__ == "__main__":
    main()
