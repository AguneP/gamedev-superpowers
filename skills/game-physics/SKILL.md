---
name: game-physics
description: "Physics simulation: integrators and constraint solvers for rigid bodies, springs, ropes, joints, stacks, ragdolls, vehicles and cloth. Use when simulated objects explode, gain energy, sink, stretch or wobble, or before tuning solver settings. Use it for small changes too: the lessons list starting values and engine traps. Not for fast objects passing through walls (use game-collision) or bodies pushed from code that vibrate (use game-loop)."
---

# Physics engines

From one spinning crate to sleeping islands, stable stacks, cloth and deformable bodies.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [determinism](../game-verify/determinism.md); per engine: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson. Not for fast objects passing through walls (use game-collision) or bodies pushed from code that vibrate (use game-loop).

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Rigid bodies and impulses](lessons/rigid-bodies.md) (center of mass, moment of inertia, angular impulse) | A puck spins when struck above center; A hard kick at the corner moves a crate without spinning it |
| [Friction and restitution](lessons/friction-restitution.md) (Coulomb friction, coefficient of restitution, contact impulse) | A block with restitution 0.5 rebounds a quarter of its drop height; A resting ball keeps bouncing a few millimeters off the floor |
| [Numerical integration](lessons/integrators.md) (Euler integration, semi-implicit Euler, symplectic Euler, Verlet, velocity Verlet, RK4) | a spring or pendulum swings higher every cycle; objects gain energy and fly apart; an orbit spirals outward |
| [Joints and limits](lessons/physics-joints.md) (hinge, revolute joint, joint anchor) | A door jumps when physics starts despite zero gravity; A hanging sign swings through its angular stop |
| [Constraints and solvers](lessons/constraint-solvers.md) (PBD, XPBD, position based dynamics, sequential impulses, Gauss-Seidel, substepping) | ropes or chains stretch like rubber; stacked boxes jitter or slowly sink; joints drift apart or separate under load |
| [Sleeping and simulation islands](lessons/simulation-islands.md) (sleep threshold, wake propagation, island graph) | Every pile wakes when one crate lands anywhere on a static floor; A pendulum freezes at the top of its arc |
| [Stable stacks and warm starting](lessons/stacking-stability.md) (warm start, sequential impulses, contact cache) | A cached floor impulse launches a stack after the top crate is removed; The lowest box sinks further as the pile grows |
| [Position-based dynamics and XPBD](lessons/position-based-dynamics.md) (PBD, XPBD, compliance, Lagrange multiplier) | An isolated XPBD spring still stiffens on every extra pass; A rope gets stiffer when physics frequency doubles |
| [Cloth as a constraint mesh](lessons/cloth-simulation.md) (stretch constraints, shear constraints, bending) | A flag collapses sideways although every horizontal and vertical thread is the right length; A diagonal pull turns a square patch of cloth into a diamond |
| [Soft bodies and volume](lessons/soft-bodies.md) (volume preservation, signed area, tetrahedral mesh) | A blob’s total area is correct but a few triangles flip under the pointer; A jelly character loses volume under compression |
