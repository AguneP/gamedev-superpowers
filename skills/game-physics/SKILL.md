---
name: game-physics
description: "MUST read before simulating game physics, rigid bodies, springs, ropes, joints, ragdolls, vehicles, stacks or cloth. For vibrating contacts or a character pushing through walls, read game-loop's fixed timestep lesson first. Also for objects that explode, gain energy, sink or stretch. Use even for simple requests."
---

# Physics engines

How a physics step works inside: integrators, constraints and solvers, and why simulations explode, jitter or stretch.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Numerical integration](lessons/integrators.md) (Euler integration, semi-implicit Euler, symplectic Euler, Verlet, velocity Verlet, RK4) | a spring or pendulum swings higher every cycle; objects gain energy and fly apart; an orbit spirals outward |
| [Constraints and solvers](lessons/constraint-solvers.md) (PBD, XPBD, position based dynamics, sequential impulses, Gauss-Seidel, substepping) | ropes or chains stretch like rubber; stacked boxes jitter or slowly sink; joints drift apart or separate under load |
