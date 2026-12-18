# Friction and restitution

Also called: Coulomb friction, coefficient of restitution, contact impulse.

Separate sliding from bouncing. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/friction-restitution/

## Symptoms

- A block with restitution 0.5 rebounds a quarter of its drop height
- A resting ball keeps bouncing a few millimeters off the floor

## Do not use it when

Use rolling resistance or drag for motion that loses speed without slip.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Resolve closing normal speed with restitution above a threshold. Limit tangent impulse to friction times normal impulse without reversing slip. Log both components.

- **Unity:** Inspect both Physics Materials and their combine modes.
- **Unreal:** Check Physical Material combine settings on both shapes.
- **Godot:** Adjust PhysicsMaterial bounce and friction together.

## Traps

Clamping each friction correction independently can spend the friction budget several times. Clamp the total tangent impulse against the total normal impulse.

## Check that it worked

Drop a nonrotating test block from 1 m at restitution 0.5 and measure roughly 0.25 m rebound. Sweep friction and compare sliding distance.

## In VR

Test thrown props against grab release speeds.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Fast and Simple Physics using Sequential Impulses](https://box2d.org/files/ErinCatto_SequentialImpulses_GDC2006.pdf) (Erin Catto (Blizzard), 2006). The talk that defined the Box2D solver: apply one impulse per constraint, repeat, clamp the accumulated impulse, warm start. Short, and the reasoning for each choice is on the slides.
- [Rigid Body Collision](https://docs.nvidia.com/gameworks/content/gameworkslibrary/physx/guide/Manual/RigidBodyCollision.html) (NVIDIA PhysX). Compare broad phases and inspect the material rules for friction and bounce.
- [Box2D documentation: Simulation](https://box2d.org/documentation/md_simulation.html) (Erin Catto, 2024). States the engine's contract: a fixed time step (1/60 s or smaller, 4 sub-steps), why damping depends on the step at large values, and what sub-stepping buys.
