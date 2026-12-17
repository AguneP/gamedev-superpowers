---
name: game-loop
description: "Use when writing a game loop, timers or physics steps, or when speed depends on frame rate, motion jitters or frames spike."
---

# Game loop & time

Frame pacing, fixed steps and distributing work across frames.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Delta time](lessons/delta-time.md) (dt, deltaTime, frame-rate independent, framerate independence, movement speed differs on fast monitors, time step) | game runs faster on faster machines; smoothing/follow speed changes with frame rate; objects teleport after a hitch |
| [Fixed timestep](lessons/fixed-timestep.md) (fixed update, FixedUpdate, physics step, physics tick, timestep, accumulator) | physics behaves differently at different frame rates; jumps reach different heights; objects jitter relative to the camera |
| [Frame budget](lessons/frame-budget.md) (frame time, ms per frame, 60 fps budget, 16.6 ms, stat unit, stat unitgraph) | frame rate drops but you don't know why; optimizing something didn't help; CPU and GPU both look busy |
| [Time slicing](lessons/time-slicing.md) (amortize, amortized update, stagger updates, round robin updates, work spreading, update intervals) | spikes when many AI agents think on the same frame; pathfinding requests cause hitches; cost scales with agent count |
