---
name: game-classic-engines
description: "Classic software renderers: Wolfenstein 3D raycasting, the DOOM BSP renderer with solid-segment clipping and visplanes, Build engine sectors and portals, Quake surface cache, lightmaps and PVS, and PlayStation affine texture warping and ordering tables. Use when explaining or recreating how these engines drew a frame, or writing a raycaster, sector renderer or PS1-style look. Not for BSP trees, portals or PVS in a modern engine (use game-rendering or game-performance)."
---

# Engines that changed games

Walk a grid maze, open a sightline through several rooms and step through a software renderer one wall at a time.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson. Not for BSP trees, portals or PVS in a modern engine (use game-rendering or game-performance).

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Wolfenstein 3D and the grid maze](lessons/raycast-rendering.md) (Wolfenstein 3D, DDA algorithm, digital differential analyzer, ray casting engine, pseudo 3D, 2.5D) | Walls bend outward at the screen edges; Fisheye walls |
| [Build and the view through a door](lessons/build-portals.md) (Build engine, Duke Nukem 3D, Ken Silverman, wall bunches, nextsector) | Rendering rooms hidden around corners; A linked room disappears at a door edge |
| [Why PlayStation textures wobble](lessons/playstation-polygons.md) (PlayStation 1, PS1, PSX, GTE, affine texture mapping, vertex snapping) | A checkerboard bends at the triangle seam; Vertices crawl during a slow pan; Polygons pop through each other |
| [Inside the DOOM renderer](lessons/doom-renderer.md) (DOOM, sectors, subsectors, solidsegs, visplanes, colormaps) | A step seals the view behind it; Ceiling leaks through a doorway; Hidden walls still consume fill time |
| [Quake and the cost of lighting a wall](lessons/quake-surface-cache.md) (Quake, surface caching, software rasterizer, lightmap cache, Michael Abrash, PVS) | Static walls relight on every frame; A moving light leaves a stale patch |
