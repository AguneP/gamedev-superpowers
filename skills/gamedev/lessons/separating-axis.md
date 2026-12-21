# Separating axis test

Also called: SAT, minimum translation vector, convex polygon.

Find the sliver of daylight between rotated shapes. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/separating-axis/

## Symptoms

- A small crate stays embedded after moving it by the length of the interval intersection
- A pair of rotated boxes passes the AABB test but has a visible gap

## Not when

Use a direct distance test for two circles.

## Targets and checks

Test rotated corners, touching, containment and swapped shape order. Compare penetration against analytic boxes. Runnable recipes: [determinism](../../game-verify/determinism.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Project both polygons onto normalized edge normals from both loops. Stop on a gap or retain the shortest signed exit. Define touching consistently.

- **Unity:** Draw polygon normals in OnDrawGizmos.
- **Unreal:** Compare a custom convex test with a simple collision query.
- **Godot:** Build test pairs from ConvexPolygonShape2D points.

## Traps

A concave doorway can have overlapping projections while an object sits safely in its opening. Split it into convex parts first.

## In VR

Test controller proxies outside the rendering loop.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Box2D manifold.c](https://raw.githubusercontent.com/erincatto/box2d/main/src/manifold.c) (Box2D). Inspect polygon separation tests and clipping of the incident edge.
- [SAT (Separating Axis Theorem)](https://dyn4j.org/2010/01/sat/) (dyn4j). Work through polygon projections and the containment case.
- [Collision](https://box2d.org/documentation/md_collision.html) (Box2D). Compare shape casts, distance queries, manifolds and time of impact.
