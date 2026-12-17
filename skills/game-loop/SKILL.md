---
name: game-loop
description: "MUST read before writing or changing game code for: game loop, update, delta time, timers, cooldowns, fixed timestep, frame rate. Do not skip because the task looks simple or familiar; default code misses what this holds. Read before writing a game loop, timers, cooldowns, physics steps or anything that moves per frame, in any engine (Godot, Unity, Unreal, three.js, custom), even when the request looks simple. Covers delta time, fixed timesteps with interpolation and frame pacing, the cause of speed that changes with frame rate, jitter and spikes."
---

# Game loop & time

Frame pacing, fixed steps and distributing work across frames.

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
| [Delta time](lessons/delta-time.md) (dt, deltaTime, frame-rate independent, framerate independence, movement speed differs on fast monitors, time step) | game runs faster on faster machines; smoothing/follow speed changes with frame rate; objects teleport after a hitch |
| [Fixed timestep](lessons/fixed-timestep.md) (fixed update, FixedUpdate, physics step, physics tick, timestep, accumulator) | physics behaves differently at different frame rates; jumps reach different heights; objects jitter relative to the camera |
| [Frame budget](lessons/frame-budget.md) (frame time, ms per frame, 60 fps budget, 16.6 ms, stat unit, stat unitgraph) | frame rate drops but you don't know why; optimizing something didn't help; CPU and GPU both look busy |
| [Time slicing](lessons/time-slicing.md) (amortize, amortized update, stagger updates, round robin updates, work spreading, update intervals) | spikes when many AI agents think on the same frame; pathfinding requests cause hitches; cost scales with agent count |
