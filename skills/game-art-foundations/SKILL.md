---
name: game-art-foundations
description: "Read before planning characters, poses or scenes that must read clearly: silhouettes, value contrast, readability and exaggerated motion. Also when the player can't tell what is happening."
---

# Visual foundations

Read poses at a glance, guide attention with light and dark, and give movement weight.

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
| [Silhouette readability](lessons/silhouette-readability.md) (silhouette test, character silhouette, readable shapes, shape language, readability at small size, thumbnail test) | Character pose is hard to read; Arms disappear against the body |
| [Value grouping](lessons/value-grouping.md) (value structure, grayscale test, squint test, tonal values, visual hierarchy, focal point) | Exit blends into scenery; Players miss the objective |
| [Squash and stretch](lessons/squash-and-stretch.md) (stretch animation, 12 principles of animation, jump squash, elasticity, cartoon animation, volume preservation) | landings feel stiff; fast objects look static; characters feel rigid |
