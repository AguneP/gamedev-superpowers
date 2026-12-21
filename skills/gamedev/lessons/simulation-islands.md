# Sleeping and simulation islands

Also called: sleep threshold, wake propagation, island graph.

Wake one connected group without disturbing the room. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/simulation-islands/

## Symptoms

- Every pile wakes when one crate lands anywhere on a static floor
- A pendulum freezes at the top of its arc

## Not when

Avoid sleeping explicitly driven bodies without a reliable wake signal.

## Targets and checks

Settle two groups on one floor, kick one and assert the other remains asleep. Join them dynamically and repeat. Runnable recipes: [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Build connected components over active dynamic contact and joint edges. Track quiet time per component and propagate wake events. Exclude static bridges.

- **Unity:** Monitor Rigidbody.IsSleeping after contacts.
- **Unreal:** Track Chaos sleep and wake events.
- **Godot:** Watch sleeping_state_changed on RigidBody2D.

## Traps

A zero speed at the top of a swing lasts an instant. Sleeping on that single sample leaves a pendulum suspended in midair.

## In VR

Wake props when a tracked hand starts manipulating them.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Simulation Islands](https://box2d.org/posts/2023/10/simulation-islands/) (Erin Catto). See why static ground must not join independent piles and how islands split.
- [Architecting Jolt Physics for 'Horizon Forbidden West'](https://gdcvault.com/play/1027891/Canadian-Gaming-Technology-Conferences) (Jorrit Rouwe, 2022). Examine the job structure of a shipped multithreaded physics engine.
- [Architecture of Jolt Physics](https://jrouwe.github.io/JoltPhysics/) (Jolt Physics). Find the solver jobs, island building and sleeping rules.
- [Rigid Body Dynamics](https://docs.nvidia.com/gameworks/content/gameworkslibrary/physx/guide/Manual/RigidBodyDynamics.html) (NVIDIA PhysX). Inspect inertia, forces at positions and wake conditions.
- [About Havok Physics for Unity](https://docs.unity3d.com/Packages/com.havok.physics@1.3/manual/index.html) (Unity). Compare the Havok backend with Unity Physics before assuming the same behavior.

Shipped games:

- **Horizon Forbidden West**: Jolt splits physics work into jobs. Independent groups can make progress in parallel, while one large connected group needs a different scheduling strategy. [Architecting Jolt Physics for 'Horizon Forbidden West'](https://gdcvault.com/play/1027891/Canadian-Gaming-Technology-Conferences)
