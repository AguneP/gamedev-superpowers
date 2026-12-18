# Joints and limits

Also called: hinge, revolute joint, joint anchor.

Choose what a connection still lets move. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/physics-joints/

## Symptoms

- A door jumps when physics starts despite zero gravity
- A hanging sign swings through its angular stop

## Do not use it when

Use a spring for a connection allowed to stretch.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Build a planar pendulum with a revolute joint. Transform the shared pivot into both local frames. Apply angle limits and remove outward velocity at a stop.

- **Unity:** Check HingeJoint anchor and connectedAnchor.
- **Unreal:** Align both frames of a Physics Constraint Component.
- **Godot:** Place a PinJoint2D at the world pivot.

## Traps

Copying the same local coordinates into two different bodies can start the joint already stretched. Convert the same world anchor into each local frame.

## Check that it worked

Drag beyond each limit and release. Record peak anchor drift and count frames where outward speed survives a stop.

## In VR

Use limited drive torque for grabbed mechanisms.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Box2D revolute_joint.c](https://github.com/erincatto/box2d/blob/main/src/revolute_joint.c) (Box2D). Inspect anchor, motor and angular limit impulses separately.
- [Joints](https://docs.nvidia.com/gameworks/content/gameworkslibrary/physx/guide/Manual/Joints.html) (NVIDIA PhysX). Compare joint frames, allowed degrees of freedom, drives and limits.
- [Understanding Constraints](https://box2d.org/files/ErinCatto_UnderstandingConstraints_GDC2014.pdf) (Erin Catto (Blizzard), 2014). Derives constraints from first principles, runs the solver on small examples, and measures convergence against mass ratio: the source of the rule that heavy-on-light needs far more iterations.
