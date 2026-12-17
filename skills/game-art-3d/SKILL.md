---
name: game-art-3d
description: "Read before modelling or preparing 3D game assets: modular kits, bevels, smoothing, UV unwrapping and texel density. Also when models look faceted, razor sharp or blurry up close."
---

# 3D modeling

Build reusable pieces, shape highlights and unwrap surfaces for paint.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Modular environment kits](lessons/modular-kits.md) (modular level kit, snap grid, kitbashing, grid snapping, pivot placement, modular walls) | Seams between wall pieces; Modular tiles overlap |
| [Beveled edges](lessons/beveled-edges.md) (bevel, chamfer, edge highlights, weighted normals, hard surface bevel, beveled corners) | Hard edges look razor sharp; Prop corners never catch highlights |
| [Flat and smooth shading](lessons/flat-smooth-shading.md) (smooth normals, Gouraud shading, Phong shading, faceted look, low poly look, shade smooth) | Round mesh looks faceted; Smooth shading still has angular outline |
| [UV mapping](lessons/uv-mapping.md) (UVs, UV unwrap, unwrapping, UV coordinates, UV channels, texture coordinates) | texture is stretched or blurry on some faces; visible seams; lightmap artifacts or bleeding |
