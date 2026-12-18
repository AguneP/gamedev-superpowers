# Sweep and prune

Also called: SAP, broad phase, interval endpoints.

Reject distant boxes before testing their shapes. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/sweep-and-prune/

## Symptoms

- A hallway produces almost every possible candidate when swept across its width
- Two touching crates disappear from the broad phase on an axis change

## Do not use it when

Avoid a fixed sweep axis when every proxy spans nearly its full range.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Sort endpoints with starts before ends for inclusive contact. Test active pairs on the other axes. Emit canonical pair IDs and count comparisons.

- **Unity:** Profile the broadphase with clustered Rigidbody scenes.
- **Unreal:** Log candidate counts around the Chaos query stage.
- **Godot:** Compare sorted Rect2 intervals against all-pairs tests.

## Traps

At equal coordinates, processing ends before starts loses touching pairs. Use a stable tie rule that matches your contact policy.

## Check that it worked

Compare the pair set to brute force after teleports, equal endpoints and random axis changes.

## In VR

Keep hand colliders in the candidate set even during fast swings.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Chapter 32. Broad-Phase Collision Detection with CUDA](https://developer.nvidia.com/gpugems/gpugems3/part-v-physics-simulation/chapter-32-broad-phase-collision-detection-cuda) (NVIDIA). Compare sort and sweep with a parallel spatial subdivision.
- [Bullet btAxisSweep3Internal.h](https://github.com/bulletphysics/bullet3/blob/master/src/BulletCollision/BroadphaseCollision/btAxisSweep3Internal.h) (Bullet Physics). Follow endpoint swaps as overlapping proxies enter and leave the pair cache.
- [Rigid Body Collision](https://docs.nvidia.com/gameworks/content/gameworkslibrary/physx/guide/Manual/RigidBodyCollision.html) (NVIDIA PhysX). Compare broad phases and inspect the material rules for friction and bounce.
