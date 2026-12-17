---
name: game-feel
description: "Use when writing or tuning player movement, jumps, cameras, hits or screen shake. Also when controls feel stiff, floaty, unfair or unresponsive."
---

# Game feel

The small timing tricks that make controls feel responsive and hits feel heavy.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Acceleration and friction](lessons/acceleration-and-friction.md) (movement smoothing, ground friction, MoveTowards, braking deceleration, momentum, ice sliding) | movement feels icy; movement feels robotic or too twitchy; turning around is sluggish |
| [Easing](lessons/easing.md) (tweening, tween, easing functions, ease in ease out, easeOutCubic, Penner easing) | UI motion feels mechanical; tweens start or stop abruptly; overshoot looks wrong |
| [Coyote time](lessons/coyote-time.md) (coyote jump, ledge forgiveness, jump grace period, late jump, ledge grace, platformer jump forgiveness) | players say 'I pressed jump!' at ledges; jumps at the end of platforms get eaten |
| [Input buffering](lessons/input-buffering.md) (jump buffering, input queue, early press, buffered input, input leniency, pre-input) | inputs pressed slightly early are ignored; combos drop; game feels unresponsive while landing or recovering |
| [Camera deadzone](lessons/camera-deadzone.md) (dead zone, soft zone, Cinemachine, Framing Transposer, Position Composer, camera follow) | camera jitters with every small movement; player can't see ahead in the direction of travel |
| [Hit stop](lessons/hit-stop.md) (hitstop, hit pause, hit freeze, impact frames, freeze frames, hitlag) | hits feel weightless; players can't tell whether an attack connected; combat feels floaty |
| [Screen shake](lessons/screen-shake.md) (camera shake, trauma, trauma-based shake, Perlin noise shake, Cinemachine Impulse, UCameraShakeBase) | shake feels jittery or cheap; many small hits make constant noise; shake is not frame-rate independent |
| [Invincibility frames](lessons/invincibility-frames.md) (i-frames, iframes, mercy invincibility, invulnerability, invuln frames, damage immunity) | player dies instantly from overlapping hits; damage ticks every frame while touching an enemy |
