---
name: game-art-2d
description: "2D game art: pixel art scaling, sprite sheets, frame animation and parallax backgrounds. Use when setting up 2D rendering or sprites, or when pixel art looks blurry, jitters or shimmers. Use it for small changes too: the lessons list engine import and camera traps. Not for palette, tile or VRAM limits of real retro hardware (use game-retro)."
---

# 2D game art

Animate sprites, build depth, keep pixels crisp, shade with hue-shifted ramps and move by less than a pixel.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [visual](../game-verify/visual.md); per engine: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson. Not for palette, tile or VRAM limits of real retro hardware (use game-retro).

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Sprite sheet animation](lessons/sprite-sheet-animation.md) (flipbook, frame animation, AnimatedSprite2D, SpriteFrames, Paper2D Flipbook, SubUV) | animation speed changes with frame rate; wrong frame shown at sheet edges; frames bleed into each other |
| [Parallax layers](lessons/parallax-layers.md) (parallax scrolling, Parallax2D, ParallaxBackground, background layers, scroll scale, 2D depth illusion) | Background looks flat; Scrolling backdrop jumps at the seam |
| [Integer pixel scaling](lessons/pixel-scaling.md) (pixel perfect, Pixel Perfect Camera, integer scaling, nearest neighbor scaling, uneven pixels, pixel art scaling) | Pixel art shimmers; Sprite outlines have uneven widths |
| [Palette ramps and hue shifting](lessons/palette-ramps.md) (color ramp, hue shifting, palette, pixel art shading, chroma) | shadows look gray and muddy; sprites look flat; palette keeps growing |
| [Sub-pixel animation](lessons/subpixel-animation.md) (sub-pixel animation, pixel snapping, anti-aliasing, pixel perfect camera) | slow sprite motion hops; pixel art shimmers while camera moves; idle animation looks jerky |
