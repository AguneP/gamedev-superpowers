---
name: game-retro
description: "Retro hardware tricks: indexed palettes, dithering, tile reuse, VRAM and upload budgets, and pre-rendered views that make rotating or 3D-looking art on hardware without 3D. Use when making retro games, demakes or homebrew under real or chosen limits (NES, Game Boy, custom). Use it for small changes too: the lessons list the budgets to count. Not for the history of old hardware (use game-history)."
---

# Retro hardware tricks

Palettes, dithering, tiles and pre-rendered views: tricks born from tight hardware limits that still make small games look rich.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [visual](../game-verify/visual.md); per engine: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson. Not for the history of old hardware (use game-history).

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Pixel aspect ratio](lessons/pixel-aspect-ratio.md) (pixel aspect ratio, PAR, 8:7, display aspect ratio, non-square pixels) | circles look squashed in emulator; retro art looks too wide; uneven pixel columns after stretching |
| [CRT blending and composite video](lessons/crt-blending.md) (CRT, composite video, dither transparency, CRT shader, scanlines, NTSC filter) | dithered waterfall looks striped; retro art looks harsher than on original hardware; CRT filter blurs everything |
| [Indexed color and palette tricks](lessons/palette-tricks.md) (palette swap, palette cycling, color cycling, indexed palette, CLUT, recolor sprites) | need enemy or team variants without drawing new sprites; recoloring sprites duplicates the whole sprite sheet; want animated water, sky or fire without frame animation |
| [Dithering: ordered, error diffusion and blue noise](lessons/ordered-dithering.md) (Bayer matrix, Bayer dithering, Floyd-Steinberg, error diffusion, blue noise, dither pattern) | gradients show visible bands in fog, sky or dark scenes; want a 1-bit or limited-palette look in a 3D game; dither pattern swims or shimmers when the camera moves |
| [Tiles, deduplication and tile budgets](lessons/tile-reuse.md) (tile deduplication, tile dedup, tile budget, NES tile limit, tileset compression, tile hashing) | tileset or atlas has hundreds of near-identical tiles; level art does not fit the tile or memory budget; texture memory is dominated by repeated or flat areas |
| [Pre-rendered views and impostors](lessons/prerendered-views.md) (impostors, octahedral impostors, imposters, prerendered backgrounds, pre-rendered backgrounds, fixed camera) | a large sprite needs to look 3D as it rotates on tile hardware; distant trees or buildings cost too many triangles; objects pop when switching from mesh to billboard |
