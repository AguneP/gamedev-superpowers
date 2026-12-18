---
name: game-history
description: "History of game techniques: the first video games, arcade boards, racing the beam, tiles and sprites, raycasting and console generations. Use when explaining where a technique came from or how old hardware drew a frame. Not for building a retro-style game under hardware limits (use game-retro)."
---

# Origins of video games

Where games came from: lab experiments, hardwired arcade boards, tiny consoles and the jump to 3D, and how each limit shaped design.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". Runnable recipes: [godot](../game-verify/godot.md), [unity](../game-verify/unity.md), [unreal](../game-verify/unreal.md), [web](../game-verify/web.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson. Not for building a retro-style game under hardware limits (use game-retro).

## Lessons

| Lesson | Read it when |
| --- | --- |
| [The first video games (1952–1962)](lessons/first-video-games.md) (Tennis for Two, Spacewar!, OXO, oscilloscope game, William Higinbotham, Steve Russell) | Games began as physics simulations on laboratory equipment |
| [Arcades and hardwired games (1971–1978)](lessons/arcade-hardware.md) (Pong, Atari Pong, Computer Space, Space Invaders, Breakout, discrete logic) | Rallies repeat the same bounce; Player can't aim the ball |
| [Racing the beam (1977)](lessons/racing-the-beam.md) (Atari 2600, Atari VCS, TIA, scanline rendering, CRT beam, vertical blank) | Screen tearing; Horizontal line where two frames meet |
| [Tiles and sprites (1980s)](lessons/tiles-and-sprites.md) (NES, PPU, tilemap, hardware sprites, sprite limit, background tiles) | Sprites flicker when many share a row; Sprites vanish on crowded lines |
| [Raycasting: 3D from a 2D map (1992)](lessons/raycast-rendering.md) (Wolfenstein 3D, DDA algorithm, digital differential analyzer, ray casting engine, pseudo 3D, 2.5D) | Walls bend outward at the screen edges; Fisheye walls |
| [From bytes to gigabytes](lessons/hardware-generations.md) (console history, memory growth, console generations, Moore's law games, Atari to PS5, RAM history) | Console memory grew about 134 million times between 1977 and 2020 |
