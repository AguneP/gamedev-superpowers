---
name: game-collision
description: "MUST read before writing game collision tests, hitboxes, hurtboxes, raycasts, projectiles, bullets or overlap queries. Use for objects passing through walls, tunneling, slow proximity checks, spatial partitioning, sweeps and layers. Use even for simple requests."
---

# Collisions & queries

Finding what touches what, quickly and without tunnelling.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Hitbox and hurtbox](lessons/hitbox-hurtbox.md) (hit box, hurt box, fighting game collision boxes, attack collider, damage collider, weapon collider) | attacks hit during wind-up or recovery; one swing hits the same enemy many times; hits register on sprite overlap that looks wrong |
| [Raycasting](lessons/raycasting.md) (raycast, ray casting, line trace, LineTraceByChannel, hitscan, ray query) | hitscan hits the shooter; impact effects appear at the wrong spot; raycasts miss thin or fast targets |
| [Tunneling](lessons/tunneling.md) (bullet through paper, CCD, continuous collision detection, ContinuousDynamic, speculative CCD, projectiles pass through walls) | bullets or fast objects pass through walls; thin colliders are ignored at high speed; it only happens at low frame rates |
| [Spatial partitioning](lessons/spatial-partitioning.md) (uniform grid, spatial hash, spatial hashing, quadtree, octree, BVH) | collision or proximity checks scale as N²; 'find enemies near me' is slow; frame time grows with object count |
