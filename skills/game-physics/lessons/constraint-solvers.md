# Constraints and solvers

Also called: PBD, XPBD, position based dynamics, sequential impulses, Gauss-Seidel, substepping, TGS, solver iterations, PhysX, Havok, Jolt Physics, Box2D.

A constraint is a rule the simulation must keep true: this joint stays attached, this box does not sink into the floor, this rope link keeps its length. A solver looks for the motion that obeys all the rules at once. It cannot do that in one go, because fixing one rule breaks its neighbours, so it visits the rules one at a time, round after round, until the errors are small. In sequential impulses (Box2D, Bullet, PhysX) each visit changes velocities with an impulse, and the impulses of the last frame are reused as a head start, which is called warm starting. In position-based dynamics (PBD) each visit moves positions directly. That is simple and hard to blow up, but how stiff things feel depends on the iteration count. XPBD fixes this by adding a compliance, a softness in physical units. Heavy bodies on light ones converge slowly: in Catto's test a mass ratio of 10 needed about 50 iterations. The best fix is usually not more iterations but smaller steps. The same budget spent as eight substeps with one iteration each stretches a rope far less than one step with eight iterations. Stacks, ropes, chains and cloth all follow this pattern.

**Read first** [Fast and Simple Physics using Sequential Impulses](https://box2d.org/files/ErinCatto_SequentialImpulses_GDC2006.pdf) by Erin Catto (Blizzard). The talk that defined the Box2D solver: apply one impulse per constraint, repeat, clamp the accumulated impulse, warm start. Short, and the reasoning for each choice is on the slides.

## When to use it

Use the engine's joints and contacts for rigid bodies, ragdolls and vehicles. They already contain years of work on stacking, friction and sleeping. Write your own position-based solver for ropes, chains, cloth, hair, grapple lines and tentacles, where it is about fifty lines and the engine's joints stretch or cost too much, and for simulations that need determinism or a stylized feel. When something stretches or jitters, spend the budget in this order: more substeps, a lower mass ratio between connected bodies, more iterations, and only then softer or stiffer constraints.

## When not to use it

Do not write your own solver for ordinary rigid bodies, stacks, ragdolls or vehicles. Use the engine's, and raise its solver iterations or substeps and lower the mass ratios first; that fixes most stretching and jitter. Write your own position-based solver only for ropes, chains, cloth, hair or stylized effects, or when you need determinism or rollback and the engine cannot give it. If you do, start with substeps and one iteration, not many iterations in one big step, and add XPBD compliance if the feel must not change with the frame rate.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Build a 2D rope solver test. Rope: 14 particles joined by distance constraints, pinned at one end, a ball 15 times heavier at the other, gravity 900 px/s^2, 60 Hz frames. Per substep of length h: add gravity to the velocity, move the particles, run N Gauss-Seidel passes of the distance constraint weighted by inverse mass, then set velocity = (new - old) / h. Expose substeps S and passes N, keep S*N fixed, and log the peak stretch for S = 1, 2, 4, 8. Debug view: color links by strain. Then add XPBD compliance (alpha / h^2) so the stiffness no longer changes with S or N, and for box stacks add warm starting with accumulated impulses.

- **Unity:** Project Settings > Physics: Default Solver Iterations (6) and Default Solver Velocity Iterations (1), and Solver Type, Projected Gauss Seidel (default) or Temporal Gauss Seidel, which handles high mass ratios better. Rigidbody.solverIterations and solverVelocityIterations override them for one body. Lowering Fixed Timestep acts as substepping. For long chains or robot arms use ArticulationBody. There is no built-in rope, and the Obi asset is an XPBD solver for ropes and cloth.
- **Unreal:** Chaos exposes solver iteration counts (Project Settings > Physics > Simulation, plus Position Solver Iteration Count and Velocity Solver Iteration Count per body under Physics > Advanced) and Physics Substepping. CableComponent has Solver Iterations and Substep Time for ropes. Chaos Cloth has Iteration Count and Subdivision Count, which is substeps. Constraint components have a Projection option that snaps joints back when they drift.
- **Godot:** GodotPhysics3D: physics/3d/solver/solver_iterations (default 16), with a 2D counterpart. Jolt: physics/jolt_physics_3d/simulation/velocity_steps (default 10) and position_steps (default 2). Raising physics_ticks_per_second also substeps. SoftBody3D has simulation_precision (default 5) for cloth and rope. A chain of RigidBody3D and PinJoint3D stretches under load, so for ropes use a Verlet script.

## Symptoms

- ropes or chains stretch like rubber
- stacked boxes jitter or slowly sink
- joints drift apart or separate under load
- a heavy object on a light one explodes or drags it through
- cloth is too stretchy unless i add many iterations
- stiffness changes when i change the frame rate

## Mistakes to avoid

Raising the iteration count to fix stretch when the real problem is a huge step or a mass ratio above about 10 to 1, so the cost grows and the rope still stretches. Clamping the impulse of each iteration instead of the accumulated impulse of the whole step, which makes resting contacts jitter. Skipping warm starting, so a stack has to re-solve its weight from zero every frame and slowly sinks. Tuning PBD stiffness at one frame rate and iteration count, then shipping at another, where the same rope feels twice as stiff or half as stiff. Solving constraints in a fixed order every frame, which pulls chains and stacks to one side, and forgetting that the order matters for convergence. Letting a player-driven body pull a light object through a stiff joint with no force limit.

## Check that it worked

Hang a rope of 14 links with a ball 15 times heavier at 60 Hz and log the peak strain, (total length / rest length) - 1. With a budget of 4 passes, 4 substeps of 1 pass should peak under about 5%, and 1 step of 4 passes should be several times worse. Stack 10 boxes of 1 m at 60 Hz, let them settle and log the top box for 10 s: it should sleep or move under 1 mm per second with no sideways drift, and a 1 cm jitter means the stack lacks warm starting or substeps. Rerun at 30 and 120 Hz and check the stretch stays in the same range.

## Variants

Constraint solvers for games, oldest first. They are close relatives: all of them visit constraints one at a time and repeat.

- **Relaxation on Verlet particles** (2001): Move positions so each constraint holds, repeat a few times; velocity is implied. Cost: 1 pass is often enough for cloth. Good: Tiny code and it does not blow up.. Watch out: Stiffness depends on the iteration count, and rigid bodies need extra care..
- **Sequential impulses (projected Gauss-Seidel)** (2005): Apply an impulse per constraint to fix velocities, repeat, keep accumulated impulses, warm start. Cost: 4 to 10 iterations per step. Good: Stable stacks and good friction; the standard in Box2D, Bullet and PhysX.. Watch out: Needs many iterations for high mass ratios and long chains..
- **Position based dynamics (PBD)** (2007): Predict positions, project every constraint onto them, derive velocity from the move. Cost: a few iterations per step. Good: Unconditionally stable and easy to extend to cloth, soft bodies and fluids.. Watch out: Stiffness changes with iteration count and time step..
- **XPBD** (2016): PBD with a compliance and a running Lagrange multiplier per constraint. Cost: same as PBD. Good: Stiffness in physical units that does not depend on step or iterations, and constraint forces.. Watch out: Still converges slowly with large mass ratios unless substepped..
- **Small steps (substepping, TGS)** (2019): Replace n iterations with n substeps of one iteration each. Cost: same constraint work, more integration work. Good: Less stretch, less damping and better stability at the same cost.. Watch out: Collision detection usually runs once per frame, so fast bodies still need care..
- **Soft step (Box2D v3)** (2024): Substeps with soft constraints, then a relax pass and a restitution pass. Cost: 4 substeps by default. Good: Stiff joints and stable stacks without Baumgarte jitter.. Watch out: More stages to understand than plain PGS..

## In VR

A physics hand pulled to a tracked controller is a light body on a heavy driver, and a held object pressed into a wall is a huge impulse. Cap the force the hand joint can apply, keep mass ratios between held objects and hands low, and prefer more substeps over more iterations at 90 or 120 Hz.

## Sources

- [Fast and Simple Physics using Sequential Impulses](https://box2d.org/files/ErinCatto_SequentialImpulses_GDC2006.pdf) (Erin Catto (Blizzard), 2006). The talk that defined the Box2D solver: apply one impulse per constraint, repeat, clamp the accumulated impulse, warm start. Short, and the reasoning for each choice is on the slides.
- [Understanding Constraints](https://box2d.org/files/ErinCatto_UnderstandingConstraints_GDC2014.pdf) (Erin Catto (Blizzard), 2014). Derives constraints from first principles, runs the solver on small examples, and measures convergence against mass ratio: the source of the rule that heavy-on-light needs far more iterations.
- [Solver2D](https://box2d.org/posts/2024/02/solver2d/) (Erin Catto, 2024). Eight solvers (PGS, soft step, TGS, XPBD) run on the same scenes, with what each one gets right and wrong. The best single comparison of the options, and it explains why Box2D v3 moved to substeps.
- [Position Based Dynamics](https://matthias-research.github.io/pages/publications/posBasedDyn.pdf) (Matthias Muller, Bruno Heidelberger, Marcus Hennix, John Ratcliff, 2007). The method: predict positions, project constraints, derive velocities from the displacement. Covers distance, bending, collision and volume constraints for cloth and soft bodies.
- [XPBD: Position-Based Simulation of Compliant Constrained Dynamics](https://matthias-research.github.io/pages/publications/XPBD.pdf) (Miles Macklin, Matthias Muller, Nuttapong Chentanez, 2016). Removes the dependence of PBD stiffness on step and iteration count by adding a compliance term. The update fits in a few lines and gives constraint forces as a side effect.
- [Small Steps in Physics Simulation](https://mmacklin.com/smallsteps.pdf) (Miles Macklin, Kier Storey, Michelle Lu, Pierre Terdiman, Nuttapong Chentanez, Stefan Jeschke, Matthias Muller, 2019). Shows that n substeps with one iteration each beat one step with n iterations at the same cost, with cloth and rigid body figures you can compare at a glance.
- [Ten Minute Physics (XPBD, cloth and rigid body tutorials)](https://matthias-research.github.io/pages/tenMinutePhysics/index.html) (Matthias Muller, 2022). Short videos with runnable JavaScript for each step: tutorial 09 introduces XPBD, 14 builds a stable cloth, 22 a rigid body simulator with position-based dynamics.
- [Detailed Rigid Body Simulation with Extended Position Based Dynamics](https://matthias-research.github.io/pages/publications/PBDBodies.pdf) (Matthias Muller, Miles Macklin, Nuttapong Chentanez, Stefan Jeschke, Tae-Yong Kim, 2020). Everything needed for a full rigid body solver on substeps: contacts, joints, friction and soft-body interaction, with the pseudocode.
- [Box2D v3 solver.c: warm start, solve, relax, restitution](https://github.com/erincatto/box2d/blob/main/src/solver.c) (Erin Catto, 2024). A shipping substep solver: the stage order inside each substep and how contact and joint constraints are walked color by color.
- [Game Engine Architecture, 3rd ed.](https://www.gameenginebook.com/) (Jason Gregory (Naughty Dog), 2018, Ch. 13 Collision and Rigid Body Dynamics). Where constraints and the solver sit in the whole engine, from contact points to joints.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/constraint-solvers

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
