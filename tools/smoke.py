"""End-to-end smoke test against the built Astro site (web/dist).

Usage:
    cd web && npm run build && cd .. && python tools/smoke.py
    python tools/smoke.py --all   # also runs tools/demo-test.html across every demo

Requires Playwright and Edge or Chromium.
"""

import functools
import http.server
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "web/dist"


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
        sys.exit("web/dist is missing: run `cd web && npm run build` first.")

    server = serve()
    base = f"http://127.0.0.1:{server.server_port}"
    errors = []
    heavy_data_fetches = []

    with sync_playwright() as pw:
        channel = "msedge" if sys.platform == "win32" else None
        browser = pw.chromium.launch(
            channel=channel,
            args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )
        page = browser.new_page(viewport={"width": 1366, "height": 900})
        page.set_default_timeout(10000)
        page.on("pageerror", lambda e: errors.append(f"pageerror {page.url}: {e}"))
        page.on("console", lambda m: errors.append(f"console {page.url}: {m.text}") if m.type == "error" else None)

        def on_request(req):
            if "handbook/data.js" in req.url and any(p in page.url for p in ("/learn/", "/roadmap/", "/sources/", "/books/")):
                heavy_data_fetches.append((page.url, req.url))

        page.on("request", on_request)

        # 1. Homepage: hero study lab tabs, theme toggle, responsive overflow, flagship deep dives
        page.goto(f"{base}/", wait_until="networkidle")
        assert page.title().startswith("GameDev Superpowers")
        assert page.evaluate("document.documentElement.dataset.theme") == "dark"
        page.locator("[data-theme-toggle]").click()
        assert page.evaluate("document.documentElement.dataset.theme") == "light"
        page.locator("[data-theme-toggle]").click()
        assert page.evaluate("document.documentElement.dataset.theme") == "dark"

        assert page.locator("#deep-dives .deep-grid li").count() >= 10
        # Switch study lab tabs lazily and verify each demo canvas mounts
        for tab_id in ("bsp", "lighting", "cache", "input"):
            page.locator(f'[data-lab-tab="{tab_id}"]').click()
            panel = page.locator(f'[data-lab-panel="{tab_id}"]')
            panel.locator("canvas").first.wait_for(state="visible", timeout=10000)
            assert panel.locator("canvas").count() >= 1, f"Study lab tab {tab_id} missing canvas"

        for width in (1366, 1024, 768, 390):
            page.set_viewport_size({"width": width, "height": 860})
            assert page.evaluate("document.documentElement.scrollWidth") <= width + 1, f"Horizontal overflow at {width}px"
        page.set_viewport_size({"width": 1366, "height": 900})

        # 2. Core lesson pages: demo canvas, fidelity badge, syntax-highlighted code, inline quiz
        checked_lessons = [
            "bsp-trees",
            "compute-shaders",
            "lighting-models",
            "entity-component-system",
            "fixed-timestep",
            "integrators",
            "ray-tracing",
            "mipmaps",
            "client-prediction",
            "coyote-time",
            "shadow-maps",
            "portal-rendering",
            "tunneling",
            "signed-distance-fields",
            "gpu-driven-rendering",
            "hit-stop",
        ]
        for slug in checked_lessons:
            page.goto(f"{base}/lessons/{slug}/", wait_until="networkidle")
            page.wait_for_selector(".demo canvas")
            page.wait_for_timeout(250)
            assert page.locator(".demo-fidelity").count() == 1, f"Missing fidelity badge on {slug}"
            assert page.locator(".code-block pre").count() >= 1, f"Missing code block on {slug}"

        # Interactive check on bsp-trees: pause, step, no quiz, agent panel
        page.goto(f"{base}/lessons/bsp-trees/", wait_until="networkidle")
        page.wait_for_selector(".demo canvas")
        page.locator('[data-a="pause"]').click()
        assert page.locator('[data-a="pause"]').get_attribute("aria-label") == "Play"
        page.locator(".demo-more summary").click()
        page.locator('[data-a="step"]').click()
        assert page.locator("[data-lesson-quiz]").count() == 0, "Lesson pages should not show a quiz"
        assert page.locator(".agent-panel").count() == 1, "Missing agent panel on bsp-trees"
        assert page.locator("[data-mark-done]").count() == 1, "Missing mark-as-done button"

        # The agent material lives on its own page: spec and engine notes, kept off the lesson
        page.goto(f"{base}/lessons/bsp-trees/agent/", wait_until="networkidle")
        assert page.locator("h2", has_text="Implementation spec").count() == 1, "Agent page has no spec"
        assert page.locator("h2", has_text="Engine notes").count() == 1, "Agent page has no engine notes"

        # 3. Demos gallery: card canvases that play when visible
        page.goto(f"{base}/demos/", wait_until="networkidle")
        assert page.locator('canvas[data-demo]').count() >= 180

        # 4. Course, Study path, Roadmap, Sources, Books: must render WITHOUT downloading 2 MB handbook/data.js
        page.goto(f"{base}/lessons/", wait_until="networkidle")
        assert page.locator("[data-stage-tab]").count() >= 7, "Course missing stage tabs"
        page.locator('[data-stage-tab="2"]').click()
        assert page.locator('[data-stage-section="2"]').is_visible()
        assert not page.locator('[data-stage-section="1"]').is_visible()
        page.locator('[data-stage-tab="all"]').click()

        page.goto(f"{base}/roadmap/", wait_until="networkidle")
        assert page.locator("[data-plan-item]").count() > 0, "Roadmap shows no items"

        page.goto(f"{base}/learn/", wait_until="networkidle")
        page.wait_for_selector(".trail .step")
        # Timed mode toggle and presets are directly visible on the Study path
        page.locator('[data-mode="timed"]').click()
        assert page.locator('[data-preset="30"]').is_visible(), "Timed duration presets should appear"
        page.locator('[data-preset="30"]').click()
        page.locator(".trail .step").first.click()
        page.wait_for_selector(".study-session .demo canvas")
        assert page.locator("[data-clock]").is_visible(), "Timed countdown bar should be visible in timed mode"
        page.locator("[data-ready]").first.click()
        assert page.locator(".reading-recall[data-locked='true']").count() == 1, "Notes should lock during recall"
        page.locator("[data-answer='0']").click()
        assert "10 XP" in page.locator(".feedback").inner_text()
        assert page.locator(".reading-recall[data-locked='true']").count() == 0, "Notes should unlock after answering"

        page.goto(f"{base}/sources/", wait_until="networkidle")
        page.wait_for_selector(".results article")
        assert page.locator(".results article").count() > 0

        page.goto(f"{base}/books/", wait_until="networkidle")
        page.wait_for_selector(".results article")
        assert page.locator(".results article").count() > 0

        assert not heavy_data_fetches, f"Pages unexpectedly loaded 2MB data.js: {heavy_data_fetches}"

        # 5. Build It guides: starter scaffold code block present
        page.goto(f"{base}/build/game-loop-arcade/", wait_until="networkidle")
        assert page.locator(".scaffold .code-block pre").count() == 1

        # 6. GameDev Daily: Spot canvases on R1, live demo viewport on R2, click-to-review on R1
        page.goto(f"{base}/daily/", wait_until="networkidle")
        page.wait_for_selector(".daily-round")
        assert page.locator(".daily-topic").count() == 1, "Daily round missing topic tag"
        page.wait_for_selector(".daily-pair canvas")
        page.keyboard.press("a")
        page.wait_for_selector(".daily-result")
        page.keyboard.press("Enter")
        page.wait_for_selector(".daily-viewport[data-ready='true'] canvas")
        page.locator(".daily-track button.daily-track-btn").first.click()
        page.wait_for_selector(".daily-review-card")

        if "--all" in sys.argv:
            page.goto((ROOT / "tools/demo-test.html").as_uri(), timeout=420000)
            log = page.locator("#log").inner_text()
            print(log.splitlines()[-1], [line for line in log.splitlines() if "FAIL" in line])
            assert "FAIL" not in log

        browser.close()

    server.shutdown()
    if errors:
        print("FAIL errors:", errors)
        sys.exit(1)
    print(f"Smoke test passed cleanly ({len(checked_lessons)} lessons + home/demos/learn/roadmap/sources/books/build/daily).")


if __name__ == "__main__":
    main()
