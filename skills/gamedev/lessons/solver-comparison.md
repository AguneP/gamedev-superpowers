# Rigid-body solvers compared

Also called: soft step, TGS, PGS, temporal Gauss-Seidel, Baumgarte, NGS, soft constraints, relaxation, Solver2D.

Soft step, TGS and XPBD on the same stack. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/solver-comparison/

## Symptoms

- a heavy box sinks into the light box under it
- bodies explode apart when they spawn overlapping
- which physics solver should I use
- TGS or PGS
- stacks jitter after I raised the solver stiffness

## Use it when

Read this before changing an engine's solver setting or writing a rigid body solver. If the game only needs crates and a few ragdolls, keep the default and leave the solver alone. Compare solvers when the failing scene is a specific one, such as a heavy object on a light one, a long chain or a tall pile, and keep that scene as the test.

## Not when

Do not replace the engine's solver to fix one scene. Change mass ratios, step rate or the solver type the engine already offers first. Do not copy tuning values between solvers: a contact frequency or bias that is stable at one substep length is not at another.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- substep count: accuracy against integration cost
- iterations per substep: convergence of long chains
- contact frequency and damping ratio: how stiff and how bouncy the push-out is
- relax pass: removes speed the bias added
- warm starting: how much of last step's support is reused
- mass ratio between touching bodies: how hard the problem is
- solve order: which contacts get the last word
- maximum push-out speed: how violently overlap resolves

## Shipping bar

What a shipped version does that a first working version leaves out: Substeps with one solve each, warm starting, soft contacts, a relax pass without the bias and restitution applied after the substeps, tested on large mass ratios, long chains and large stacks.

Signs of the first-try version, to look for in a render or a run:
- a raw Baumgarte factor tuned by eye
- no warm starting
- bias left on in the last solve
- tested on one box on a floor

From [Releasing Box2D 3.0](https://box2d.org/posts/2024/08/releasing-box2d-3.0/).

## Targets and checks

Run the three scenes with each candidate at matched solver time, not matched iteration counts. The 100 kg on 1 kg stack must settle without growing overlap for 10 s. The overlapping pair must not gain more speed than your game's push-out limit. Repeat at 30, 60 and 120 Hz, and 5 km from the origin if the world is that large. Runnable recipes: [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Before changing or writing a solver, build three repeatable scenes: a 100 kg box resting on a 1 kg box, a 20-link chain with a 10x heavier end, and two boxes spawned half overlapping. For each configuration record peak overlap, peak joint stretch, peak speed gained by the overlapping pair and solver time per step. Then change one thing at a time: substeps at equal constraint visits, soft bias with a relax pass, warm starting. If writing a soft step: per substep integrate velocities, warm start, solve once with bias, integrate positions, solve once without bias; apply restitution after the substeps. Contacts are collected once per frame with anchors in local space, and separation per substep is dot(pB + rB - pA - rA, n) + initial separation. Soft parameters: omega = 2*pi*hertz, a1 = 2*zeta + h*omega, a2 = h*omega*a1, a3 = 1/(1+a2), biasRate = omega/a1, massScale = a2*a3, impulseScale = a3; increment = -massScale*effMass*(vn + biasRate*C) - impulseScale*accumulated, then clamp the accumulated impulse. h is the substep.

- **Unity:** Project Settings > Physics: Solver Type offers Projected Gauss Seidel (default) and Temporal Gauss Seidel, which Unity recommends for high mass ratios and joint stretch.
- **Unreal:** Chaos exposes iteration counts for the solve and for a push-out fix-up pass, and substepping in Project Settings, which the documentation marks experimental.
- **Godot:** With the Jolt module, physics/jolt_physics_3d/simulation/velocity_steps and position_steps set the iterations; Physics Ticks per Second shortens the step.

## Traps

Comparing two solvers at the same iteration number when one does more loops per iteration, so the slower one wins unfairly. Choosing a soft contact frequency above what the step can carry: Solver2D keeps it to about half the step rate. Leaving the bias on during the relax pass, which keeps the push-out speed in the bodies. Deriving XPBD velocities from large world coordinates in single precision, so slow bodies far from the origin stall or float; accumulate the change in position instead.

## Variants

Five of the solvers in Solver2D. The cost column is its count of constraint loops per step at 4 primary and 2 secondary iterations, from code that is not optimized: a guide to relative work, not a timing.

- **PGS with Baumgarte** (2006, Box2D-Lite): Impulses with warm starting; overlap is pushed out by a velocity bias. Cost: 6 constraint loops. Good: Smallest solver that stacks.. Watch out: The bias adds energy and can jitter..
- **PGS with position pass (NGS)** (2007, Box2D 1.0): Solve velocities, then push positions apart without changing velocity. Cost: 8 constraint loops. Good: Overlapping bodies separate gently.. Watch out: Position pass behavior depends on the time step..
- **TGS with position pass** (2024 in Solver2D): The same, spent as substeps instead of iterations. Cost: 10 constraint loops. Good: Small steps with no spring to tune.. Watch out: Position pass still adds loops..
- **Soft step (TGS soft)** (2024, Box2D 3.0): Substeps, warm starting, soft constraints, relax pass. Cost: 10 constraint loops. Good: Handles mass ratios, chains and large stacks well.. Watch out: Slightly behind a block solver on tall vertical stacks..
- **XPBD** (2020 for rigid bodies): Correct positions with compliant constraints, then read velocities back. Cost: 10 constraint loops. Good: Uses the current contact geometry and physical stiffness units.. Watch out: Catto had trouble getting friction to behave, and precision needs care..

## In VR

A tracked hand pushing a held object into a wall is an extreme mass ratio with a moving target. Test that scene with the headset's physics rate before choosing a solver.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Solver2D](https://box2d.org/posts/2024/02/solver2d/) (Erin Catto, 2024). Eight solvers on the same scenes, with the soft constraint formulas and loop counts. Start here.
- [Releasing Box2D 3.0](https://box2d.org/posts/2024/08/releasing-box2d-3.0/) (Erin Catto, 2024). What Box2D 3.0 shipped, and where the new solver is better and worse than the old one.
- [Solver2D source](https://github.com/erincatto/solver2d) (Erin Catto, 2024). The test bed itself: read two solvers side by side and run the samples.
- [Box2D v3 solver.c](https://github.com/erincatto/box2d/blob/main/src/solver.c) (Erin Catto, 2024, Warm start, solve, relax and restitution). The stage order of the shipping soft step solver.
- [Soft Constraints: Reinventing the Spring](https://box2d.org/files/ErinCatto_SoftConstraints_GDC2011.pdf) (Erin Catto, 2011). Where the frequency and damping ratio form of a soft constraint comes from.
- [Iterative Dynamics with Temporal Coherence](https://box2d.org/files/ErinCatto_IterativeDynamics_GDC2005.pdf) (Erin Catto, 2005). Projected Gauss-Seidel with warm starting, written out in full.
- [PhysX 5: Rigid Body Dynamics](https://nvidia-omniverse.github.io/PhysX/physx/5.4.1/docs/RigidBodyDynamics.html) (NVIDIA, 2024). How PhysX's PGS and TGS differ: TGS turns position iterations into substeps.
- [Small Steps in Physics Simulation](https://mmacklin.com/smallsteps.pdf) (Miles Macklin, Kier Storey, Michelle Lu, Pierre Terdiman, Nuttapong Chentanez, Stefan Jeschke, Matthias Müller, 2019). The measurement behind substeps: n steps of one iteration against one step of n.
- [Detailed Rigid Body Simulation with Extended Position Based Dynamics](https://matthias-research.github.io/pages/publications/PBDBodies.pdf) (Matthias Muller, Miles Macklin, Nuttapong Chentanez, Stefan Jeschke, Tae-Yong Kim, 2020). The XPBD rigid body solver that Solver2D compares.
