# Sleeping and simulation islands

Also called: sleep threshold, wake propagation, island graph.

Wake one connected group without disturbing the room. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/simulation-islands/

## Symptoms

- Every pile wakes when one crate lands anywhere on a static floor
- A pendulum freezes at the top of its arc

## Do not use it when

Avoid sleeping explicitly driven bodies without a reliable wake signal.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Build connected components over active dynamic contact and joint edges. Track quiet time per component and propagate wake events. Exclude static bridges.

- **Unity:** Monitor Rigidbody.IsSleeping after contacts.
- **Unreal:** Track Chaos sleep and wake events.
- **Godot:** Watch sleeping_state_changed on RigidBody2D.

## Traps

A zero speed at the top of a swing lasts an instant. Sleeping on that single sample leaves a pendulum suspended in midair.

## Check that it worked

Settle two groups on one floor, kick one and assert the other remains asleep. Join them dynamically and repeat.

## In VR

Wake props when a tracked hand starts manipulating them.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Simulation Islands](https://box2d.org/posts/2023/10/simulation-islands/) (Erin Catto). See why static ground must not join independent piles and how islands split.
- [Architecting Jolt Physics for 'Horizon Forbidden West'](https://gdcvault.com/play/1027891/Canadian-Gaming-Technology-Conferences) (Jorrit Rouwe, 2022). Examine the job structure of a shipped multithreaded physics engine.
- [Architecture of Jolt Physics](https://jrouwe.github.io/JoltPhysics/) (Jolt Physics). Find the solver jobs, island building and sleeping rules.
- [Rigid Body Dynamics](https://docs.nvidia.com/gameworks/content/gameworkslibrary/physx/guide/Manual/RigidBodyDynamics.html) (NVIDIA PhysX). Inspect inertia, forces at positions and wake conditions.
- [About Havok Physics for Unity](https://docs.unity3d.com/Packages/com.havok.physics@1.3/manual/index.html) (Unity). Compare the Havok backend with Unity Physics before assuming the same behavior.

Shipped games:

- **Horizon Forbidden West**: Jolt splits physics work into jobs. Independent groups can make progress in parallel, while one large connected group needs a different scheduling strategy. [Architecting Jolt Physics for 'Horizon Forbidden West'](https://gdcvault.com/play/1027891/Canadian-Gaming-Technology-Conferences)
