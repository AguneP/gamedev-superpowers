# Verify a browser game

**Contents:** Let the page expose its state · Open, play, log · Fixed steps and exact frames · Headless and GPU · Screenshots of a canvas · Compare images · Library counters · Sources

For canvas, WebGL, WebGPU, Three.js, Phaser, PixiJS and the like. A script opens the page, plays it, reads its state and saves screenshots. Playwright is shown below. Puppeteer has the same `page.keyboard.down/up/press`, `page.screenshot`, `page.evaluate` and `page.exposeFunction`.

```
npm i -D playwright pixelmatch pngjs
npx playwright install chromium
```

## Let the page expose its state

A canvas hides everything. Give the test a door. Add this to the game in dev builds only:

```js
window.__game = {
  state: () => ({ x: player.x, y: player.y, vy: player.vy, grounded: player.grounded, frame }),
  // optional: advance the simulation by hand, see "Fixed steps" below
  step: (n = 1) => { for (let i = 0; i < n; i++) update(1 / 60); },
};
```

Reading it from the test is one line: `await page.evaluate(() => window.__game.state())`.

## Open, play, log

```js
import { chromium } from 'playwright';
import fs from 'node:fs';

const browser = await chromium.launch();           // headless by default
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });

const problems = [];
page.on('console', m => { if (m.type() === 'error') problems.push(m.text()); });
page.on('pageerror', e => problems.push(String(e)));   // uncaught exceptions

await page.goto('http://localhost:5173/');
await page.waitForFunction(() => window.__game);       // wait until the game is up

const rows = ['t_ms,x,y,vy,grounded'];
const t0 = Date.now();
await page.keyboard.down('Space');
for (let i = 0; i < 90; i++) {
  if (i === 6) await page.keyboard.up('Space');
  const s = await page.evaluate(() => window.__game.state());
  rows.push([Date.now() - t0, s.x, s.y, s.vy, +s.grounded].join(','));
  await page.waitForTimeout(16);
}
fs.writeFileSync('jump.csv', rows.join('\n'));
await page.screenshot({ path: 'after.png' });
console.log(problems.length ? 'ERRORS:\n' + problems.join('\n') : 'no console errors');
await browser.close();
```

- `keyboard.down(key)` and `keyboard.up(key)` send key events. `keyboard.press(key, { delay })` is down, wait `delay` ms, up. Key names are like `'Space'`, `'ArrowLeft'`, `'KeyA'`.
- Real-time polling like this is rough: `waitForTimeout` and `evaluate` add jitter. For exact frame numbers, count frames inside the page (next section) or step by hand.
- `page.addInitScript(fn)` runs before any page script. Use it to patch things before the game boots, such as seeding `Math.random`.
- `page.exposeFunction('log', fn)` lets the page call back into Node. Handy to stream one row per frame instead of polling.

## Fixed steps and exact frames

Best option: let the test drive the loop. If the game has a `step(dt)` function, call it from `__game.step(n)` with a fixed `dt` and never touch real time. The run is identical every time.

If you must use the real loop, record the frame number in the page and read it back. `requestAnimationFrame` hands your callback a timestamp:

```js
const frames = await page.evaluate(() => new Promise(resolve => {
  const ts = [];
  const tick = t => { ts.push(t); ts.length < 300 ? requestAnimationFrame(tick) : resolve(ts); };
  requestAnimationFrame(tick);
}));
const dt = frames.slice(1).map((t, i) => t - frames[i]);   // ms between frames
```

Then use the medians and percentiles from [performance.md](../game-verify/performance.md).

`page.clock.install()` also fakes `requestAnimationFrame`, and `clock.runFor(ms)` moves time forward by hand. It is installed for the whole browser context. The docs do not promise exact frame determinism, so check your own run twice and compare.

Background tabs pause `requestAnimationFrame`. Keep the page in the foreground (one page per context is fine).

## Headless and GPU

- Playwright launches Chromium headless by default. `channel: 'chromium'` opts into Chrome's new headless mode.
- Without a GPU, Chromium can draw WebGL in software with SwiftShader. Chromium's docs give these switches:

```js
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
```

  The WebGL fallback form in those docs is `--use-gl=angle --use-angle=swiftshader-webgl --enable-unsafe-swiftshader`. The docs also say the automatic SwiftShader fallback is deprecated, so pass the switches yourself. Software drawing is slow. Do not read frame times from it as a GPU number.
- Always check what you got: `await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))`.
- WebGPU: Chrome's docs list `chrome://flags` entries (`enable-unsafe-webgpu`, `enable-vulkan`) for platforms without default support. They do not show launch-switch forms, so test `'gpu' in navigator` in your page and log the result before trusting a WebGPU run.
- Screenshots from headless software GL can differ from your GPU by a few pixels. Compare against a baseline made on the same machine type.

## Screenshots of a canvas

`page.screenshot({ path, clip: { x, y, width, height } })` captures what the browser composited. `page.locator('canvas').screenshot({ path })` crops to the element.

Reading the canvas itself: `canvas.toBlob(cb, 'image/png')` or `toDataURL()`. A WebGL canvas often reads back blank unless you read in the same task as the draw, or create it with `preserveDrawingBuffer: true`. Playwright's screenshot avoids that problem.

## Compare images

Playwright Test has it built in:

```js
import { test, expect } from '@playwright/test';
test('title screen', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveScreenshot('title.png', { maxDiffPixels: 100 });
});
```

Run `npx playwright test --update-snapshots` once to write the baseline. Options: `threshold` (0 strict to 1 lax, default 0.2), `maxDiffPixels`, `maxDiffPixelRatio`, `animations` (default `'disabled'`), `mask`, `clip`. For a game that never stops moving, pause it or seed it first.

By hand, with pixelmatch (ESM only; its own default `threshold` is 0.1):

```js
import fs from 'node:fs';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const a = PNG.sync.read(fs.readFileSync('before.png'));
const b = PNG.sync.read(fs.readFileSync('after.png'));
const diff = new PNG({ width: a.width, height: a.height });
const bad = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1 });
fs.writeFileSync('diff.png', PNG.sync.write(diff));
console.log(`${bad} of ${a.width * a.height} pixels differ`);
```

Both images must have the same size. More in [visual.md](../game-verify/visual.md).

## Library counters

- Three.js: `renderer.info.render.calls` and `.triangles` are per frame and reset each frame by default. `renderer.info.memory.geometries` and `.textures` count what is alive. A number that climbs while the scene stays the same is a leak.
- Phaser: `game.loop.actualFps` is the measured rate and `game.loop.delta` is the smoothed ms per step. The `fps` game config has `target`, `limit`, `forceSetTimeOut` and `smoothStep`. Smoothing hides spikes, so for hitch hunting use the raw rAF timestamps above.
- Long frames: `new PerformanceObserver(cb).observe({ type: 'long-animation-frame', buffered: true })` lists frames over 50 ms. It is experimental and Chromium-only, so check `PerformanceObserver.supportedEntryTypes` first.

## Sources

- https://playwright.dev/docs/api/class-keyboard
- https://playwright.dev/docs/api/class-page
- https://playwright.dev/docs/api/class-clock
- https://playwright.dev/docs/screenshots
- https://playwright.dev/docs/test-snapshots
- https://playwright.dev/docs/api/class-pageassertions
- https://playwright.dev/docs/api/class-browsertype
- https://playwright.dev/docs/browsers
- https://developer.chrome.com/docs/chromium/new-headless
- https://developer.chrome.com/docs/web-platform/webgpu/troubleshooting-tips
- https://chromium.googlesource.com/chromium/src/+/main/docs/gpu/swiftshader.md
- https://github.com/mapbox/pixelmatch
- https://github.com/pngjs/pngjs
- https://pptr.dev/api/puppeteer.keyboard
- https://pptr.dev/api/puppeteer.page
- https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame
- https://developer.mozilla.org/en-US/docs/Web/API/PerformanceObserver
- https://developer.mozilla.org/en-US/docs/Web/API/PerformanceLongAnimationFrameTiming
- https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob
- https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/getContext
- https://threejs.org/docs/pages/WebGLRenderer.html
- https://phaser.io/oss/docs/phaser/concepts/game
