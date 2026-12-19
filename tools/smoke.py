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


class SmokeServer(http.server.ThreadingHTTPServer):
    # Chromium can request more than five assets together on a cold page load.
    request_queue_size = 64


def serve():
    handler = functools.partial(QuietHandler, directory=str(DIST))
    server = SmokeServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def main():
    if not DIST.exists():
        sys.exit("web/dist is missing: run `cd web && npm run build` first.")
    assert not (DIST / "handbook/data.js").exists(), "Retired 3MB handbook/data.js should not ship in web/dist"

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
        page.on("console", lambda m: errors.append(f"console {page.url} ({m.location.get('url')}): {m.text}") if m.type == "error" else None)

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

        assert page.locator(".entry-doors .door").count() == 2, "Homepage missing junior/senior entry doors"
        assert page.locator("#deep-dives .deep-grid li").count() >= 6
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

        # 2. Core lesson pages: demo canvas, fidelity badge, syntax-highlighted code, quiz handoff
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

        # Interactive check on bsp-trees: pause, step, no inline quiz on reading page, handoff to /check/, agent panel
        page.goto(f"{base}/lessons/bsp-trees/", wait_until="networkidle")
        page.wait_for_selector(".demo canvas")
        page.locator('[data-a="pause"]').click()
        assert page.locator('[data-a="pause"]').get_attribute("aria-label") == "Play"
        page.locator(".demo-more summary").click()
        page.locator('[data-a="step"]').click()
        assert page.locator("[data-lesson-check]").count() == 0, "Questions should live on /check/, not inline on lesson pages"
        assert page.locator("#sources .source-card").count() >= 1, "Missing prominent sources showcase on bsp-trees"
        assert page.locator(".agent-panel").count() == 1, "Missing agent panel on bsp-trees"
        assert page.locator(".agent-panel [data-brief]").count() == 0, "Human lesson page should not inline full agent brief"
        assert page.locator(".agent-panel [data-agent-copy]").count() == 1, "Agent panel missing on-demand copy button"
        page.locator("[data-answer-cta]").click()
        page.wait_for_url("**/lessons/bsp-trees/check/")
        assert page.locator("[data-lesson-check]").count() == 1, "Dedicated check page missing scenario question"
        page.locator('[data-lesson-check] [data-choice-index="0"]').click()
        assert "+25 XP" in page.locator("[data-check-feedback]").inner_text(), "Passing lesson check should award +25 XP"

        # The agent material lives on its own page: spec and engine notes, kept off the lesson
        page.goto(f"{base}/lessons/bsp-trees/agent/", wait_until="networkidle")
        assert page.locator("h2", has_text="Implementation spec").count() == 1, "Agent page has no spec"
        assert page.locator("h2", has_text="Engine notes").count() == 1, "Agent page has no engine notes"

        # 3. Demos gallery: card canvases that play when visible
        page.goto(f"{base}/demos/", wait_until="networkidle")
        assert page.locator('canvas[data-demo]').count() >= 180

        # 4. Unified Learn Hub (Area Select -> Trail -> Lesson Directory), /lessons/ redirect, Roadmap, Sources, Books
        page.goto(f"{base}/lessons/", wait_until="networkidle")
        page.wait_for_url("**/learn/?view=all")
        assert page.locator("[data-view-directory]").is_visible(), "/lessons/ should forward to unified Learn directory"
        assert page.locator("[data-dir-stage]").count() >= 7, "Directory missing area filters"
        page.locator('[data-dir-stage="2"]').click()
        assert page.locator(".dir-card").count() > 0

        page.goto(f"{base}/roadmap/", wait_until="networkidle")
        assert page.locator(".spine-grid li").count() == 7, "Roadmap missing 7-step curriculum spine"
        assert page.locator("[data-plan-track]").count() > 0, "Roadmap shows no tracks"
        assert page.locator("[data-plan-item]").count() > 0, "Roadmap shows no items"

        page.goto(f"{base}/learn/", wait_until="networkidle")
        # Progressive disclosure: lands on clean 6-Area Select first (not full lesson dump)
        assert page.locator("[data-view-areas]").is_visible(), "Learn hub should open on Area Select first"
        assert page.locator("[data-area-card]").count() == 6, "Expected 6 selectable areas"
        assert not page.locator("[data-view-trail]").is_visible(), "Trail should stay hidden until an area is chosen"
        assert "25 XP" in page.locator("[data-hud-xp]").inner_text(), "Learn HUD should reflect XP earned on check page"
        # Switch to Paths mode: verify ready-made paths and custom path builder
        page.locator('[data-hub-mode="paths"]').click()
        assert page.locator("[data-view-paths]").is_visible(), "Paths view should open from mode switch"
        assert page.locator("[data-ready-path]").count() >= 6, "Expected curated ready-made paths"
        page.locator('[data-customize-path="foundations"]').click()
        assert page.locator("[data-builder-list] .builder-step").count() >= 10, "Customizing a ready path should populate builder steps"
        for width in (1366, 1024, 768, 390):
            page.set_viewport_size({"width": width, "height": 860})
            assert page.evaluate("document.documentElement.scrollWidth") <= width + 1, f"Learn Paths overflow at {width}px"
        page.set_viewport_size({"width": 1366, "height": 900})

        # Select Area 2 -> opens focused trail & sticky briefing
        page.locator('[data-hub-mode="areas"]').click()
        page.locator('[data-area-card="1"]').click()
        assert page.locator("[data-view-trail]").is_visible(), "Selecting an area should reveal its quest trail"
        page.wait_for_selector("[data-quest-list] [data-pick-lesson]")
        for width in (1366, 1024, 768, 390):
            page.set_viewport_size({"width": width, "height": 860})
            assert page.evaluate("document.documentElement.scrollWidth") <= width + 1, f"Learn overflow at {width}px"
        page.set_viewport_size({"width": 1366, "height": 900})

        page.goto(f"{base}/sources/", wait_until="networkidle")
        page.wait_for_selector(".results article")
        initial_sources = page.locator(".results article").count()
        assert initial_sources == 24, f"Expected 24 SSR sources, got {initial_sources}"
        page.locator(".more-sources").click()
        page.wait_for_function("document.querySelectorAll('.results article').length > 24")
        page.locator("[data-res-search]").fill("coyote")
        page.wait_for_function("document.querySelectorAll('.results article').length < 24 && document.querySelectorAll('.results article').length > 0")

        page.goto(f"{base}/books/", wait_until="networkidle")
        page.wait_for_selector(".results article")
        assert page.locator(".results article").count() == 24, "Expected 24 SSR books"
        page.locator(".more-sources").click()
        page.wait_for_function("document.querySelectorAll('.results article').length > 24")

        page.goto(f"{base}/people/", wait_until="networkidle")
        assert page.locator("[data-person-card]").count() >= 30, "Expected curated practitioners on /people/"
        page.locator('[data-discipline="design"].pill').click()
        assert page.locator("[data-person-card]:visible").count() >= 10, "Expected game design practitioners"
        page.goto(f"{base}/people/maddy-thorson/", wait_until="networkidle")
        assert page.locator(".lesson-card").count() >= 1, "Practitioner profile missing linked lessons"
        assert page.locator(".work-card").count() >= 1, "Practitioner profile missing cited works"

        page.goto(f"{base}/symptoms/", wait_until="networkidle")
        assert page.locator("[data-family-item]").count() >= 18, "Missing problem families on /symptoms/"
        initial_symptoms = page.locator("[data-symptom-item]").count()
        assert initial_symptoms == 36, f"Expected 36 SSR symptoms, got {initial_symptoms}"
        page.locator("[data-every-more]").click()
        page.wait_for_function("document.querySelectorAll('[data-symptom-item]').length > 36")
        page.locator("[data-sym-input]").fill("jitter")
        page.wait_for_selector("[data-sym-results] li")
        assert page.locator("[data-sym-results] li").count() > 0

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
