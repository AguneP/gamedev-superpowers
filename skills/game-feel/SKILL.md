---
name: game-feel
description: "Use when writing or tuning player movement, jumps, cameras, hits or screen shake. Also when controls feel stiff, floaty, unfair or unresponsive."
---

# Game feel

The small timing tricks that make controls feel responsive and hits feel heavy.

Find the closest match below and read that lesson. Each one says when the technique fits and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Acceleration and friction](lessons/acceleration-and-friction.md) | movement feels icy; movement feels robotic or too twitchy; turning around is sluggish |
| [Easing](lessons/easing.md) | UI motion feels mechanical; tweens start or stop abruptly; overshoot looks wrong |
| [Coyote time](lessons/coyote-time.md) | players say 'I pressed jump!' at ledges; jumps at the end of platforms get eaten |
| [Input buffering](lessons/input-buffering.md) | inputs pressed slightly early are ignored; combos drop; game feels unresponsive while landing or recovering |
| [Camera deadzone](lessons/camera-deadzone.md) | camera jitters with every small movement; player can't see ahead in the direction of travel |
| [Hit stop](lessons/hit-stop.md) | hits feel weightless; players can't tell whether an attack connected; combat feels floaty |
| [Screen shake](lessons/screen-shake.md) | shake feels jittery or cheap; many small hits make constant noise; shake is not frame-rate independent |
| [Invincibility frames](lessons/invincibility-frames.md) | player dies instantly from overlapping hits; damage ticks every frame while touching an enemy |
