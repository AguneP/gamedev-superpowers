---
name: game-physics
description: "Use when writing or debugging a physics simulation: integrators, springs, ropes, chains, cloth, joints, stacking and constraint solvers. Also when objects explode, jitter, gain energy, sink or stretch."
---

# Physics engines

How a physics step works inside: integrators, constraints and solvers, and why simulations explode, jitter or stretch.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Numerical integration](lessons/integrators.md) (Euler integration, semi-implicit Euler, symplectic Euler, Verlet, velocity Verlet, RK4) | a spring or pendulum swings higher every cycle; objects gain energy and fly apart; an orbit spirals outward |
| [Constraints and solvers](lessons/constraint-solvers.md) (PBD, XPBD, position based dynamics, sequential impulses, Gauss-Seidel, substepping) | ropes or chains stretch like rubber; stacked boxes jitter or slowly sink; joints drift apart or separate under load |
