---
name: game-art-2d
description: "Use when working on pixel art scaling, sprite sheets, frame animation or parallax backgrounds. Also when sprites look blurry or shimmer."
---

# 2D game art

Keep pixels crisp, animate sprites and build depth with scrolling layers.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Integer pixel scaling](lessons/pixel-scaling.md) (pixel perfect, Pixel Perfect Camera, integer scaling, nearest neighbor scaling, uneven pixels, pixel art scaling) | Pixel art shimmers; Sprite outlines have uneven widths |
| [Sprite sheet animation](lessons/sprite-sheet-animation.md) (flipbook, frame animation, AnimatedSprite2D, SpriteFrames, Paper2D Flipbook, SubUV) | animation speed changes with frame rate; wrong frame shown at sheet edges; frames bleed into each other |
| [Parallax layers](lessons/parallax-layers.md) (parallax scrolling, Parallax2D, ParallaxBackground, background layers, scroll scale, 2D depth illusion) | Background looks flat; Scrolling backdrop jumps at the seam |
