# Friction and restitution

Also called: Coulomb friction, coefficient of restitution, contact impulse.

Separate sliding from bouncing. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/friction-restitution/

## Symptoms

- A block with restitution 0.5 rebounds a quarter of its drop height
- A resting ball keeps bouncing a few millimeters off the floor

## Not when

Use rolling resistance or drag for motion that loses speed without slip.

## Targets and checks

Drop a nonrotating test block from 1 m at restitution 0.5 and measure roughly 0.25 m rebound. Sweep friction and compare sliding distance. Runnable recipes: [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Resolve closing normal speed with restitution above a threshold. Limit tangent impulse to friction times normal impulse without reversing slip. Log both components.

- **Unity:** Inspect both Physics Materials and their combine modes.
- **Unreal:** Check Physical Material combine settings on both shapes.
- **Godot:** Adjust PhysicsMaterial bounce and friction together.

## Traps

Clamping each friction correction independently can spend the friction budget several times. Clamp the total tangent impulse against the total normal impulse.

## In VR

Test thrown props against grab release speeds.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Fast and Simple Physics using Sequential Impulses](https://box2d.org/files/ErinCatto_SequentialImpulses_GDC2006.pdf) (Erin Catto (Blizzard), 2006). The talk that defined the Box2D solver: apply one impulse per constraint, repeat, clamp the accumulated impulse, warm start. Short, and the reasoning for each choice is on the slides.
- [Rigid Body Collision](https://docs.nvidia.com/gameworks/content/gameworkslibrary/physx/guide/Manual/RigidBodyCollision.html) (NVIDIA PhysX). Compare broad phases and inspect the material rules for friction and bounce.
- [Box2D documentation: Simulation](https://box2d.org/documentation/md_simulation.html) (Erin Catto, 2024). States the engine's contract: a fixed time step (1/60 s or smaller, 4 sub-steps), why damping depends on the step at large values, and what sub-stepping buys.
