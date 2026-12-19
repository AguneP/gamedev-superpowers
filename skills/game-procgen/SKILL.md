---
name: game-procgen
description: "Procedural generation: wave function collapse, L-systems, dungeon generation, scattering and splines for levels, caves, terrain, plants, roads and rivers. Use when writing a generator, or when generated content is disconnected, clumped or samey. Use it for small changes too: the lessons list starting values and traps. Seeded noise is in gameplay-systems."
---

# Procedural generation

Worlds made by rules you can see: seeds and designed randomness, noise and fBm, Poisson scatter, Voronoi cells, room templates, wave function collapse and erosion, each kept playable.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [determinism](../game-verify/determinism.md); per engine: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson. Seeded noise is in gameplay-systems.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Designed randomness](lessons/designed-randomness.md) (seed, shuffle bag, chunk-based generation, hand-authored chunks, procedural level generation, roguelike level design) | every level feels random but unfair; some generated levels are impossible to finish; players see the same room again and again |
| [L-systems](lessons/l-systems.md) (Lindenmayer systems, L-system trees, turtle graphics, procedural trees, procedural plants, branching structures) | trees all look the same or are copy pasted; branches look hand drawn and not grown; i need many different plants or trees without modeling each |
| [Gradient noise and fBm](lessons/gradient-noise-fbm.md) (Perlin noise, simplex noise, fBm, fractal Brownian motion, octaves, lacunarity) | terrain looks like static; noise terrain looks blobby and all the same size; my noise has visible grid lines or creases |
| [Poisson disk sampling](lessons/poisson-disk-sampling.md) (Poisson disk sampling, Bridson's algorithm, blue noise, Poisson disc, dart throwing, minimum distance scatter) | trees spawn inside each other; random scatter looks clumpy with bare patches; pickups overlap or appear in a pile |
| [Voronoi diagrams and Worley noise](lessons/voronoi-and-worley.md) (Voronoi diagram, Worley noise, cellular noise, F1, F2, Voronoi regions) | my cracks and cells look blurry; voronoi regions are cut along straight lines; the voronoi shader is too slow with many points |
| [Procedural scattering and biomes](lessons/procedural-scattering.md) (PCG framework, Poisson disk sampling, blue noise scatter, procedural foliage, biome generation, ecotope) | my forest looks random and clumpy; trees overlap each other or sit on roads; the world changes when i come back from another direction |
| [Splines: Bezier, Catmull-Rom and arc length](lessons/splines.md) (Bezier curve, cubic Bezier, Hermite spline, Catmull-Rom, centripetal Catmull-Rom, B-spline) | the car speeds up and slows down along my path; my camera path has kinks or loops at some points; the road mesh twists or flips along the curve |
| [Dungeon and level generation](lessons/dungeon-generation.md) (procedural dungeon, roguelike level generation, cellular automata caves, drunkard's walk, BSP dungeon, room and corridor) | generated levels have unreachable rooms or an exit that is walled off; caves split into disconnected islands; generated levels feel random and have no pacing |
| [Room templates (Spelunky-style)](lessons/room-templates.md) (Spelunky level generation, room templates, critical path, chunk-based level generation, room grid, Derek Yu) | random platformer levels are sometimes impossible; the exit is sealed off in my cave generator; random rooms feel samey and undesigned |
| [Wave function collapse](lessons/wave-function-collapse.md) (WFC, tiled model, overlapping model, constraint solving tiles, Maxim Gumin, model synthesis) | generated levels look random and not designed; tile edges do not line up or seams show between pieces; the generator sometimes fails or never finishes |
| [Hydraulic erosion](lessons/hydraulic-erosion.md) (hydraulic erosion, thermal erosion, droplet erosion, terrain erosion, sediment, talus angle) | noise terrain looks fake and lumpy; my terrain has no valleys or rivers; erosion leaves spikes and pits |
