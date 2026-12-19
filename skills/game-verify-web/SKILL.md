---
name: game-verify-web
description: "Verify browser games (Canvas, WebGL, WebGPU, Three.js, Phaser, PixiJS) with Playwright: window.__game state hooks, fixed-step harnesses, SwiftShader headless WebGL, canvas screenshots, pixelmatch diffs, renderer.info counters, and generating a project-local verify skill. Use after changing web game feel, rendering or performance, or when setting up repeatable browser game verification. Not for Godot, Unity or Unreal, or plain code edits."
---

# Verify browser games

Drive a Canvas, WebGL, WebGPU, Three.js, Phaser, or PixiJS game with Playwright, expose deterministic state and step hooks, log CSV trajectories or frame times, capture canvas screenshots, and diff images with `pixelmatch` or Playwright snapshots. Full scripts, flags, traps and sources live in [recipes.md](recipes.md).

## Workflow

1. **Reproduce first.** Run a minimal Playwright probe against the current build and confirm it shows the bug (and captures zero unexpected `console.error` / `pageerror` events). A check that already passes before the fix proves nothing.
2. **Fix time, seed and input.** Expose a dev-only `window.__game` state and `step(dt)` hook (or inject a seeded RNG with `page.addInitScript`) instead of relying on `waitForTimeout` polling. See [determinism](../game-verify/determinism.md).
3. **Change one thing and re-run.** Push past the promised limit (outside a timing window, across simulated step sizes, or at target entity count such as `?zombies=5000`) to check both pass and fail edges.
4. **Question the premise if stuck.** If two fixes that share an assumption fail the same check, stop tweaking: write down the shared premise and test it directly before trying a third.
5. **Report the proof.** Give the exact command, numbers or diff pixel counts, console error count, and whether the result passed, failed or was inconclusive. Flag software WebGL (SwiftShader) clearly so software frame times are never reported as real GPU timings.

## Quick commands

| Goal | Starting point | Details |
| --- | --- | --- |
| State & fixed-step hook | Dev-only `window.__game = { state, step }` read via `page.evaluate()` | [recipes.md](recipes.md) |
| Jump arc, input, camera, hit stop | `keyboard.down/up` + per-step CSV log | [feel](../game-verify/feel.md), [recipes.md](recipes.md) |
| Canvas screenshots & pixel diffs | `page.locator('canvas').screenshot()` + `pixelmatch` or `toHaveScreenshot()` | [visual](../game-verify/visual.md), [recipes.md](recipes.md) |
| Headless WebGL without a GPU | Chromium flags `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader` | [recipes.md](recipes.md) |
| Frame time & Three.js/Phaser counters | `requestAnimationFrame` deltas + `renderer.info.render` / `.memory` | [performance](../game-verify/performance.md), [recipes.md](recipes.md) |
| Multiplayer delay / loss | Launch two browser contexts against the local server + proxy/netem delay | [network](../game-verify/network.md) |

Always log `console.error` and `pageerror` in every probe: a broken shader or uncaught exception can make a canvas go blank while frame time looks fast.

## Set up a project-local `verify-<game>` skill

When a web game has no scripted verification loop yet, generate a project-local skill following [project-skill.md](../game-verify/project-skill.md). Interview these files in the repo first instead of asking the user:

- `package.json` and `index.html`: read the dev/serve command (Vite, static server, etc.), port, framework (`three`, `phaser`, `pixi.js`, raw Canvas/WebGL/WebGPU), URL query params (seed, level, entity count), and whether Playwright or Puppeteer is already installed.
- Game entry & input modules: read real key bindings (`KeyW`, `Space`, pointer events), how the animation loop advances (`requestAnimationFrame`, `THREE.Clock`, fixed accumulator), and whether a dev state/step hook already exists.
- **Doctor check:** verify the dev server responds HTTP 200 on the chosen port (use an isolated port so two runs do not collide), Chromium launches, WebGL2/WebGPU context creation succeeds (`!!canvas.getContext('webgl2')` or `'gpu' in navigator`), and initial load produces zero `console.error` / `pageerror`.
- **Cleanup & Proof:** close the browser context and stop only the dev-server PID started by the run, keep screenshots/CSVs/diffs in the named evidence directory outside temp dirs, prove the generated skill end to end once (including a failing check), and confirm evidence survives cleanup.
