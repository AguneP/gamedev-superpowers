# Joints and limits

Also called: hinge, revolute joint, joint anchor.

Choose what a connection still lets move. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/physics-joints/

## Symptoms

- A door jumps when physics starts despite zero gravity
- A hanging sign swings through its angular stop

## Not when

Use a spring for a connection allowed to stretch.

## Targets and checks

Drag beyond each limit and release. Record peak anchor drift and count frames where outward speed survives a stop. Runnable recipes: [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Build a planar pendulum with a revolute joint. Transform the shared pivot into both local frames. Apply angle limits and remove outward velocity at a stop.

- **Unity:** Check HingeJoint anchor and connectedAnchor.
- **Unreal:** Align both frames of a Physics Constraint Component.
- **Godot:** Place a PinJoint2D at the world pivot.

## Traps

Copying the same local coordinates into two different bodies can start the joint already stretched. Convert the same world anchor into each local frame.

## In VR

Use limited drive torque for grabbed mechanisms.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Box2D revolute_joint.c](https://github.com/erincatto/box2d/blob/main/src/revolute_joint.c) (Box2D). Inspect anchor, motor and angular limit impulses separately.
- [Joints](https://docs.nvidia.com/gameworks/content/gameworkslibrary/physx/guide/Manual/Joints.html) (NVIDIA PhysX). Compare joint frames, allowed degrees of freedom, drives and limits.
- [Understanding Constraints](https://box2d.org/files/ErinCatto_UnderstandingConstraints_GDC2014.pdf) (Erin Catto (Blizzard), 2014). Derives constraints from first principles, runs the solver on small examples, and measures convergence against mass ratio: the source of the rule that heavy-on-light needs far more iterations.
