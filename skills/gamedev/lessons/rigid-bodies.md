# Rigid bodies and impulses

Also called: center of mass, moment of inertia, angular impulse.

Push a crate in the middle, then at the corner. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/rigid-bodies/

## Symptoms

- A puck spins when struck above center
- A hard kick at the corner moves a crate without spinning it

## Not when

Skip dynamic simulation for a prop that follows a prescribed rail.

## Targets and checks

Double mass at fixed geometry and verify half the center velocity. Check zero spin on a central push and opposite spins at mirrored offsets. Runnable recipes: [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Apply a single impulse at a chosen world point. Integrate center velocity and angular velocity using mass and inertia. Visualize the center and impulse line.

- **Unity:** Use AddForceAtPosition with ForceMode.Impulse.
- **Unreal:** Use Add Impulse at Location on a simulating component.
- **Godot:** Pass an offset relative to the origin to apply_impulse.

## Traps

A one-time kick applied on every update becomes a continuous push. A rigid body also cannot show dents without an extra deformation system.

## In VR

Cap thrown-object impulses from noisy tracking samples.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Rigid Body Dynamics](https://docs.nvidia.com/gameworks/content/gameworkslibrary/physx/guide/Manual/RigidBodyDynamics.html) (NVIDIA PhysX). Inspect inertia, forces at positions and wake conditions.
- [Box2D documentation: Simulation](https://box2d.org/documentation/md_simulation.html) (Erin Catto, 2024). States the engine's contract: a fixed time step (1/60 s or smaller, 4 sub-steps), why damping depends on the step at large values, and what sub-stepping buys.
- [Architecture of Jolt Physics](https://jrouwe.github.io/JoltPhysics/) (Jolt Physics). Find the solver jobs, island building and sleeping rules.

Shipped games:

- **Horizon Forbidden West**: Jolt splits physics work into jobs. Independent groups can make progress in parallel, while one large connected group needs a different scheduling strategy. [Architecting Jolt Physics for 'Horizon Forbidden West'](https://gdcvault.com/play/1027891/Canadian-Gaming-Technology-Conferences)
