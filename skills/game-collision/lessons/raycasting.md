# Raycasting

Also called: raycast, ray casting, line trace, LineTraceByChannel, hitscan, ray query, Physics.Raycast, intersect_ray, line of sight, ground probe, SphereCast, RaycastCommand.

A raycast answers one question: starting here and going that way, what do I touch first? The answer comes with the point, the distance, the object and the direction its surface faces. One query is enough for an instant-hit gun, a guard checking whether it can see you, a mouse click on a unit, or a foot looking for the floor. In the demo, the top ray hits the shooter itself, because nobody told it what to ignore.

**Read first** [Real-Time Collision Detection](https://realtimecollisiondetection.net/) by Christer Ericson. Ray vs sphere, box (slab test), triangle, and the numerical-robustness notes that keep them from missing at edges.

## When to use it

Use it for hitscan weapons, line of sight, picking with the mouse, ground checks and placing objects. Use an overlap test for an area such as an explosion, and a sweep for something with thickness.

## When not to use it

Don't use one thin ray for something that has width, such as a thrown object, a character ground check or a projectile with a radius; cast a sphere or capsule instead. Don't fire hundreds of physics rays per frame from every agent: stagger them across frames, batch them (RaycastCommand, async traces) or use a cheaper query. On a plain tile or voxel grid skip the physics engine and walk the grid with a DDA loop or just look up the cell.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Cast from the origin along a normalized direction with a maximum distance and a filter that lists which layers count. Exclude the object that fires. Take the nearest hit and handle the case where there is none. For anything wider than a point, cast a sphere or a capsule.

- **Unity:** Physics.Raycast(origin, dir, out hit, maxDist, layerMask, QueryTriggerInteraction.Ignore). Batch many with RaycastCommand in a job.
- **Unreal:** World->LineTraceSingleByChannel with FCollisionQueryParams::AddIgnoredActor(shooter). Use a dedicated trace channel (e.g. Weapon).
- **Godot:** get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, to, mask, [self])).

## Symptoms

- hitscan hits the shooter
- impact effects appear at the wrong spot
- raycasts miss thin or fast targets

## Mistakes to avoid

Passing a target position where the function expects a direction. Forgetting the layer filter, so the ray stops on an invisible trigger. Firing from the camera without checking the muzzle, which lets players shoot from behind cover. Using one thin ray under the character's center as the ground check, so they fall while standing on an edge.

## Check that it worked

Build a small test scene with known answers: a wall 10 m away must return distance 10 +/- 0.001 and the wall's normal, and a ray fired from the shooter must never return the shooter (assert hit.collider != self). Also test a miss (the no-hit branch runs), a ray starting inside a collider, and a thin target at 5, 20 and 50 m. Turn on a debug draw that colors rays by hit or miss, and log casts per frame; keep the total under a budget you pick up front (for example 100 casts or 0.5 ms).

## In VR

Controller laser pointers, hand-tracking pinch rays and eye-tracked gaze (PSVR2, Quest Pro, Vision Pro) are all raycasts. Smooth the ray direction, not the hit point, and cast from the runtime's aim (pointer) pose, not the grip pose; OpenXR exposes both.

## Shipped games

- **DOOM (1993)**: Collision and sight tests use precomputed data: a 128-unit blockmap grid limits which lines are tested, and the REJECT table answers 'can sector A ever see sector B' before any trace runs. Cheap tests first, expensive traces only when needed. [DOOM source: p_sight.c — REJECT and line of sight](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/p_sight.c)
- **Wolfenstein 3D (1992)**: Wolf3D casts one ray per screen column across a flat tile grid, so walls are always the same height and at right angles. DOOM swapped this for BSP rendering to get varying heights, angled walls and lighting. [Game Engine Black Book: Wolfenstein 3D (2nd ed.)](https://fabiensanglard.net/gebbwolf3d/)

## Sources

- [Real-Time Collision Detection](https://realtimecollisiondetection.net/) (Christer Ericson, 2004, §5.3 Intersecting Lines, Rays, and (Directed) Segments). Ray vs sphere, box (slab test), triangle, and the numerical-robustness notes that keep them from missing at edges.
- [Fast, Minimum Storage Ray-Triangle Intersection](https://doi.org/10.1080/10867651.1997.10487468) (Tomas Möller, Ben Trumbore, 1997). The ray-triangle test used almost everywhere.
- [A Fast Voxel Traversal Algorithm for Ray Tracing](http://www.cse.yorku.ca/~amana/research/grid.pdf) (John Amanatides, Andrew Woo, 1987). DDA grid walking: how to raycast through tile maps and voxel worlds cell by cell.
- [Ray Tracing Complex Scenes](https://doi.org/10.1145/15922.15916) (Timothy L. Kay, James T. Kajiya, 1986). Origin of the slab method for ray vs bounding box.
- [Project Orion: C++ Co-op Action Roguelike in Unreal Engine 5](https://tomlooman.com/unreal-engine-sample-game-action-roguelike/) (Tom Looman, 2026). Shows asynchronous traces: `ARoguePlayerCharacter::FindCrosshairTarget()` uses `AsyncSweepByChannel` so the query runs on a worker thread and the result is read next frame. Notes the trade-off: one frame of extra latency.
- [Game Engine Black Book: Wolfenstein 3D, 2nd ed.](https://fabiensanglard.net/gebbwolf3d/) (Fabien Sanglard, 2018, Software chapter, §Action Phase: 3D Renderer (Drawing Walls, Fisheye Effect Corrected)). One ray per screen column, a grid walk to find the wall, and the distance fix that removes fisheye.
- [DOOM source: p_sight.c — REJECT and line of sight](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/p_sight.c) (id Software, 1997). Checks the precomputed REJECT table to skip impossible sector-to-sector sight tests before tracing through the BSP.
- [Ray Tracing Gems: High-Quality and Real-Time Rendering with DXR and Other APIs](https://link.springer.com/book/10.1007/978-1-4842-4427-2) (Eric Haines, Tomas Akenine-Möller (eds.), 2019, Ch. 2 What is a Ray?; Ch. 6 A Fast and Robust Method for Avoiding Self-Intersection). How to define a ray and offset its origin so hit tests do not report the surface you started on.
- [Ray Tracing Gems II: Next Generation Real-Time Rendering with DXR, Vulkan, and OptiX](https://link.springer.com/book/10.1007/978-1-4842-7185-8) (Adam Marrs, Peter Shirley, Ingo Wald (eds.), 2021, Ch. 2 Ray Axis-Aligned Bounding Box Intersection; Ch. 34 Improving Numerical Precision in Intersection Programs). The slab test written carefully, plus how to keep intersection results stable in floating point.
- [Foundations of Game Engine Development, Volume 1: Mathematics](https://foundationsofgameenginedev.com/) (Eric Lengyel, 2016, §3.3 Lines and Rays; §3.4 Planes). The geometry behind ray-plane and distance tests.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/raycasting

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
