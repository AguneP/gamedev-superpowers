# XPBD rigid bodies

Also called: XPBD, position based dynamics, rigid body, generalized inverse mass, quaternion update, compliance, substeps.

Correct positions and rotations, then read the velocity back. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/xpbd-rigid-bodies/

## Symptoms

- marble falls through a curved track at speed
- joints pull apart instead of together in my position-based solver
- heavy boxes stop sliding sooner than light ones
- sliding boxes stop instantly
- far from the origin objects stop moving or float

## Use it when

Your own simulation where rigid bodies must couple tightly with ropes, cloth or soft parts that already use position-based dynamics, or where contacts slide over curved shapes at speed. For an ordinary game in Unity, Unreal or Godot, use the built-in engine.

## Not when

Do not build it to replace a working engine for stacks of boxes. Avoid it where the target cannot afford many substeps or double precision, and where tall resting piles are the main content.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- substeps: accuracy, high frequency motion and cost
- compliance: joint and contact softness
- static and dynamic friction coefficients
- restitution cutoff: resting jitter
- added physical damping: vibrations substeps no longer damp
- floating point precision: small corrections far from the origin
- contact recomputation per substep: curved surfaces
- constraint order: how error travels through a chain

## Targets and checks

Slide a 1 kg and a 10 kg box at 5 m/s with friction 0.5 and gravity 9.81: both must stop after about 2.55 m. After one projection of any joint the error must be smaller than before. Hang boxes on distance joints of compliance 0.01 m/N: stretch must equal compliance times weight at any substep count. Stack 10 boxes for 30 s and log peak speed to catch creeping jitter. Runnable recipes: [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Implement a substepped XPBD rigid body solver with one position pass per substep. Collect candidate pairs once per frame with bounds expanded by 2 * frame dt * body speed; test actual contact each substep. Predict x and q (including the gyroscopic term w x Iw), project constraints, derive v = dx/h and w = 2*dq.xyz/h with the sign of dq.w, then a velocity pass. For a positional correction C (error of point 1 relative to point 2): c = |C|, n = C/c, g_i = 1/m_i + (r_i x n)^T I_i^-1 (r_i x n), dl = (-c - a*l)/(g1 + g2 + a) with a = compliance/h^2, p = dl*n, x1 += p/m1, x2 -= p/m2, q1 += 0.5*[I1^-1 (r1 x p), 0] q1, q2 -= the same for body 2. Clear l each substep. Contact: d = dot(p1 - p2, n) with n from body 1 to 2, act only if d > 0, C = d*n, compliance 0; force = l/h^2. Static friction: apply the tangential relative displacement only if the resulting tangential multiplier stays within mu_s times the normal one in magnitude. Velocity pass: dynamic friction dv = -vt/|vt| * min(h*mu_d*|fn|*(g1+g2), |vt|), then impulse p = dv/(g1+g2); restitution dv = n*(-vn + min(-e*vn_before, 0)) with e = 0 when |vn| <= 2*|g|*h.

- **Unity:** The built-in physics is a velocity solver, not this. Write it in a Burst job over your own body arrays, and keep the engine for everything else.
- **Unreal:** Chaos is the built-in solver. A custom XPBD island means simulating outside it and driving kinematic components with the result.
- **Godot:** A custom solver in GDScript suits a few bodies; hundreds need a native GDExtension. SoftBody3D with Jolt already uses XPBD for soft bodies.

## Traps

Gating static friction on the stored tangential multiplier, which is zero on the first pass, so every sliding body stops dead: test the multiplier the correction would produce, comparing magnitudes against the friction coefficient times the normal one. Applying restitution to tiny speeds, so resting bodies buzz: the paper turns it off below twice the speed gravity adds in a substep. Keeping the positional velocity after an impact, which is just the penetration depth over h. Reading velocity from large world positions in single precision.

## Check signs and units

Two lines of the paper, in the copy on the author's site, do not survive a unit test. The correction above moves body 1 against C, so C must be the error of body 1 relative to body 2, as it is for contacts. The joint section defines the offset as r2 minus r1 and the hinge error as a1 cross a2, which push bodies further out of line: use r1 minus r2 and a2 cross a1. And the dynamic friction change, h times the coefficient times the normal force, is an impulse: multiply it by g1 + g2 before limiting it to the sliding speed, or a 10 kg box stops ten times sooner than a 1 kg box.

## In VR

Drive a held body through a compliant constraint, cap the force read from its multiplier, and substep the tracked hand's motion.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Detailed Rigid Body Simulation with Extended Position Based Dynamics](https://matthias-research.github.io/pages/publications/PBDBodies.pdf) (Matthias Muller, Miles Macklin, Nuttapong Chentanez, Stefan Jeschke, Tae-Yong Kim, 2020). The full solver: rigid updates, joints, limits, contacts and the velocity pass. Start here, with the sign and unit checks in this lesson.
- [XPBD: Position-Based Simulation of Compliant Constrained Dynamics](https://matthias-research.github.io/pages/publications/XPBD.pdf) (Miles Macklin, Matthias Muller, Nuttapong Chentanez, 2016). Compliance and the multiplier update the rigid version builds on.
- [Small Steps in Physics Simulation](https://mmacklin.com/smallsteps.pdf) (Miles Macklin, Kier Storey, Michelle Lu, Pierre Terdiman, Nuttapong Chentanez, Stefan Jeschke, Matthias Müller, 2019). Why one iteration over many substeps.
- [Solver2D](https://box2d.org/posts/2024/02/solver2d/) (Erin Catto, 2024). An independent implementation compared with impulse solvers, with its friction and precision problems.
- [Ten Minute Physics](https://matthias-research.github.io/pages/tenMinutePhysics/index.html) (Matthias Muller, 2022). Short tutorials with runnable code, including a position-based rigid body simulator.
- [Position Based Dynamics](https://matthias-research.github.io/pages/publications/posBasedDyn.pdf) (Matthias Müller, Bruno Heidelberger, Marcus Hennix, John Ratcliff, 2006). The particle method being extended: predict, project, derive velocity.
