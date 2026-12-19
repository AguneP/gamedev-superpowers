---
name: game-collision
description: "Collision and spatial queries: hitboxes and hurtboxes, raycasts, projectiles and bullets, tunneling, sweeps, layers, overlap queries and spatial partitioning. Use when writing collision tests, when fast or thin objects pass through walls, or when proximity checks slow down with many objects. Use it for small changes too: the lessons list starting values and engine traps. Not for bodies pushed from code that vibrate or sink into walls (use game-loop)."
---

# Collisions & queries

Finding what touches what, quickly and without tunnelling.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [determinism](../game-verify/determinism.md), [performance](../game-verify/performance.md); per engine: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson. Not for bodies pushed from code that vibrate or sink into walls (use game-loop).

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Hitbox and hurtbox](lessons/hitbox-hurtbox.md) (hit box, hurt box, fighting game collision boxes, attack collider, damage collider, weapon collider) | attacks hit during wind-up or recovery; one swing hits the same enemy many times; hits register on sprite overlap that looks wrong |
| [Raycasting](lessons/raycasting.md) (raycast, ray casting, line trace, LineTraceByChannel, hitscan, ray query) | hitscan hits the shooter; impact effects appear at the wrong spot; raycasts miss thin or fast targets |
| [Tunneling](lessons/tunneling.md) (bullet through paper, CCD, continuous collision detection, ContinuousDynamic, speculative CCD, projectiles pass through walls) | bullets or fast objects pass through walls; thin colliders are ignored at high speed; it only happens at low frame rates |
| [Spatial partitioning](lessons/spatial-partitioning.md) (uniform grid, spatial hash, spatial hashing, quadtree, octree, BVH) | collision or proximity checks scale as N²; 'find enemies near me' is slow; frame time grows with object count |
| [Sweep and prune](lessons/sweep-and-prune.md) (SAP, broad phase, interval endpoints) | A hallway produces almost every possible candidate when swept across its width; Two touching crates disappear from the broad phase on an axis change |
| [Separating axis test](lessons/separating-axis.md) (SAT, minimum translation vector, convex polygon) | A small crate stays embedded after moving it by the length of the interval intersection; A pair of rotated boxes passes the AABB test but has a visible gap |
| [Kinematic character movement](lessons/kinematic-controller.md) (collide and slide, kinematic controller, skin width) | A character speeds up parallel to walls after a late collision; The player sticks to a flat wall while moving diagonally |
| [Conservative advancement](lessons/conservative-advancement.md) (CCD, time of impact, closing speed) | A rotating blade has a stationary center; A fast puck passes through a post between two samples |
| [GJK and EPA](lessons/gjk-epa.md) (Gilbert Johnson Keerthi, expanding polytope algorithm, Minkowski difference) | GJK finds contact across the open notch of a U-shaped collider; A convex overlap test reports a hit but gives no push-out vector |
