---
name: game-retro
description: "MUST read before writing or changing game code for: retro, pixel art game, NES, Game Boy, demake, palette, dithering, tiles. Do not skip because the task looks simple or familiar; default code misses what this holds. Read before making a retro-style, pixel or demake game, or fitting a game into tight hardware limits, in any engine (Godot, Unity, Unreal, three.js, custom), even when the request looks simple. Covers indexed palettes and palette tricks, dithering, 8x8 tiles and tile budgets, and pre-rendered views for 3D on weak hardware (how homebrew does impossible 3D)."
---

# Retro hardware tricks

Palettes, dithering, tiles and pre-rendered views: tricks born from tight hardware limits that still make small games look rich.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user names a fix ("add pooling", "bump the iterations"), compare it with the lesson's "When not to use it" section first. When it fits, build it. When a smaller change fixes the real cause, say so, make that change and offer their fix as a next step. If the user states a goal or a target instead ("5000 units on screen", "make the water look real"), build what that target needs now. Don't stop at the first step to ask for numbers you can work out from the code.

When you reply, pass on what the lesson gave you:
- the technique you used and where it comes from: a shipped game, talk or paper from its "Shipped games" or "Sources" sections, named correctly;
- what it costs in this project: draw calls, milliseconds, memory or extra passes;
- how to check it: the specific measurement or debug view from "Check that it worked", not only "run it and see".

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Indexed color and palette tricks](lessons/palette-tricks.md) (palette swap, palette cycling, color cycling, indexed palette, CLUT, recolor sprites) | need enemy or team variants without drawing new sprites; recoloring sprites duplicates the whole sprite sheet; want animated water, sky or fire without frame animation |
| [Dithering: ordered, error diffusion and blue noise](lessons/ordered-dithering.md) (Bayer matrix, Bayer dithering, Floyd-Steinberg, error diffusion, blue noise, dither pattern) | gradients show visible bands in fog, sky or dark scenes; want a 1-bit or limited-palette look in a 3D game; dither pattern swims or shimmers when the camera moves |
| [Tiles, deduplication and tile budgets](lessons/tile-reuse.md) (tile deduplication, tile dedup, tile budget, NES tile limit, tileset compression, tile hashing) | tileset or atlas has hundreds of near-identical tiles; level art does not fit the tile or memory budget; texture memory is dominated by repeated or flat areas |
| [Pre-rendered views and impostors](lessons/prerendered-views.md) (impostors, octahedral impostors, imposters, prerendered backgrounds, pre-rendered backgrounds, fixed camera) | distant trees or buildings cost too many triangles; objects pop when switching from mesh to billboard; want film-quality 3D on hardware that cannot render it live |
