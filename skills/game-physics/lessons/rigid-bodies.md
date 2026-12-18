# Rigid bodies and impulses

Also called: center of mass, moment of inertia, angular impulse.

Push a crate in the middle, then at the corner. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/rigid-bodies/

## Symptoms

- A puck spins when struck above center
- A hard kick at the corner moves a crate without spinning it

## Do not use it when

Skip dynamic simulation for a prop that follows a prescribed rail.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Apply a single impulse at a chosen world point. Integrate center velocity and angular velocity using mass and inertia. Visualize the center and impulse line.

- **Unity:** Use AddForceAtPosition with ForceMode.Impulse.
- **Unreal:** Use Add Impulse at Location on a simulating component.
- **Godot:** Pass an offset relative to the origin to apply_impulse.

## Traps

A one-time kick applied on every update becomes a continuous push. A rigid body also cannot show dents without an extra deformation system.

## Check that it worked

Double mass at fixed geometry and verify half the center velocity. Check zero spin on a central push and opposite spins at mirrored offsets.

## In VR

Cap thrown-object impulses from noisy tracking samples.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Rigid Body Dynamics](https://docs.nvidia.com/gameworks/content/gameworkslibrary/physx/guide/Manual/RigidBodyDynamics.html) (NVIDIA PhysX). Inspect inertia, forces at positions and wake conditions.
- [Box2D documentation: Simulation](https://box2d.org/documentation/md_simulation.html) (Erin Catto, 2024). States the engine's contract: a fixed time step (1/60 s or smaller, 4 sub-steps), why damping depends on the step at large values, and what sub-stepping buys.
- [Architecture of Jolt Physics](https://jrouwe.github.io/JoltPhysics/) (Jolt Physics). Find the solver jobs, island building and sleeping rules.

Shipped games:

- **Horizon Forbidden West**: Jolt splits physics work into jobs. Independent groups can make progress in parallel, while one large connected group needs a different scheduling strategy. [Architecting Jolt Physics for 'Horizon Forbidden West'](https://gdcvault.com/play/1027891/Canadian-Gaming-Technology-Conferences)
