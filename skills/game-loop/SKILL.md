---
name: game-loop
description: "MUST read before fixing a game that feels different on another machine, laptop, monitor or frame rate, or when pushing physics bodies causes jitter, vibration or wall penetration. Covers Rigidbody movement, Update vs FixedUpdate, delta time, game loops, timers, cooldowns, interpolation and frame pacing. Use even for simple requests."
---

# Game loop & time

Frame pacing, fixed steps and distributing work across frames.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Delta time](lessons/delta-time.md) (dt, deltaTime, frame-rate independent, framerate independence, movement speed differs on fast monitors, time step) | the game feels different on another computer or refresh rate; game runs faster on faster machines; smoothing/follow speed changes with frame rate |
| [Fixed timestep](lessons/fixed-timestep.md) (fixed update, FixedUpdate, physics step, physics tick, timestep, accumulator) | pushing a physics body makes it vibrate or overlap a wall; physics behaves differently at different frame rates; jumps reach different heights |
| [Frame budget](lessons/frame-budget.md) (frame time, ms per frame, 60 fps budget, 16.6 ms, stat unit, stat unitgraph) | frame rate drops but you don't know why; optimizing something didn't help; CPU and GPU both look busy |
| [Time slicing](lessons/time-slicing.md) (amortize, amortized update, stagger updates, round robin updates, work spreading, update intervals) | spikes when many AI agents think on the same frame; pathfinding requests cause hitches; cost scales with agent count |
