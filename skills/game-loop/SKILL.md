---
name: game-loop
description: "Use when writing a game loop, timers or physics steps, or when speed depends on frame rate, motion jitters or frames spike."
---

# Game loop & time

Frame pacing, fixed steps and distributing work across frames.

Find the closest match below and read that lesson. Each one has an implementation spec with starting values, notes for Unity, Unreal and Godot, common mistakes and sources.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

| Lesson | Read it when |
| --- | --- |
| [Delta time](lessons/delta-time.md) | game runs faster on faster machines; smoothing/follow speed changes with frame rate; objects teleport after a hitch |
| [Fixed timestep](lessons/fixed-timestep.md) | physics behaves differently at different frame rates; jumps reach different heights; objects jitter relative to the camera |
| [Frame budget](lessons/frame-budget.md) | frame rate drops but you don't know why; optimizing something didn't help; CPU and GPU both look busy |
| [Time slicing](lessons/time-slicing.md) | spikes when many AI agents think on the same frame; pathfinding requests cause hitches; cost scales with agent count |
