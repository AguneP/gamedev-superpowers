# SIMD contact solving

Also called: SIMD, AVX2, SSE2, NEON, graph coloring, wide solver, gather scatter, structure of arrays, overflow constraints.

Eight contacts in one instruction, if no two share a body. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/simd-contact-solving/

## Symptoms

- contact solving is the top of my physics profile
- large piles are too slow on the CPU
- how to use AVX in a physics solver
- SIMD math library made no difference

## Use it when

When a profile shows the contact solve on top and there are thousands of contacts. Shipped engines such as Box2D 3 already do it, so check what yours does before writing it. A few hundred contacts, or a game where the cost is in collision detection or script, gains little.

## Not when

Do not vectorize single vector operations and expect this gain: it comes from solving independent contacts side by side. Skip it for small contact counts, for web targets without SIMD support you have checked, and before the data is laid out contiguously.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- lane width: arithmetic per instruction, not memory traffic
- color count: more colors, more sync points and emptier blocks
- overflow set size: serial work
- body state layout: cost of gather and scatter
- block size per job: threading overhead
- constraint order: stability of stacks
- contact count: sleeping and simpler shapes remove work before any speedup

## Shipping bar

What a shipped version does that a first working version leaves out: Persistent greedy coloring with an overflow set, wide gather, solve and scatter per color, a scalar reference, and measured timings per instruction set.

Signs of the first-try version, to look for in a render or a run:
- recoloring every step
- no overflow path
- writes to static bodies
- speed claimed without a scalar comparison

Measured cost: Box2D large pyramid, 4 workers, AMD 7950X: 1.91 ms scalar, 1.02 ms SSE2, 0.90 ms AVX2.

From [SIMD Matters](https://box2d.org/posts/2024/08/simd-matters/).

## Targets and checks

Assert after every add and remove that no dynamic body appears twice in a color. Compare overlap and energy of the wide and scalar solvers on a 30-row pyramid: similar, not identical. Run under a thread sanitizer with several workers. Time the solve with scalar, 4 and 8 lanes on the target CPU with the same contacts, and report the overflow count. Runnable recipes: [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Confirm in a profile that the contact solve is the largest cost and record its time and contact count. Keep a scalar solver as the reference. Color contacts persistently: a bitset per color of dynamic bodies already used; a new contact takes the first color where neither of its dynamic bodies is set, else an overflow set solved serially; removal clears the bits. Ignore static and kinematic bodies in the bitsets and never write to them. Lay each color's constraint data out in structure-of-arrays blocks of W lanes (4 for SSE2 or NEON, 8 for AVX2), pad the last block with zero-mass lanes, gather body velocities, solve, scatter to dynamic bodies only. Solve colors in sequence; blocks within a color may be jobs. Choose the width at run time from the CPU. Put contacts against static bodies in colors that solve late so ground support wins over dynamic contacts.

- **Unity:** PhysX in the built-in physics is not yours to vectorize. For a custom solver use Burst with structure-of-arrays data in jobs.
- **Unreal:** Chaos is the built-in solver, with source available. Profile before assuming the contact solve is the cost.
- **Godot:** Godot's built-in choices are Jolt and GodotPhysics3D. A custom wide solver means a native GDExtension.

## Traps

Recoloring everything every step. Writing velocities back to static or kinematic bodies, which is a race when several lanes hold the same one. Leaving no overflow path, so a body touching hundreds of others needs hundreds of colors. Expecting the same result as the scalar solver: coloring changes the order. Padding a part-filled block with lanes that are not masked. Judging the gain from a math library that wraps a 3D vector in a SIMD register instead of solving many contacts side by side.

## In VR

Wide solving lowers average cost; it does not bound the worst frame. Test the largest pile the game allows.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [SIMD Matters](https://box2d.org/posts/2024/08/simd-matters/) (Erin Catto, 2024). Coloring, wide math and measured timings, in one short post. Start here.
- [Box2D constraint_graph.c](https://github.com/erincatto/box2d/blob/main/src/constraint_graph.c) (Erin Catto, 2024). Color assignment as shipped, including static bodies and the overflow set.
- [Box2D contact_solver.c](https://github.com/erincatto/box2d/blob/main/src/contact_solver.c) (Erin Catto, 2024). The scalar overflow path and the wide path, with the width chosen at run time.
- [Box2D constants.h: graph color count](https://github.com/erincatto/box2d/blob/main/include/box2d/constants.h) (Erin Catto, 2024). The current color limit and why some constraints overflow.
- [Releasing Box2D 3.0](https://box2d.org/posts/2024/08/releasing-box2d-3.0/) (Erin Catto, 2024). Why gather and scatter suit 2D: body state fits in one 256-bit register.
- [BEPUphysics v2](https://github.com/bepu/bepuphysics2) (Ross Nordby, 2024). A 3D engine in C# built around wide constraint solving, which Box2D's design credits.
