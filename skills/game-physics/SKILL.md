---
name: game-physics
description: "MUST read before writing or changing game code for: physics, rigidbody, springs, ropes, joints, ragdoll, vehicles, cloth. Do not skip because the task looks simple or familiar; default code misses what this holds. Read before writing a physics simulation or moving physics bodies: integrators, springs, ropes, chains, cloth, joints, ragdolls, stacking, vehicles, in any engine (Godot, Unity, Unreal, three.js, custom), even when the request looks simple. Also when objects explode, jitter, gain energy, sink, stretch or vibrate."
---

# Physics engines

How a physics step works inside: integrators, constraints and solvers, and why simulations explode, jitter or stretch.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user names a fix ("add pooling", "bump the iterations"), compare it with the lesson's "When not to use it" section first. When it fits, build it. When a smaller change fixes the real cause, say so, make that change and offer their fix as a next step. If the user states a goal or a target instead ("5000 units on screen", "make the water look real"), build what that target needs now. Don't stop at the first step to ask for numbers you can work out from the code.

When you reply, pass on what the lesson gave you:
- the technique you used and where it comes from: a shipped game, talk or paper from its "Shipped games" or "Sources" sections, named correctly;
- what it costs in this project: draw calls, milliseconds, memory or extra passes;
- how to check it: the specific measurement or debug view from "Check that it worked", not only "run it and see".

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Numerical integration](lessons/integrators.md) (Euler integration, semi-implicit Euler, symplectic Euler, Verlet, velocity Verlet, RK4) | a spring or pendulum swings higher every cycle; objects gain energy and fly apart; an orbit spirals outward |
| [Constraints and solvers](lessons/constraint-solvers.md) (PBD, XPBD, position based dynamics, sequential impulses, Gauss-Seidel, substepping) | ropes or chains stretch like rubber; stacked boxes jitter or slowly sink; joints drift apart or separate under load |
