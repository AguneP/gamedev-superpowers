---
name: game-art-2d
description: "MUST read before working on pixel art scaling, sprite sheets, frame animation or parallax backgrounds in a game. Also when sprites look blurry, jitter or shimmer. Use even for simple requests."
---

# 2D game art

Keep pixels crisp, animate sprites and build depth with scrolling layers.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Integer pixel scaling](lessons/pixel-scaling.md) (pixel perfect, Pixel Perfect Camera, integer scaling, nearest neighbor scaling, uneven pixels, pixel art scaling) | Pixel art shimmers; Sprite outlines have uneven widths |
| [Sprite sheet animation](lessons/sprite-sheet-animation.md) (flipbook, frame animation, AnimatedSprite2D, SpriteFrames, Paper2D Flipbook, SubUV) | animation speed changes with frame rate; wrong frame shown at sheet edges; frames bleed into each other |
| [Parallax layers](lessons/parallax-layers.md) (parallax scrolling, Parallax2D, ParallaxBackground, background layers, scroll scale, 2D depth illusion) | Background looks flat; Scrolling backdrop jumps at the seam |
