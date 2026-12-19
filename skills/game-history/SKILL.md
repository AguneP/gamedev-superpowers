---
name: game-history
description: "History of game techniques: Tennis for Two, Spacewar!, Pong and arcade boards, racing the beam on the Atari 2600, NES tiles and sprites, Mode 7 and console generations. Use when explaining where a technique came from or how old hardware drew a frame. Not for classic 3D engines such as Wolfenstein, DOOM, Build, Quake or PlayStation (use game-classic-engines). Not for building a retro-style game under hardware limits (use game-retro)."
---

# Origins

Trace a ball on a lab display, aim a hardwired paddle and build a console picture before the TV outruns you.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson. Not for classic 3D engines such as Wolfenstein, DOOM, Build, Quake or PlayStation (use game-classic-engines). Not for building a retro-style game under hardware limits (use game-retro).

## Lessons

| Lesson | Read it when |
| --- | --- |
| [From Tennis for Two to Spacewar!](lessons/first-video-games.md) (Tennis for Two, Spacewar!, OXO, oscilloscope game, William Higinbotham, Steve Russell) | Ball lands short at low update rates; Changing the render rate changes a throw |
| [Spacewar! and selective gravity](lessons/spacewar-gravity.md) (Spacewar!, PDP-1, gravity well, Dan Edwards, selective gravity) | Too many projectiles consume the simulation budget; Some projectiles ignore a gravity field |
| [Pong and the hardwired paddle](lessons/arcade-hardware.md) (Pong, Atari Pong, Computer Space, Space Invaders, Breakout, discrete logic) | Rallies repeat the same bounce; Player can't aim the ball |
| [What fits in a console?](lessons/hardware-generations.md) (console history, memory growth, console generations, Moore's law games, Atari to PS5, RAM history) | A texture pack fits on disk but exceeds the device memory budget |
| [NES tiles and the missing ninth sprite](lessons/tiles-and-sprites.md) (NES, PPU, tilemap, hardware sprites, sprite limit, background tiles) | Sprites flicker when many share a row; Sprites vanish on crowded lines |
| [Mode 7 and the road to the horizon](lessons/mode-7.md) (SNES Mode 7, HDMA, affine background, F-Zero) | A rotated track still looks like a flat map; Road shimmers at the horizon |
| [Racing the Atari 2600 beam](lessons/racing-the-beam.md) (Atari 2600, Atari VCS, TIA, scanline rendering, CRT beam, vertical blank) | A register change splits a scanline; An extra branch makes a row of pixels slip |
