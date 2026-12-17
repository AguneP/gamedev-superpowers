---
name: game-procgen
description: "MUST read before writing procedural generation for levels, dungeons, caves, terrain, worlds, plants, scattering, roads or splines. Covers seeded noise, BSP, cellular automata, wave function collapse and L-systems. Also when generated content is disconnected, clumped or samey. Use even for simple requests."
---

# Procedural generation

Levels, dungeons, plants and tile worlds made by rules: wave function collapse, L-systems and dungeon generators that stay playable.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Wave function collapse](lessons/wave-function-collapse.md) (WFC, tiled model, overlapping model, constraint solving tiles, Maxim Gumin, model synthesis) | generated levels look random and not designed; tile edges do not line up or seams show between pieces; the generator sometimes fails or never finishes |
| [L-systems](lessons/l-systems.md) (Lindenmayer systems, L-system trees, turtle graphics, procedural trees, procedural plants, branching structures) | trees all look the same or are copy pasted; branches look hand drawn and not grown; i need many different plants or trees without modeling each |
| [Dungeon and level generation](lessons/dungeon-generation.md) (procedural dungeon, roguelike level generation, cellular automata caves, drunkard's walk, BSP dungeon, room and corridor) | generated levels have unreachable rooms or an exit that is walled off; caves split into disconnected islands; generated levels feel random and have no pacing |
| [Procedural scattering and biomes](lessons/procedural-scattering.md) (PCG framework, Poisson disk sampling, blue noise scatter, procedural foliage, biome generation, ecotope) | my forest looks random and clumpy; trees overlap each other or sit on roads; the world changes when i come back from another direction |
| [Splines: Bezier, Catmull-Rom and arc length](lessons/splines.md) (Bezier curve, cubic Bezier, Hermite spline, Catmull-Rom, centripetal Catmull-Rom, B-spline) | the car speeds up and slows down along my path; my camera path has kinks or loops at some points; the road mesh twists or flips along the curve |
