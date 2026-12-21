# Sweep and prune

Also called: SAP, broad phase, interval endpoints.

Reject distant boxes before testing their shapes. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/sweep-and-prune/

## Symptoms

- A hallway produces almost every possible candidate when swept across its width
- Two touching crates disappear from the broad phase on an axis change

## Not when

Avoid a fixed sweep axis when every proxy spans nearly its full range.

## Targets and checks

Compare the pair set to brute force after teleports, equal endpoints and random axis changes. Runnable recipes: [determinism](../../game-verify/determinism.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Sort endpoints with starts before ends for inclusive contact. Test active pairs on the other axes. Emit canonical pair IDs and count comparisons.

- **Unity:** Profile the broadphase with clustered Rigidbody scenes.
- **Unreal:** Log candidate counts around the Chaos query stage.
- **Godot:** Compare sorted Rect2 intervals against all-pairs tests.

## Traps

At equal coordinates, processing ends before starts loses touching pairs. Use a stable tie rule that matches your contact policy.

## In VR

Keep hand colliders in the candidate set even during fast swings.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Chapter 32. Broad-Phase Collision Detection with CUDA](https://developer.nvidia.com/gpugems/gpugems3/part-v-physics-simulation/chapter-32-broad-phase-collision-detection-cuda) (NVIDIA). Compare sort and sweep with a parallel spatial subdivision.
- [Bullet btAxisSweep3Internal.h](https://github.com/bulletphysics/bullet3/blob/master/src/BulletCollision/BroadphaseCollision/btAxisSweep3Internal.h) (Bullet Physics). Follow endpoint swaps as overlapping proxies enter and leave the pair cache.
- [Rigid Body Collision](https://docs.nvidia.com/gameworks/content/gameworkslibrary/physx/guide/Manual/RigidBodyCollision.html) (NVIDIA PhysX). Compare broad phases and inspect the material rules for friction and bounce.
