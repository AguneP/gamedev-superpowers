---
name: game-collision
description: "MUST read before writing or changing game code for: collision, hitbox, raycast, projectile, bullets, overlap queries. Do not skip because the task looks simple or familiar; default code misses what this holds. Read before writing hitboxes, hurtboxes, raycasts, projectiles, bullets or collision queries, in any engine (Godot, Unity, Unreal, three.js, custom), even when the request looks simple. Covers shapes, sweeps and continuous detection, spatial partitioning and layers. Also when things pass through walls or collision checks get slow."
---

# Collisions & queries

Finding what touches what, quickly and without tunnelling.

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
| [Hitbox and hurtbox](lessons/hitbox-hurtbox.md) (hit box, hurt box, fighting game collision boxes, attack collider, damage collider, weapon collider) | attacks hit during wind-up or recovery; one swing hits the same enemy many times; hits register on sprite overlap that looks wrong |
| [Raycasting](lessons/raycasting.md) (raycast, ray casting, line trace, LineTraceByChannel, hitscan, ray query) | hitscan hits the shooter; impact effects appear at the wrong spot; raycasts miss thin or fast targets |
| [Tunneling](lessons/tunneling.md) (bullet through paper, CCD, continuous collision detection, ContinuousDynamic, speculative CCD, projectiles pass through walls) | bullets or fast objects pass through walls; thin colliders are ignored at high speed; it only happens at low frame rates |
| [Spatial partitioning](lessons/spatial-partitioning.md) (uniform grid, spatial hash, spatial hashing, quadtree, octree, BVH) | collision or proximity checks scale as N²; 'find enemies near me' is slow; frame time grows with object count |
