---
name: game-physics
description: "Physics simulation: integrators and constraint solvers for rigid bodies, springs, ropes, joints, stacks, ragdolls, vehicles and cloth. Use when simulated objects explode, gain energy, sink, stretch or wobble, or before tuning solver settings. Use it for small changes too: the lessons list starting values and engine traps. Not for fast objects passing through walls (use game-collision) or bodies pushed from code that vibrate (use game-loop)."
---

# Physics engines

How a physics step works inside: integrators, constraints and solvers, and why simulations explode, jitter or stretch.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". Runnable recipes: [determinism](../game-verify/determinism.md); per engine: [godot](../game-verify/godot.md), [unity](../game-verify/unity.md), [unreal](../game-verify/unreal.md), [web](../game-verify/web.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson. Not for fast objects passing through walls (use game-collision) or bodies pushed from code that vibrate (use game-loop).

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Numerical integration](lessons/integrators.md) (Euler integration, semi-implicit Euler, symplectic Euler, Verlet, velocity Verlet, RK4) | a spring or pendulum swings higher every cycle; objects gain energy and fly apart; an orbit spirals outward |
| [Constraints and solvers](lessons/constraint-solvers.md) (PBD, XPBD, position based dynamics, sequential impulses, Gauss-Seidel, substepping) | ropes or chains stretch like rubber; stacked boxes jitter or slowly sink; joints drift apart or separate under load |
