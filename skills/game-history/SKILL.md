---
name: game-history
description: "Read when building a retro-style game, emulating old hardware, or explaining where a game technique came from: arcade boards, scanline rendering, tiles and sprites, raycasting and console generations."
---

# Origins of video games

Where games came from: lab experiments, hardwired arcade boards, tiny consoles and the jump to 3D, and how each limit shaped design.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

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
