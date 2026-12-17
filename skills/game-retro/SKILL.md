---
name: game-retro
description: "MUST read before making retro games, demakes, homebrew 3D effects or rotating sprites under hardware limits (NES, Game Boy, custom). Covers indexed palettes, dithering, tile reuse, VRAM and upload budgets, and pre-rendered views on hardware without 3D. Use even for simple requests."
---

# Retro hardware tricks

Palettes, dithering, tiles and pre-rendered views: tricks born from tight hardware limits that still make small games look rich.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Indexed color and palette tricks](lessons/palette-tricks.md) (palette swap, palette cycling, color cycling, indexed palette, CLUT, recolor sprites) | need enemy or team variants without drawing new sprites; recoloring sprites duplicates the whole sprite sheet; want animated water, sky or fire without frame animation |
| [Dithering: ordered, error diffusion and blue noise](lessons/ordered-dithering.md) (Bayer matrix, Bayer dithering, Floyd-Steinberg, error diffusion, blue noise, dither pattern) | gradients show visible bands in fog, sky or dark scenes; want a 1-bit or limited-palette look in a 3D game; dither pattern swims or shimmers when the camera moves |
| [Tiles, deduplication and tile budgets](lessons/tile-reuse.md) (tile deduplication, tile dedup, tile budget, NES tile limit, tileset compression, tile hashing) | tileset or atlas has hundreds of near-identical tiles; level art does not fit the tile or memory budget; texture memory is dominated by repeated or flat areas |
| [Pre-rendered views and impostors](lessons/prerendered-views.md) (impostors, octahedral impostors, imposters, prerendered backgrounds, pre-rendered backgrounds, fixed camera) | a large sprite needs to look 3D as it rotates on tile hardware; distant trees or buildings cost too many triangles; objects pop when switching from mesh to billboard |
