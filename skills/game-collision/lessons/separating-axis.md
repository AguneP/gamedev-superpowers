# Separating axis test

Also called: SAT, minimum translation vector, convex polygon.

Find the sliver of daylight between rotated shapes. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/separating-axis/

## Symptoms

- A small crate stays embedded after moving it by the length of the interval intersection
- A pair of rotated boxes passes the AABB test but has a visible gap

## Do not use it when

Use a direct distance test for two circles.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Project both polygons onto normalized edge normals from both loops. Stop on a gap or retain the shortest signed exit. Define touching consistently.

- **Unity:** Draw polygon normals in OnDrawGizmos.
- **Unreal:** Compare a custom convex test with a simple collision query.
- **Godot:** Build test pairs from ConvexPolygonShape2D points.

## Traps

A concave doorway can have overlapping projections while an object sits safely in its opening. Split it into convex parts first.

## Check that it worked

Test rotated corners, touching, containment and swapped shape order. Compare penetration against analytic boxes.

## In VR

Test controller proxies outside the rendering loop.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Box2D manifold.c](https://raw.githubusercontent.com/erincatto/box2d/main/src/manifold.c) (Box2D). Inspect polygon separation tests and clipping of the incident edge.
- [SAT (Separating Axis Theorem)](https://dyn4j.org/2010/01/sat/) (dyn4j). Work through polygon projections and the containment case.
- [Collision](https://box2d.org/documentation/md_collision.html) (Box2D). Compare shape casts, distance queries, manifolds and time of impact.
