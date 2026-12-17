"""Offline integration checks. Requires Playwright and Edge or Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
import json
ROOT = Path(__file__).resolve().parent.parent

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="msedge" if sys.platform == "win32" else None,
                                 args=["--enable-unsafe-swiftshader", "--allow-file-access-from-files"])
    errors = []
    page = browser.new_page(viewport={"width": 1366, "height": 900})
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    site = (root / "web/public/handbook/index.html").as_uri()
    page.goto(site)
    page.set_default_timeout(6000)
    page.wait_for_selector(".tile canvas.on")
    assert page.title().startswith("GameDev Superpowers")
    assert page.locator(".brand").inner_text().strip() == "GameDev Superpowers"
    assert page.evaluate("document.documentElement.dataset.theme") == "dark"
    assert page.evaluate("getComputedStyle(document.documentElement).backgroundColor") == "rgb(15, 19, 18)"
    page.locator("#theme").click()
    assert page.evaluate("document.documentElement.dataset.theme") == "light"
    page.locator("#theme").click()
    assert page.evaluate("DATA.concepts.every(c => Demo.defs[c.slug])")
    # The homepage previews must advance without a click.
    page.wait_for_function("""() => {
        const cv=document.querySelector('[data-poster="coyote-time"]');
        if(!cv.classList.contains('on')) return false;
        const frame=cv.toDataURL();
        window.firstFrame ||= frame;
        return frame!==window.firstFrame;
    }""")
    page.locator('[data-previews]').click()
    assert page.locator('[data-previews]').inner_text() == "Play previews"
    page.locator('[data-previews]').click()
    for width in [1366, 1024, 820, 390, 320]:
        page.set_viewport_size({"width": width, "height": 860})
        assert page.evaluate("document.documentElement.scrollWidth") <= width, width
        if "--capture" in sys.argv and width in (1366,390):
            page.screenshot(path=str(root / f"check-{width}.png"))
    assert page.evaluate("Handbook.createSearch(DATA.concepts)('server transfer')[0].slug") == "server-transfer"
    assert page.evaluate("Handbook.createSearch(DATA.concepts)('rpc')[0].slug") == "rpc-replication"
    page.locator('.featured .more').click()
    page.locator('.gallery select').select_option("net")
    assert page.locator('.gallery .tile').count() == 8
    page.locator("#menu").click()
    page.locator('#toc [data-tch="net"]').click()
    page.locator('#toc a[href="#/c/interest-management"]').click()
    page.wait_for_selector("#c-interest-management .engine")
    assert not page.locator(".quiz, [data-jump-quiz], [data-answer], .clock").count()
    page.wait_for_selector(".demo canvas")
    assert page.evaluate("document.documentElement.scrollWidth") <= 320
    print("WebGL", page.evaluate("Demo.GL.ok()"))
    page.get_by_role("button", name="Pause", exact=True).click()
    assert page.locator('[data-a="pause"]').get_attribute("aria-label") == "Play"
    page.evaluate("window.beforeStep = document.querySelector('.demo canvas').toDataURL()")
    page.locator(".demo-more summary").click()
    page.locator('[data-a="step"]').click()
    page.wait_for_function("document.querySelector('.demo canvas').toDataURL() !== window.beforeStep")
    page.locator('[data-k="radius"]').fill("6")
    page.locator('[data-a="defaults"]').click()
    assert page.locator('[data-k="radius"]').input_value() == "4"
    page.locator('[data-view="sources"]').click()
    page.locator('.filters input').fill('Truman')
    assert page.locator('.results article').count() == 2
    page.locator('.filters input').fill('')
    page.locator('.filters select').first.select_option('paper')
    page.locator('.filters select').last.select_option('net')
    assert page.locator('.results article').count() >= 2
    page.set_viewport_size({"width": 1440, "height": 900})
    assert not page.locator("header [data-e],header #engine").count()
    page.goto(site + "#/c/network-interpolation")
    page.wait_for_selector("#c-network-interpolation .engine")
    assert not page.locator(".disclosures details[open]").count()
    page.locator(".disclosures summary", has_text="Sources").click()
    assert page.locator(".refs a").count() == page.evaluate("DATA.concepts.find(c=>c.slug==='network-interpolation').refs.length")
    assert not page.locator(".quiz, [data-jump-quiz]").count()
    assert page.locator(".demo canvas").count() == 1
    page.locator('[data-k]').first.evaluate("(input) => input.dataset.probe = 'still-mounted'")
    for key in ("unreal", "godot", "unity"):
        page.locator(f'[data-eng="{key}"]').click()
        assert page.locator(".engine .etext").inner_text() == page.evaluate(
            "key=>DATA.concepts.find(c=>c.slug==='network-interpolation').engines[key]",key)
        assert page.locator(".doclinks a").count() == 4
        assert page.locator('[data-probe]').count() == 1
    # Art chapters link to art documentation. The sidebar and roadmap share one order.
    page.goto(site + "#/c/parallax-layers")
    page.wait_for_selector("#c-parallax-layers .engine")
    assert "RPC" not in page.locator(".doclinks").inner_text()
    assert page.locator(".doclinks a").count() == 4
    order = page.locator("#toc [data-tch]").evaluate_all("els => els.map(e => e.dataset.tch)")
    page.goto(site + "#/learn")
    page.wait_for_selector(".path-grid")
    assert order == page.locator(".path-grid nav a").evaluate_all("els => els.map(e => e.getAttribute('href').split('/').pop())")
    assert len(order) == sum(len(stage["chapters"]) for stage in json.loads((ROOT / "data/chapters.json").read_text(encoding="utf-8"))) and order[0] == "history" and "creativity" in order
    page.goto(site + "#/chapter/creativity")
    page.wait_for_selector("[data-spark]")
    page.locator("[data-spark-lock='0']").click()
    assert page.locator("[data-spark-lock='0']").get_attribute("aria-pressed") == "true"
    kept = page.locator("[data-spark-lock='0']").inner_text()
    page.locator("[data-spark-roll]").click()
    assert page.locator("[data-spark-lock='0']").inner_text() == kept
    page.goto(site + "#/c/creative-constraints")
    page.locator("[data-save-lesson='creative-constraints']").click()
    assert page.locator("[data-save-lesson='creative-constraints']").get_attribute("aria-pressed") == "true"
    page.goto(site + "#/")
    assert page.locator(".group a[href='#/c/creative-constraints']").count() == 1
    page.goto(site + "#/c/creative-constraints")
    page.locator("[data-save-lesson='creative-constraints']").click()
    page.goto(site + "#/learn/net")
    assert page.locator(".trail .step").count() == 8
    page.locator(".options summary").click()
    page.locator('[data-mode="timed"]').click()
    page.locator(".duration input").fill("2")
    page.keyboard.press("Escape")
    page.locator(".trail .step").first.click()
    page.locator('[data-pause-clock]').click()
    page.wait_for_timeout(2100)
    assert page.locator(".reading").count() and not page.locator(".quiz").count()
    page.locator('[data-pause-clock]').click()
    page.wait_for_selector(".quiz")
    assert not page.locator(".reading").count()
    assert "Reading time is up" in page.locator(".phase").text_content()
    page.locator('[data-answer="1"]').click()
    assert page.locator(".quiz button:disabled").count() == 3
    assert page.locator(".quiz .right").get_attribute("data-answer") == "0"
    assert page.locator(".quiz .miss").get_attribute("data-answer") == "1"
    assert page.evaluate("document.querySelector('.feedback').innerText.includes(DATA.questions['network-interpolation'].why)")
    page.locator('[data-answer="0"]').evaluate("b => b.click()")
    assert page.locator(".session-top [data-xp]").inner_text() == "0 XP"
    page.locator(".feedback a[href='#/learn/review']").click()
    page.wait_for_selector(".trail .step")
    assert page.locator(".trail .step").count() == 1
    page.locator(".trail .step").click()
    page.locator('[data-ready]').first.click()
    page.locator('[data-answer="0"]').click()
    assert "10 XP" in page.locator(".feedback").inner_text()
    page.goto(site + "#/learn/review")
    assert page.locator(".trail .step").count() == 0
    page.locator(".options summary").click()
    page.locator('[data-mode="free"]').click()
    page.keyboard.press("Escape")
    page.goto(site + "#/learn/net")
    page.locator(".trail .step").first.click()
    page.locator('[data-ready]').first.click()
    page.locator('[data-answer="0"]').click()
    assert page.locator(".session-top [data-xp]").inner_text() == "10 XP"
    page.locator(".feedback a.go").click()
    assert page.locator("h1").inner_text().lower().startswith("client")
    assert not page.locator(".clock").count()
    page.goto(site + "#/learn/time")
    page.locator(".options summary").click()
    page.locator("[data-shuffle]").click()
    seen = set()
    for i in range(4):
        page.wait_for_selector(".reading")
        slug = page.locator(".reading .demo").get_attribute("data-slug")
        assert slug not in seen
        seen.add(slug)
        if i == 1:
            page.goto(site + "#/learn")
            page.locator(".shuffle-resume").click()
            assert page.locator(".reading .demo").get_attribute("data-slug") == slug
        page.locator("[data-ready]").first.click()
        page.locator("[data-answer='0']").click()
        if i == 3:
            assert "4/4 correct" in page.locator(".feedback .go").inner_text()
        page.locator(".feedback .go").click()
    page.locator(".options summary").click()
    page.locator("[data-mode=timed]").click()
    page.locator("[data-pool]").select_option("all")
    page.locator("[data-shuffle]").click()
    page.wait_for_selector(".clock")
    assert "1 of " + str(page.evaluate("DATA.concepts.length")) in page.locator(".session-top").inner_text()
    page.goto(site + "#/")
    page.locator("#q").fill("jitter")
    page.wait_for_selector("#sugg [role=option]")
    page.locator("#q").press("Enter")
    assert page.locator(".rows a").count()
    for view in ("cases","library","sources","symptoms"):
        page.goto(site + "#/" + view)
        page.wait_for_selector(".results article")
        assert page.locator(".resources").evaluate("e=>getComputedStyle(e).display") == "block"
        page.locator("[data-save]").first.click()
        page.locator("[name=saved]").check()
        assert page.locator(".results article").count() >= 1
        page.locator("[data-clear]").click()
        page.set_viewport_size({"width":320,"height":800})
        assert page.evaluate("document.documentElement.scrollWidth") <= 320,view
        page.set_viewport_size({"width":1440,"height":900})
    page.locator('[data-term="jitter"]').click()
    assert 0 < page.locator(".results article").count() < 24
    page.locator('[data-note-engine]').select_option("godot")
    assert page.locator(".results summary").first.inner_text().startswith("Godot")
    page.goto(site + "#/cases/godot")
    assert "Cassette Beasts" in page.locator(".results").inner_text()
    page.goto(site + "#/library")
    page.locator("[name=recommended]").check()
    page.locator(".filters input").fill("Nature of Code")
    assert page.locator(".results article").count() == 1
    page.goto(site + "#/c/coyote-time")
    page.wait_for_selector(".demo canvas")
    page.wait_for_function("""() => {
        const frame=document.querySelector('.demo canvas').toDataURL();
        window.firstLesson ||= frame;
        return frame!==window.firstLesson;
    }""")
    for slug in ("rpc-replication","server-transfer","host-migration","save-games"):
        page.goto(site+"#/c/"+slug)
        page.wait_for_selector("#c-"+slug+" .demo-scrub")
        page.locator(".demo-scrub input").fill("4.35")
        page.wait_for_function("document.querySelector('.demo-scrub output').value.startsWith('4.35')")
        assert page.locator('[data-a="pause"]').get_attribute('aria-label') == "Play"
        page.locator('[data-a="reset"]').click()
        page.wait_for_function("document.querySelector('.demo-scrub input').value==='0'")
    page.goto(site+"#/c/path-tracing")
    page.wait_for_selector("#c-path-tracing .demo canvas")
    view=page.locator('[data-k="view"]')
    if view.count():
        page.locator('[data-a="pause"]').click()
        view.select_option("Analysis")
        assert "Analysis" == view.input_value()
        view.select_option("Scene")
        assert "Scene" == view.input_value()
        page.locator('[data-a="pause"]').click()
        page.wait_for_timeout(500)
        assert page.evaluate("""() => {
          const cv=document.querySelector('.demo canvas');
          const data=cv.getContext('2d').getImageData(0,cv.height*.35,cv.width,1).data;
          return new Set(data).size>40;
        }""")
    else:
        assert page.locator('[data-k="spp"]').count()
    fallback=browser.new_page()
    fallback.goto(site+"#/learn")
    fallback.evaluate("Demo.GL.ok = () => false")
    fallback.goto(site+"#/c/path-tracing")
    fallback.wait_for_selector('[data-k="spp"]')
    assert "Analysis only" in fallback.locator(".demo-hint").text_content()
    assert not fallback.locator('[data-k="bounces"]').count()
    fallback.close()
    page.evaluate("Demo.GL.ok = () => false")
    page.goto(site + "#/c/interest-management")
    page.wait_for_selector(".demo canvas")
    # Missed variants persist across reloads. Practice never duplicates XP.
    page.goto(site + "#/study/network-interpolation")
    page.locator("[data-ready]").first.click()
    page.locator('[data-answer="0"]').click()
    xp = page.locator(".session-top [data-xp]").inner_text()
    first = page.locator(".quiz h3").inner_text()
    page.locator("[data-another]").click()
    second = page.locator(".quiz h3").inner_text()
    assert first != second
    page.locator('[data-answer="2"]').click()
    page.reload()
    page.locator("[data-ready]").first.click()
    assert page.locator(".quiz h3").inner_text() == second
    page.locator('[data-answer="0"]').click()
    assert page.locator(".session-top [data-xp]").inner_text() == xp

    assert page.evaluate("""() => {
        function run(slug, overrides, fps) {
            const d = Demo.defs[slug];
            const p = {...Object.fromEntries(d.params.map(x=>[x.k,x.v])), ...overrides};
            const s = d.init(p);
            for(let i=0;i<fps;i++) d.update(s,1/fps,p);
            return s;
        }
        const fixed = run('fixed-timestep',{fps:144,jit:false},60);
        const slow = run('frame-budget',{update:12,physics:12,render:12,spike:0},60);
        const gaps = fps => run('network-interpolation',{delay:0,jitter:0,loss:0},fps).lanes[1].stalls.length;
        return fixed.b[0].pts.length === 144 && slow.shown > 1 &&
               slow.seen.some(x=>x.miss) && gaps(60)===1 && gaps(120)===1;
    }""")
    print("Errors",errors)
    assert not errors
    if "--all" in sys.argv:
        page.goto((root / "tools/demo-test.html").as_uri(), timeout=180000)
        log = page.locator("#log").inner_text()
        print(log.splitlines()[-1], [line for line in log.splitlines() if "FAIL" in line])
        assert "FAIL" not in log and not errors, errors
    browser.close()
