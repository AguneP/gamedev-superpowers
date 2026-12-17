---
name: game-procgen
description: "Use when generating levels, dungeons, caves, worlds, plants or tile layouts: wave function collapse, L-systems, BSP rooms, cellular automata, graph grammars. Also when generated levels are unplayable, disconnected or repetitive."
---

# Procedural generation

Levels, dungeons, plants and tile worlds made by rules: wave function collapse, L-systems and dungeon generators that stay playable.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Wave function collapse](lessons/wave-function-collapse.md) (WFC, tiled model, overlapping model, constraint solving tiles, Maxim Gumin, model synthesis) | generated levels look random and not designed; tile edges do not line up or seams show between pieces; the generator sometimes fails or never finishes |
| [L-systems](lessons/l-systems.md) (Lindenmayer systems, L-system trees, turtle graphics, procedural trees, procedural plants, branching structures) | trees all look the same or are copy pasted; branches look hand drawn and not grown; i need many different plants or trees without modeling each |
| [Dungeon and level generation](lessons/dungeon-generation.md) (procedural dungeon, roguelike level generation, cellular automata caves, drunkard's walk, BSP dungeon, room and corridor) | generated levels have unreachable rooms or an exit that is walled off; caves split into disconnected islands; generated levels feel random and have no pacing |
| [Procedural scattering and biomes](lessons/procedural-scattering.md) (PCG framework, Poisson disk sampling, blue noise scatter, procedural foliage, biome generation, ecotope) | my forest looks random and clumpy; trees overlap each other or sit on roads; the world changes when i come back from another direction |
| [Splines: Bezier, Catmull-Rom and arc length](lessons/splines.md) (Bezier curve, cubic Bezier, Hermite spline, Catmull-Rom, centripetal Catmull-Rom, B-spline) | the car speeds up and slows down along my path; my camera path has kinks or loops at some points; the road mesh twists or flips along the curve |
