---
name: game-loop
description: "Game loops and time: delta time, fixed timestep, interpolation, frame budget, time slicing, timers and cooldowns, Update vs FixedUpdate and moving Rigidbodies from code. Use when a game feels or plays differently on another machine, laptop, monitor or frame rate, or when bodies pushed from code jitter, vibrate or end up inside walls. Use it for small changes too: the lessons list starting values and engine traps."
---

# Game loop & time

Follow a button press through simulation, rendering and display. Measure pacing, latency and replay drift.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [feel](../game-verify/feel.md), [determinism](../game-verify/determinism.md); per engine: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [What happens in a frame?](lessons/anatomy-of-a-frame.md) (input sampling, game loop, refresh interval) | Adding a spectator view doubles movement; A second viewport spends jump twice |
| [Delta time](lessons/delta-time.md) (dt, deltaTime, frame-rate independent, framerate independence, movement speed differs on fast monitors, time step) | the game feels different on another computer or refresh rate; game runs faster on faster machines; smoothing/follow speed changes with frame rate |
| [Frame budget](lessons/frame-budget.md) (frame time, ms per frame, 60 fps budget, 16.6 ms, stat unit, stat unitgraph) | frame rate drops but you don't know why; optimizing something didn't help; CPU and GPU both look busy |
| [Fixed timestep](lessons/fixed-timestep.md) (fixed update, FixedUpdate, physics step, physics tick, timestep, accumulator) | pushing a physics body makes it vibrate or overlap a wall; physics behaves differently at different frame rates; jumps reach different heights |
| [Rendering between physics ticks](lessons/physics-interpolation.md) (render interpolation, accumulator alpha, teleport reset) | A portal leaves a one-frame streak across the level; The camera judders at physics frequency even at 144 fps |
| [Time slicing](lessons/time-slicing.md) (amortize, amortized update, stagger updates, round robin updates, work spreading, update intervals) | spikes when many AI agents think on the same frame; pathfinding requests cause hitches; cost scales with agent count |
| [Frame pacing and present modes](lessons/frame-pacing.md) (VSync, FIFO, mailbox, swapchain) | Three frames finish before the next refresh; The camera tears during fast pans with VSync disabled |
| [From click to photon](lessons/input-latency.md) (NVIDIA Reflex, click to photon, render queue) | A queue limiter saves 15 ms in click-to-flash tests at unchanged FPS; Aim lags behind the mouse when the GPU queue fills |
| [Deterministic simulation](lessons/simulation-determinism.md) (state hash, replay divergence, stable ordering) | A replay diverges only when jobs complete in reverse order; A replay awards a pickup to the wrong player on another CPU |
