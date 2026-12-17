---
name: game-art-2d
description: "Read before working on pixel art scaling, sprite sheets, frame animation or parallax backgrounds, in any engine (Godot, Unity, Unreal, three.js, custom), even when the request looks simple. Also when sprites look blurry, jitter or shimmer."
---

# 2D game art

Keep pixels crisp, animate sprites and build depth with scrolling layers.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user names a fix ("add pooling", "bump the iterations"), compare it with the lesson's "When not to use it" section first. When it fits, build it. When a smaller change fixes the real cause, say so, make that change and offer their fix as a next step. If the user states a goal or a target instead ("5000 units on screen", "make the water look real"), build what that target needs now. Don't stop at the first step to ask for numbers you can work out from the code.

When you reply, pass on what the lesson gave you:
- the technique you used and where it comes from: a shipped game, talk or paper from its "Shipped games" or "Sources" sections, named correctly;
- what it costs in this project: draw calls, milliseconds, memory or extra passes;
- how to check it: the specific measurement or debug view from "Check that it worked", not only "run it and see".

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Integer pixel scaling](lessons/pixel-scaling.md) (pixel perfect, Pixel Perfect Camera, integer scaling, nearest neighbor scaling, uneven pixels, pixel art scaling) | Pixel art shimmers; Sprite outlines have uneven widths |
| [Sprite sheet animation](lessons/sprite-sheet-animation.md) (flipbook, frame animation, AnimatedSprite2D, SpriteFrames, Paper2D Flipbook, SubUV) | animation speed changes with frame rate; wrong frame shown at sheet edges; frames bleed into each other |
| [Parallax layers](lessons/parallax-layers.md) (parallax scrolling, Parallax2D, ParallaxBackground, background layers, scroll scale, 2D depth illusion) | Background looks flat; Scrolling backdrop jumps at the seam |
