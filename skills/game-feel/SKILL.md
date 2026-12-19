---
name: game-feel
description: "Game feel: player movement, character controllers, platformer jumps, dashes, camera follow, combat feel, knockback, hit stop, screen shake, acceleration and friction, coyote time, input buffering, easing and invincibility frames. Use when writing or polishing any of these, or when controls feel stiff, floaty, slippery or unfair. Use it for small changes too: the lessons list starting values and engine traps. Not for motion that changes with frame rate or machine (use game-loop)."
---

# Game feel

What makes controls feel good, felt first and then built: the three layers of feel and juice, forgiveness timers, acceleration and cameras, then attack timing, jump math and hit stop.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [feel](../game-verify/feel.md); per engine: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson. Not for motion that changes with frame rate or machine (use game-loop).

## Lessons

| Lesson | Read it when |
| --- | --- |
| [What is game feel?](lessons/what-is-game-feel.md) (game feel, virtual sensation, Swink, tight controls, floaty controls, responsive controls) | the controls feel floaty, mushy or stiff but the numbers look fine; the game works but feels lifeless; playtesters say the character is hard to steer |
| [Juice and feedback layers](lessons/juice-and-feedback-layers.md) (juice, juiciness, game juice, feedback, screenshake, polish) | hits feel weak even though the damage numbers are right; the game feels like a spreadsheet; the screen is so busy that players miss bullets |
| [Coyote time](lessons/coyote-time.md) (coyote jump, ledge forgiveness, jump grace period, late jump, ledge grace, platformer jump forgiveness) | players say 'I pressed jump!' at ledges; jumps at the end of platforms get eaten |
| [Screen shake](lessons/screen-shake.md) (camera shake, trauma, trauma-based shake, Perlin noise shake, Cinemachine Impulse, UCameraShakeBase) | shake feels jittery or cheap; many small hits make constant noise; shake is not frame-rate independent |
| [Acceleration and friction](lessons/acceleration-and-friction.md) (movement smoothing, ground friction, MoveTowards, braking deceleration, momentum, ice sliding) | movement feels icy; movement feels robotic or too twitchy; turning around is sluggish |
| [Easing](lessons/easing.md) (tweening, tween, easing functions, ease in ease out, easeOutCubic, Penner easing) | UI motion feels mechanical; tweens start or stop abruptly; overshoot looks wrong |
| [Input buffering](lessons/input-buffering.md) (jump buffering, input queue, early press, buffered input, input leniency, pre-input) | inputs pressed slightly early are ignored; combos drop; game feels unresponsive while landing or recovering |
| [Invincibility frames](lessons/invincibility-frames.md) (i-frames, iframes, mercy invincibility, invulnerability, invuln frames, damage immunity) | player dies instantly from overlapping hits; damage ticks every frame while touching an enemy |
| [Camera deadzone](lessons/camera-deadzone.md) (dead zone, soft zone, Cinemachine, Framing Transposer, Position Composer, camera follow) | camera jitters with every small movement; player can't see ahead in the direction of travel |
| [Camera look-ahead and forward focus](lessons/camera-look-ahead.md) (look-ahead, camera lead, forward focus, platform snap, camera window, Scroll Back) | players run into enemies they could not see coming; the camera bounces on every jump; quick turns make the view swing and feel seasick |
| [Attack phases and cancel windows](lessons/attack-phases-and-cancel-windows.md) (startup frames, active frames, recovery frames, frame data, animation cancel, cancel window) | attacks feel sluggish or unresponsive; players can spam an attack with no risk; enemies hit you before you can react |
| [Jump arcs from height and time](lessons/jump-arcs-from-height-and-time.md) (jump arc, jump height, time to apex, variable jump height, short hop, fall gravity) | the jump feels floaty; changing gravity breaks every jump in the level; the jump reaches a different height at 30 and 144 fps |
| [Hit stop](lessons/hit-stop.md) (hitstop, hit pause, hit freeze, impact frames, freeze frames, hitlag) | hits feel weightless; players can't tell whether an attack connected; combat feels floaty |
