---
name: game-collision
description: "Use when implementing hitboxes, raycasts, projectiles or broad-phase queries. Also when objects pass through walls or collision checks are slow."
---

# Collisions & queries

Finding what touches what, quickly and without tunnelling.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Hitbox and hurtbox](lessons/hitbox-hurtbox.md) (hit box, hurt box, fighting game collision boxes, attack collider, damage collider, weapon collider) | attacks hit during wind-up or recovery; one swing hits the same enemy many times; hits register on sprite overlap that looks wrong |
| [Raycasting](lessons/raycasting.md) (raycast, ray casting, line trace, LineTraceByChannel, hitscan, ray query) | hitscan hits the shooter; impact effects appear at the wrong spot; raycasts miss thin or fast targets |
| [Tunneling](lessons/tunneling.md) (bullet through paper, CCD, continuous collision detection, ContinuousDynamic, speculative CCD, projectiles pass through walls) | bullets or fast objects pass through walls; thin colliders are ignored at high speed; it only happens at low frame rates |
| [Spatial partitioning](lessons/spatial-partitioning.md) (uniform grid, spatial hash, spatial hashing, quadtree, octree, BVH) | collision or proximity checks scale as N²; 'find enemies near me' is slow; frame time grows with object count |
