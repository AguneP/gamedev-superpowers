# Visual checks

**Contents:** Before and after, with a tolerance · Golden images · Debug views: see the thing the fix is about · Z-fighting and flicker: diff consecutive frames of a still camera · Colour banding on a gradient · Sources

You cannot look at a screenshot the way a person does, but you can compare two of them and count what changed. Keep the camera, the scene and the time fixed. Change one thing. Take a picture before and after.

How to get the pictures: [Godot](../game-verify-godot/SKILL.md), [Unity](../game-verify-unity/SKILL.md), [Unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md). The scripts below only need Python with `pillow` and `numpy`.

## Before and after, with a tolerance

```python
# diff.py  usage: python diff.py before.png after.png [tolerance]
import sys
import numpy as np
from PIL import Image

a = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(int)
b = np.asarray(Image.open(sys.argv[2]).convert("RGB")).astype(int)
assert a.shape == b.shape, f"size differs: {a.shape} vs {b.shape}"
tol = int(sys.argv[3]) if len(sys.argv) > 3 else 8         # per-channel, 0-255

changed = (np.abs(a - b).max(axis=2) > tol)
print(f"{changed.sum()} of {changed.size} pixels changed ({100 * changed.mean():.3f}%)")
if changed.any():
    ys, xs = np.where(changed)
    print(f"changed area: x {xs.min()}-{xs.max()}, y {ys.min()}-{ys.max()}")
out = a.copy().astype(np.uint8)
out[changed] = (255, 0, 255)                                 # magenta where it differs
Image.fromarray(out).save("diff.png")
```

Read the numbers, then open `diff.png` if you can. Three things to learn from it:

- **How much.** 0 pixels means the change had no visible effect. That can be good (a refactor) or bad (your fix did nothing).
- **Where.** A box around the object you edited is expected. Changes far from it are side effects.
- **How big per pixel.** Raise the tolerance until noise disappears (anti-aliasing, dithering, GPU differences). Start near 8 out of 255.

In JavaScript, `pixelmatch` does the same job and counts pixels over a colour threshold. See [game-verify-web](../game-verify-web/recipes.md).

## Golden images

A golden image is a screenshot you accepted once and keep in the repo. Later runs compare against it.

- Make it on the same kind of machine that will run the check. Different GPUs and drivers shift pixels.
- Fix everything that moves: camera, random seed ([determinism.md](determinism.md)), time of day, animation frame, window size, resolution scale.
- Hide what you do not care about: the FPS counter, the mouse cursor, debug text.
- Update the golden file on purpose, in the same commit as the change that moved it.
- Playwright Test has `toHaveScreenshot()` with `--update-snapshots`. Unreal has a Screenshot Comparison Tool, with output in `Saved/Automation/Comparisons`.

## Debug views: see the thing the fix is about

A normal screenshot hides the cause. Switch to a view that shows it, take a picture, and compare.

| Engine | How to switch |
| --- | --- |
| Godot | `get_viewport().debug_draw = Viewport.DEBUG_DRAW_OVERDRAW` (also `DEBUG_DRAW_WIREFRAME`, `DEBUG_DRAW_NORMAL_BUFFER`). Use the constant names, not numbers, because the numbers changed between Godot 3 and 4. Set it back to `DEBUG_DRAW_DISABLED` after. |
| Unreal | Console: `viewmode wireframe`, `viewmode unlit`, `viewmode lightingonly`, `viewmode shadercomplexity`, `viewmode lightcomplexity`. In packaged builds these may be blocked. |
| Unity (URP) | Rendering Debugger: Window > Analysis > Rendering Debugger in the Editor, Ctrl+Backspace in a development build. It has overdraw and wireframe modes. In built players it needs "Strip Debug Variants" turned off in URP Global Settings. |

What each one tells you:

- **Overdraw** (additive blending): brighter means more layers drawn on the same pixel. Compare mean brightness before and after. A particle or UI fix should lower it.
- **Wireframe**: shows triangle density and stray geometry, such as a mesh hidden inside a wall.
- **Normals**: flat colour blocks where you expected a smooth gradient point to bad normals or smoothing groups.
- **Unlit / base colour only**: separates a texture problem from a lighting problem.
- **Shader or light complexity**: a heat map. Count the red and white pixels before and after.

```python
# overdraw brightness as a single number
import numpy as np
from PIL import Image
img = np.asarray(Image.open("overdraw.png").convert("L")).astype(float)
print("mean overdraw brightness:", img.mean(), " bright (>200) share:", (img > 200).mean())
```

## Z-fighting and flicker: diff consecutive frames of a still camera

Put the camera where it shows the problem. Freeze everything that moves. Capture 30 frames and compare each one with the one before.

```python
# flicker.py  usage: python flicker.py frames/   (frame_000.png, frame_001.png, ...)
import sys, glob
import numpy as np
from PIL import Image

files = sorted(glob.glob(sys.argv[1] + "/*.png"))
prev, flicker = None, None
for f in files:
    cur = np.asarray(Image.open(f).convert("RGB")).astype(int)
    if prev is not None:
        d = (np.abs(cur - prev).max(axis=2) > 8)
        flicker = d if flicker is None else (flicker | d)
        print(f"{f}: {d.sum()} pixels changed")
    prev = cur
print("pixels that ever changed:", int(flicker.sum()) if flicker is not None else 0)
```

A still scene should give 0. Anything above 0 is flicker, noise or something that is still moving. If it is not 0, find out which: look at where the changed pixels sit. A clean patch on the overlapping surfaces points to z-fighting. The edges of objects point to anti-aliasing jitter (temporal AA moves the sample each frame). Turn TAA off for the test, or the check will always fail. Save the "ever changed" mask as an image the same way `diff.py` does.

## Colour banding on a gradient

Draw a full-screen black-to-white ramp in the engine (a quad with a UV-based colour, or a UI gradient). Take a screenshot. Count steps along one row:

```python
import numpy as np
from PIL import Image
row = np.asarray(Image.open("ramp.png").convert("L")).astype(int)[200]   # one scan line
steps = np.count_nonzero(np.diff(row))                                    # number of value changes
longest = max(len(r) for r in np.split(row, np.where(np.diff(row))[0] + 1))
print(f"{steps} steps across {len(row)} px, longest flat run {longest} px")
```

A smooth 8-bit ramp across 1920 px has at most 256 steps, with flat runs of about 7 px. A longest run of 30 px or more shows visible bands. Dithering or noise added before output breaks flat runs into fine grain, so after a debanding fix the longest run should drop. Check the dark end of the ramp: it bands first.

## Sources

- https://docs.godotengine.org/en/stable/classes/class_viewport.html
- https://dev.epicgames.com/documentation/en-us/unreal-engine/viewport-modes-in-unreal-engine
- https://dev.epicgames.com/documentation/en-us/unreal-engine/screenshot-comparison-tool-in-unreal-engine
- https://docs.unity3d.com/Packages/com.unity.render-pipelines.universal@17.0/manual/features/rendering-debugger.html
- https://playwright.dev/docs/test-snapshots
- https://github.com/mapbox/pixelmatch
