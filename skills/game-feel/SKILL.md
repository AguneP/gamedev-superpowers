---
name: game-feel
description: "MUST read before writing or polishing player movement, a character controller, platformer script, jump, dash, camera follow, combat feel, knockback, hit stop or screen shake. Covers acceleration, friction, coyote time, input buffering and camera deadzones. Also when controls feel stiff, floaty or slippery. Use even for simple requests."
---

# Game feel

The small timing tricks that make controls feel responsive and hits feel heavy.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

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
