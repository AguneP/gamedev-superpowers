# Numerical integration

Also called: Euler integration, semi-implicit Euler, symplectic Euler, Verlet, velocity Verlet, RK4, Runge-Kutta, explicit Euler, physics instability, energy gain, springs explode, custom_integrator.

A physics engine knows where a body is and how fast it moves, and it has to guess where the body will be one step later. The integrator is that guess. Explicit Euler moves the body with the old velocity, then updates the velocity. On a spring it adds a little energy every step, so the swing grows until the scene flies apart. Semi-implicit (symplectic) Euler swaps two lines: update the velocity first, then move with the new one. It costs the same, yet the energy only wobbles around the true value and never grows. Box2D does exactly this. Verlet stores the previous position instead of a velocity, is just as stable, and makes constraints easy. RK4 is far more accurate per step, but it needs four force evaluations, does not conserve energy and is awkward once contacts appear. Games rarely need accuracy. They need a method that stays calm at a long step, and a step that never changes. Pair semi-implicit Euler with a fixed timestep and the same inputs give the same motion. At one swing per second and 60 steps per second, explicit Euler multiplies the energy by about 690 in 10 seconds. Once the step is a large fraction of the swing period, even the good methods go wrong.

**Read first** [Integration Basics](https://gafferongames.com/post/integration_basics/) by Glenn Fiedler (Gaffer On Games). The shortest path from F = ma to working code: explicit Euler, semi-implicit Euler and RK4 on the same spring, with the energy gain and the phase drift visible in the plots.

## When to use it

Look at the integrator when something gains energy: a spring that swings higher each cycle, an orbit that spirals out, a pendulum that never settles, or a stiff joint that explodes when the step gets longer. Write your own step for rope, cloth, hair and orbit toys (semi-implicit Euler or Verlet), for projectiles with a closed form, and for deterministic simulations where you must control every operation. Do not replace the integrator inside a physics engine to fix jitter or tunneling. Those come from contacts and from the step size, and RK4 will not cure them.

## When not to use it

Do not write your own integrator, or try to swap the engine's, for ordinary rigid bodies. Unity, Unreal, Godot, Box2D and Jolt already use a semi-implicit scheme at a fixed step, and the bugs players see (tunneling, jitter, stacking) come from contacts and the step, not from the integrator. Write your own for ropes, cloth, hair and other Verlet effects, for deterministic or rollback simulation where you must control every operation, and for projectiles that have an exact formula. If a stiff spring explodes, lower the stiffness or the step before changing the method, and never use explicit Euler for springs.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Build an integrator test bench: a unit mass on a spring (x'' = -w^2 x, w = 2*pi rad/s, x0 = 1, v0 = 0) stepped at dt = 1/60 for 10 s. Put four step functions behind one interface: explicit Euler, semi-implicit Euler (v += a*dt; x += v*dt), velocity Verlet and RK4. Log the energy 0.5*v^2 + 0.5*w^2*x^2 after every step and print the final drift and the worst drift per method. Make the rate a parameter and rerun at 120, 60, 30 and 15 Hz. Then use semi-implicit Euler in the game's own step, driven by a fixed-timestep loop, and keep the energy check as a unit test. Add a debug overlay that plots energy over time.

- **Unity:** PhysX steps at Time.fixedDeltaTime (Project Settings > Time > Fixed Timestep, default 0.02 s = 50 Hz), and you cannot swap its integrator. To run your own, make the body kinematic and move it with Rigidbody.MovePosition from FixedUpdate, or set Physics.simulationMode to Script and call Physics.Simulate(dt) yourself. Set Rigidbody.interpolation = Interpolate on anything the camera follows.
- **Unreal:** Chaos steps with the game tick, or with fixed sub-steps when Project Settings > Physics > Simulation > Substepping is on (Max Substep Delta Time, Max Substeps), or at a true fixed rate with Tick Physics Async and its Async Fixed Time Step Size. The integrator is not replaceable. For your own integration, move a kinematic body from the physics-thread custom-physics callback (FBodyInstance::AddCustomPhysics) so it runs once per sub-step.
- **Godot:** Physics runs in _physics_process at physics/common/physics_ticks_per_second (default 60). A RigidBody2D or RigidBody3D with custom_integrator = true skips the built-in integration, and _integrate_forces(state) lets you write velocity and transform yourself. Jolt has been available as a built-in 3D engine since 4.4; GodotPhysics3D and Jolt both step at the project rate.

## Symptoms

- a spring or pendulum swings higher every cycle
- objects gain energy and fly apart
- an orbit spirals outward
- the simulation explodes when i make a spring stiffer
- motion changes when i change the physics rate

## Mistakes to avoid

Updating the position before the velocity, which is explicit Euler and quietly adds energy. Using a variable delta time, so the same input gives different motion on different machines and a fixed spring can pass its stability limit on a slow frame. Reaching for RK4 because it is more accurate, then finding that it loses energy at long steps and costs four force evaluations per body. Judging the energy by one instant, when semi-implicit Euler's energy wobbles within every swing and has to be averaged over a swing. Adding damping to hide an explosion instead of lowering the stiffness or the step. Mixing a Verlet particle's position-only state with code that writes velocities, so the two disagree.

## Check that it worked

Simulate an undamped spring (period 1 s, x0 = 1) for 10 s at 60 Hz and log E = 0.5*v^2 + 0.5*k*x^2. Semi-implicit Euler should end within 1% of the starting energy and never wobble more than about 6%; velocity Verlet and RK4 should stay within 0.3%; explicit Euler ends near 700 times the start, which is the failing case to keep as a regression test. Then rerun at 120, 60, 30 and 15 Hz and plot the final drift against the step, and compare the position after 10 s at two physics rates against the exact cosine.

## Variants

The methods below, oldest first. All of them read the same forces; they differ in what they do with them.

- **Explicit (forward) Euler** (1768): Move with the old velocity, then update the velocity. Cost: 1 force evaluation per step. Good: Simplest possible code.. Watch out: Adds energy every step; unstable for springs at any step size..
- **Verlet / velocity Verlet** (1967): Derive velocity from the last two positions, or average the old and new acceleration. Cost: 1 force evaluation per step. Good: Second order, symplectic, and constraints become position projections.. Watch out: Velocity is implied, so velocity-based friction and damping need care..
- **Semi-implicit (symplectic) Euler** (1950s): Update velocity first, then move with the new velocity. Cost: 1 force evaluation per step. Good: Energy wobbles but does not grow; the default of game engines.. Watch out: First order, so orbits and swings drift out of phase..
- **Runge-Kutta 4 (RK4)** (1901): Sample the forces four times across the step and blend them. Cost: 4 force evaluations per step. Good: Very accurate at small steps on smooth motion.. Watch out: Slowly loses energy, costs four times as much, and does not mix well with contacts..
- **Implicit (backward) Euler** (1990s in graphics): Solve for the state at the end of the step, using forces evaluated there. Cost: a linear solve per step. Good: Stable at any step, so it suits very stiff cloth.. Watch out: Damps motion heavily and needs a solver, so it is rare in rigid body engines..

## In VR

A physics hand pulled toward a tracked controller by a stiff spring is the stress test from this lesson: it explodes when the step is long relative to the spring. Step physics at the headset rate (90 or 120 Hz) or soften the spring, and keep interpolation on for rendering.

## Sources

- [Integration Basics](https://gafferongames.com/post/integration_basics/) (Glenn Fiedler (Gaffer On Games), 2004). The shortest path from F = ma to working code: explicit Euler, semi-implicit Euler and RK4 on the same spring, with the energy gain and the phase drift visible in the plots.
- [Advanced Character Physics](https://www.cs.cmu.edu/afs/cs/academic/class/15462-s13/www/lec_slides/Jakobsen.pdf) (Thomas Jakobsen (IO Interactive), 2001). The Hitman paper that made Verlet integration the default for ropes, cloth and ragdolls: position-only state, velocity implied by the last position, and a stability argument that needs no mathematics.
- [Numerical Methods](https://box2d.org/files/ErinCatto_NumericalMethods_GDC2015.pdf) (Erin Catto (Blizzard), 2015). The Box2D author compares explicit, implicit and semi-implicit Euler with eigenvalue plots, shows where each goes unstable, and explains why semi-implicit Euler is the cheap, stable default.
- [Physically Based Modeling: Principles and Practice, Differential Equation Basics](https://www.cs.cmu.edu/~baraff/sigcourse/notesb.pdf) (Andrew Witkin and David Baraff, 1997). The classic course notes on how a physical system becomes a differential equation, Euler's method and why the step size matters. The companion chapter on implicit methods covers what to do for very stiff systems.
- [Geometric numerical integration illustrated by the Stormer-Verlet method](https://doi.org/10.1017/S0962492902000144) (Ernst Hairer, Christian Lubich, Gerhard Wanner, 2003). The mathematics behind 'energy only wobbles': symplectic methods keep a nearby energy exactly, so errors do not accumulate. Read the introduction, skip the proofs.
- [Floating Point Determinism](https://gafferongames.com/post/floating_point_determinism/) (Glenn Fiedler (Gaffer On Games), 2010). What decides whether a fixed step and a clean integrator give the same result on two machines: compilers, instruction sets and operation order. Read it before promising determinism.
- [Box2D documentation: Simulation](https://box2d.org/documentation/md_simulation.html) (Erin Catto, 2024). States the engine's contract: a fixed time step (1/60 s or smaller, 4 sub-steps), why damping depends on the step at large values, and what sub-stepping buys.
- [Box2D v3 solver.c: integrate velocities, then positions](https://github.com/erincatto/box2d/blob/main/src/solver.c) (Erin Catto, 2024). A shipping engine's loop: b2IntegrateVelocitiesTask applies gravity and damping first, b2IntegratePositionsTask then moves bodies with the new velocity.
- [Game Engine Architecture, 3rd ed.](https://www.gameenginebook.com/) (Jason Gregory (Naughty Dog), 2018, Ch. 13 Collision and Rigid Body Dynamics). Places the integrator inside a full engine: the rigid body step, why the step is fixed and what the engine does when it cannot keep up.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/integrators

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
