# Conservative advancement

Also called: CCD, time of impact, closing speed.

Approach first contact without stepping past it. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/conservative-advancement/

## Symptoms

- A rotating blade has a stationary center
- A fast puck passes through a post between two samples

## Not when

Prefer a closed-form sweep for simple known shapes.

## Targets and checks

Compare disk casts against the quadratic solution for head-on, grazing and missing paths. Never classify an exhausted search as clear. Runnable recipes: [determinism](../../game-verify/determinism.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Advance by separation over a conservative relative speed bound. Recompute distance each iteration. Handle overlap, zero speed, remaining time and iteration exhaustion separately.

- **Unity:** Compare against a SphereCast on stationary geometry.
- **Unreal:** Trace sweep hit fractions against the frame interval.
- **Godot:** Compare against PhysicsDirectSpaceState2D.cast_motion.

## Traps

A tiny residual gap can stall the loop. Use a distance tolerance, an iteration cap and an explicit unresolved result.

## In VR

Include rotational tip speed for a tracked bat.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Continuous Collision](https://box2d.org/files/ErinCatto_ContinuousCollision_GDC2013.pdf) (Erin Catto (Box2D), 2013). The practical view from the Box2D author: time of impact (TOI), conservative advancement, sub-stepping, and the trade-offs each made in shipped games (Diablo 3).
  - Verified fact: Discrete overlap checks tunnel whenever displacement per step v * dt exceeds object thickness + barrier thickness; raising solver iterations does not fix missing contacts.
  - Verified fact: Swept AABB / raycast or time-of-impact (TOI) conservative advancement tests the full segment [p_prev, p_next] and resolves at earliest t in [0, 1].
- [Box2D distance.c](https://raw.githubusercontent.com/erincatto/box2d/main/src/distance.c) (Box2D). Trace support vertices, simplex caching and time-of-impact iterations.
- [Advanced Collision Detection](https://docs.nvidia.com/gameworks/content/gameworkslibrary/physx/guide/Manual/AdvancedCollisionDetection.html) (NVIDIA PhysX). Review CCD passes, thresholds and remaining-time behavior.
- [Computing Distance](https://box2d.org/files/ErinCatto_GJK_GDC2010.pdf) (Erin Catto, 2010). Follow the closest point on each simplex in a GJK distance query.
