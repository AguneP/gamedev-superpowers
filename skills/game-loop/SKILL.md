---
name: game-loop
description: "Game loops and time: delta time, fixed timestep, interpolation, frame budget, time slicing, timers and cooldowns, Update vs FixedUpdate and moving Rigidbodies from code. Use when a game feels or plays differently on another machine, laptop, monitor or frame rate, or when bodies pushed from code jitter, vibrate or end up inside walls. Use it for small changes too: the lessons list starting values and engine traps."
---

# Game loop & time

Frame pacing, fixed steps and distributing work across frames.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". Runnable recipes: [feel](../game-verify/feel.md), [determinism](../game-verify/determinism.md); per engine: [godot](../game-verify/godot.md), [unity](../game-verify/unity.md), [unreal](../game-verify/unreal.md), [web](../game-verify/web.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Delta time](lessons/delta-time.md) (dt, deltaTime, frame-rate independent, framerate independence, movement speed differs on fast monitors, time step) | the game feels different on another computer or refresh rate; game runs faster on faster machines; smoothing/follow speed changes with frame rate |
| [Fixed timestep](lessons/fixed-timestep.md) (fixed update, FixedUpdate, physics step, physics tick, timestep, accumulator) | pushing a physics body makes it vibrate or overlap a wall; physics behaves differently at different frame rates; jumps reach different heights |
| [Frame budget](lessons/frame-budget.md) (frame time, ms per frame, 60 fps budget, 16.6 ms, stat unit, stat unitgraph) | frame rate drops but you don't know why; optimizing something didn't help; CPU and GPU both look busy |
| [Time slicing](lessons/time-slicing.md) (amortize, amortized update, stagger updates, round robin updates, work spreading, update intervals) | spikes when many AI agents think on the same frame; pathfinding requests cause hitches; cost scales with agent count |
