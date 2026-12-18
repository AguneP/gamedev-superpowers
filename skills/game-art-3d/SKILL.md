---
name: game-art-3d
description: "3D asset preparation: modular kits, bevels, flat and smooth shading, UV unwrapping and texel density. Use when modeling or preparing 3D game assets, or when models look faceted, razor sharp or blurry up close."
---

# 3D modeling

Build reusable pieces, shape highlights and unwrap surfaces for paint.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". Runnable recipes: [visual](../game-verify/visual.md); per engine: [godot](../game-verify/godot.md), [unity](../game-verify/unity.md), [unreal](../game-verify/unreal.md), [web](../game-verify/web.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Modular environment kits](lessons/modular-kits.md) (modular level kit, snap grid, kitbashing, grid snapping, pivot placement, modular walls) | Seams between wall pieces; Modular tiles overlap |
| [Beveled edges](lessons/beveled-edges.md) (bevel, chamfer, edge highlights, weighted normals, hard surface bevel, beveled corners) | Hard edges look razor sharp; Prop corners never catch highlights |
| [Flat and smooth shading](lessons/flat-smooth-shading.md) (smooth normals, Gouraud shading, Phong shading, faceted look, low poly look, shade smooth) | Round mesh looks faceted; Smooth shading still has angular outline |
| [UV mapping](lessons/uv-mapping.md) (UVs, UV unwrap, unwrapping, UV coordinates, UV channels, texture coordinates) | texture is stretched or blurry on some faces; visible seams; lightmap artifacts or bleeding |
