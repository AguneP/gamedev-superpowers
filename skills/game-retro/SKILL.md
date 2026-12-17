---
name: game-retro
description: "Use when making a retro-style or demake game, or when a game must fit tight limits: indexed palettes, palette swaps and cycling, dithering, 8x8 tiles and tile budgets, pre-rendered views and impostors. Also when gradients band or 3D must run on weak hardware."
---

# Retro hardware tricks

Palettes, dithering, tiles and pre-rendered views: tricks born from tight hardware limits that still make small games look rich.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Indexed color and palette tricks](lessons/palette-tricks.md) (palette swap, palette cycling, color cycling, indexed palette, CLUT, recolor sprites) | need enemy or team variants without drawing new sprites; recoloring sprites duplicates the whole sprite sheet; want animated water, sky or fire without frame animation |
| [Dithering: ordered, error diffusion and blue noise](lessons/ordered-dithering.md) (Bayer matrix, Bayer dithering, Floyd-Steinberg, error diffusion, blue noise, dither pattern) | gradients show visible bands in fog, sky or dark scenes; want a 1-bit or limited-palette look in a 3D game; dither pattern swims or shimmers when the camera moves |
| [Tiles, deduplication and tile budgets](lessons/tile-reuse.md) (tile deduplication, tile dedup, tile budget, NES tile limit, tileset compression, tile hashing) | tileset or atlas has hundreds of near-identical tiles; level art does not fit the tile or memory budget; texture memory is dominated by repeated or flat areas |
| [Pre-rendered views and impostors](lessons/prerendered-views.md) (impostors, octahedral impostors, imposters, prerendered backgrounds, pre-rendered backgrounds, fixed camera) | distant trees or buildings cost too many triangles; objects pop when switching from mesh to billboard; want film-quality 3D on hardware that cannot render it live |
