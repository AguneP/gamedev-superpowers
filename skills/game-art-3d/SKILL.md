---
name: game-art-3d
description: "Read before modelling or preparing 3D game assets: modular kits, bevels, smoothing, UV unwrapping and texel density. Also when models look faceted, razor sharp or blurry up close."
---

# 3D modeling

Build reusable pieces, shape highlights and unwrap surfaces for paint.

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
| [Modular environment kits](lessons/modular-kits.md) (modular level kit, snap grid, kitbashing, grid snapping, pivot placement, modular walls) | Seams between wall pieces; Modular tiles overlap |
| [Beveled edges](lessons/beveled-edges.md) (bevel, chamfer, edge highlights, weighted normals, hard surface bevel, beveled corners) | Hard edges look razor sharp; Prop corners never catch highlights |
| [Flat and smooth shading](lessons/flat-smooth-shading.md) (smooth normals, Gouraud shading, Phong shading, faceted look, low poly look, shade smooth) | Round mesh looks faceted; Smooth shading still has angular outline |
| [UV mapping](lessons/uv-mapping.md) (UVs, UV unwrap, unwrapping, UV coordinates, UV channels, texture coordinates) | texture is stretched or blurry on some faces; visible seams; lightmap artifacts or bleeding |
