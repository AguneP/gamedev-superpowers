---
name: game-history
description: "Use when building a retro-style game, emulating old hardware limits, or explaining where a game technique came from. Covers arcade boards, scanline rendering, tiles and sprites, raycasting and console generations."
---

# Origins of video games

Where games came from: lab experiments, hardwired arcade boards, tiny consoles and the jump to 3D, and how each limit shaped design.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [The first video games (1952–1962)](lessons/first-video-games.md) (Tennis for Two, Spacewar!, OXO, oscilloscope game, William Higinbotham, Steve Russell) |  |
| [Arcades and hardwired games (1971–1978)](lessons/arcade-hardware.md) (Pong, Atari Pong, Computer Space, Space Invaders, Breakout, discrete logic) | Rallies repeat the same bounce; Player can't aim the ball |
| [Racing the beam (1977)](lessons/racing-the-beam.md) (Atari 2600, Atari VCS, TIA, scanline rendering, CRT beam, vertical blank) | Screen tearing; Horizontal line where two frames meet |
| [Tiles and sprites (1980s)](lessons/tiles-and-sprites.md) (NES, PPU, tilemap, hardware sprites, sprite limit, background tiles) | Sprites flicker when many share a row; Sprites vanish on crowded lines |
| [Raycasting: 3D from a 2D map (1992)](lessons/raycast-rendering.md) (Wolfenstein 3D, DDA algorithm, digital differential analyzer, ray casting engine, pseudo 3D, 2.5D) | Walls bend outward at the screen edges; Fisheye walls |
| [From bytes to gigabytes](lessons/hardware-generations.md) (console history, memory growth, console generations, Moore's law games, Atari to PS5, RAM history) |  |
