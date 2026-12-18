# Conservative advancement

Also called: CCD, time of impact, closing speed.

Approach first contact without stepping past it. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/conservative-advancement/

## Symptoms

- A rotating blade has a stationary center
- A fast puck passes through a post between two samples

## Do not use it when

Prefer a closed-form sweep for simple known shapes.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Advance by separation over a conservative relative speed bound. Recompute distance each iteration. Handle overlap, zero speed, remaining time and iteration exhaustion separately.

- **Unity:** Compare against a SphereCast on stationary geometry.
- **Unreal:** Trace sweep hit fractions against the frame interval.
- **Godot:** Compare against PhysicsDirectSpaceState2D.cast_motion.

## Traps

A tiny residual gap can stall the loop. Use a distance tolerance, an iteration cap and an explicit unresolved result.

## Check that it worked

Compare disk casts against the quadratic solution for head-on, grazing and missing paths. Never classify an exhausted search as clear.

## In VR

Include rotational tip speed for a tracked bat.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Continuous Collision](https://box2d.org/files/ErinCatto_ContinuousCollision_GDC2013.pdf) (Erin Catto (Box2D), 2013). The practical view from the Box2D author: time of impact (TOI), conservative advancement, sub-stepping, and the trade-offs each made in shipped games (Diablo 3).
- [Box2D distance.c](https://raw.githubusercontent.com/erincatto/box2d/main/src/distance.c) (Box2D). Trace support vertices, simplex caching and time-of-impact iterations.
- [Advanced Collision Detection](https://docs.nvidia.com/gameworks/content/gameworkslibrary/physx/guide/Manual/AdvancedCollisionDetection.html) (NVIDIA PhysX). Review CCD passes, thresholds and remaining-time behavior.
- [Computing Distance](https://box2d.org/files/ErinCatto_GJK_GDC2010.pdf) (Erin Catto, 2010). Follow the closest point on each simplex in a GJK distance query.
