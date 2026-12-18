# GJK and EPA

Also called: Gilbert Johnson Keerthi, expanding polytope algorithm, Minkowski difference.

Turn two convex shapes into a search around the origin. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/gjk-epa/

## Symptoms

- GJK finds contact across the open notch of a U-shaped collider
- A convex overlap test reports a hit but gives no push-out vector

## Do not use it when

Avoid running a convex support query directly on concave meshes.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Implement 2D support mappings and simplex reduction. Expand a consistently wound enclosing simplex along its closest edge. Reject duplicates and report convergence.

- **Unity:** Extract convex test vertices in a common space.
- **Unreal:** Debug draw simplex edges alongside collision proxies.
- **Godot:** Use convex point arrays and plot the difference hull in _draw.

## Traps

Repeated support points and nearly flat simplices can stall a search. Use a tolerance, an iteration budget and an explicit touching policy.

## Check that it worked

Compare against SAT on rotated convex polygons. Translate by the EPA depth plus tolerance and assert separation.

## In VR

Keep margins distinct from the visible controller mesh.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [A Fast and Robust GJK Implementation for Collision Detection of Convex Objects](https://doi.org/10.1080/10867651.1999.10487502) (Gino van den Bergen). Study support queries and robust termination in the distance algorithm.
- [Implementing GJK - 2006](https://www.youtube.com/watch?v=Qupqu1xe7Io) (Casey Muratori, 2016). Watch the simplex reduced to the region facing the origin.
- [Bullet btGjkEpa2.cpp](https://github.com/bulletphysics/bullet3/blob/master/src/BulletCollision/NarrowPhaseCollision/btGjkEpa2.cpp) (Bullet Physics). Compare the GJK search with the expanding polytope used for penetration.
- [Computing Distance](https://box2d.org/files/ErinCatto_GJK_GDC2010.pdf) (Erin Catto, 2010). Follow the closest point on each simplex in a GJK distance query.
