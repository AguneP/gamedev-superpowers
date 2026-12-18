# Stable stacks and warm starting

Also called: warm start, sequential impulses, contact cache.

Carry last tick’s support into the next solve. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/stacking-stability/

## Symptoms

- A cached floor impulse launches a stack after the top crate is removed
- The lowest box sinks further as the pile grows

## Do not use it when

Skip caching transient one-shot impacts with no persistent contact identity.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Solve vertical contacts bottom-up with accumulated nonnegative impulses. Cache only persistent contacts. Compare cold and warm passes at equal iteration counts.

- **Unity:** Compare solver velocity iterations on the stack.
- **Unreal:** Inspect Chaos collision iterations and contact persistence.
- **Godot:** Measure resting drift at fixed physics tick rates.

## Traps

A normal contact may push but cannot pull. Clamp its accumulated impulse to zero or above and apply only the change, including a negative correction to an excessive guess.

## Check that it worked

Measure base impulse, peak overlap and residual downward velocity for 1, 5 and 10 boxes. Clear the cache on separation.

## In VR

Invalidate old contact data on teleporting a held prop.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Fast and Simple Physics using Sequential Impulses](https://box2d.org/files/ErinCatto_SequentialImpulses_GDC2006.pdf) (Erin Catto (Blizzard), 2006). The talk that defined the Box2D solver: apply one impulse per constraint, repeat, clamp the accumulated impulse, warm start. Short, and the reasoning for each choice is on the slides.
- [Contact Manifolds](https://box2d.org/files/ErinCatto_ContactManifolds_GDC2007.pdf) (Erin Catto, 2007). Follow persistent contact features from collision detection into the solver.
- [Solver2D](https://box2d.org/posts/2024/02/solver2d/) (Erin Catto, 2024). Eight solvers (PGS, soft step, TGS, XPBD) run on the same scenes, with what each one gets right and wrong. The best single comparison of the options, and it explains why Box2D v3 moved to substeps.
- [Box2D v3 solver.c: integrate velocities, then positions](https://github.com/erincatto/box2d/blob/main/src/solver.c) (Erin Catto, 2024). A shipping engine's loop: b2IntegrateVelocitiesTask applies gravity and damping first, b2IntegratePositionsTask then moves bodies with the new velocity.
