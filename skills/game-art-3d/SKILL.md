---
name: game-art-3d
description: "Use when modelling game assets: modular kits, bevels, smoothing groups, UV unwrapping and texel density."
---

# 3D modeling

Build reusable pieces, shape highlights and unwrap surfaces for paint.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Modular environment kits](lessons/modular-kits.md) (modular level kit, snap grid, kitbashing, grid snapping, pivot placement, modular walls) | Seams between wall pieces; Modular tiles overlap |
| [Beveled edges](lessons/beveled-edges.md) (bevel, chamfer, edge highlights, weighted normals, hard surface bevel, beveled corners) | Hard edges look razor sharp; Prop corners never catch highlights |
| [Flat and smooth shading](lessons/flat-smooth-shading.md) (smooth normals, Gouraud shading, Phong shading, faceted look, low poly look, shade smooth) | Round mesh looks faceted; Smooth shading still has angular outline |
| [UV mapping](lessons/uv-mapping.md) (UVs, UV unwrap, unwrapping, UV coordinates, UV channels, texture coordinates) | texture is stretched or blurry on some faces; visible seams; lightmap artifacts or bleeding |
