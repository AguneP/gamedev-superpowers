---
name: game-materials
description: "Materials and surfaces: GGX and Fresnel, PBR metal and roughness, clear coat, sheen, subsurface scattering for skin and leaves, triplanar mapping, height blending, anti-tiling, decals, dirt and wetness. Use when writing material shaders or tuning surfaces, or when surfaces look like plastic, repeat or sparkle. Use it for small changes too: the lessons list starting values and engine traps."
---

# Materials & surfaces

Move a highlight, paint a surface and follow light through layers, skin, eyes and hair.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [visual](../game-verify/visual.md); per engine: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [A moving highlight](lessons/surface-finish.md) (specular highlight, roughness, metallic workflow, PBR) | paint looks too polished; highlights spread too far |
| [Decals](lessons/decals.md) (deferred decals, DBuffer decals, screen-space decals, projected decals, box decals, decal projector) | bullet holes or grime need to go onto any surface, including curved and moving ones; my decal flickers or z-fights with the wall; the decal stretches on steep or curved surfaces |
| [Weathering: wear, dirt, wetness and snow](lessons/weathering-masks.md) (procedural wear, edge wear, cavity dirt, wet surfaces, wetness shader, puddles) | dirt and wear need to appear on any asset without hand painting each one; i want rain to make the world wet and leave puddles; snow should cover only the tops of objects and not the undersides |
| [Triplanar mapping](lessons/triplanar-mapping.md) (triplanar, tri-planar, box mapping, box projection, world aligned texture, world-aligned texture) | texture stretches on cliffs and steep terrain; voxel or marching-cubes mesh has no UVs to texture with; terrain texture streaks down vertical faces |
| [Height-based material blending](lessons/height-blending.md) (height blend, height lerp, heightmap-based blending, texture splatting, splat map, terrain layer blending) | terrain texture transitions look like a blurry cross-fade; sand fades over the rocks instead of settling between them; grass to dirt blend looks smeared and fake |
| [Hiding texture tiling](lessons/anti-tiling.md) (texture tiling, tile breakup, tiling breakup, detiling, de-tiling, anti-tile) | i can see the texture repeating on the ground from far away; the terrain shows a grid of bright and dark blobs; large floors or walls look like wallpaper |
| [Subsurface scattering and translucency](lessons/subsurface-scattering.md) (SSS, subsurface scattering, sub-surface scattering, translucency, transmission, BSSRDF) | skin looks like plastic or wax; ears and fingers do not glow when lit from behind; leaves and grass look opaque and flat against the sun |
| [Microfacet BRDF: GGX, Fresnel and energy](lessons/microfacet-brdf.md) (GGX, Trowbridge-Reitz, Cook-Torrance, Smith G, Schlick Fresnel, F0) | rough metal looks dark and muddy next to polished metal; specular highlights sparkle or crawl on glossy normal-mapped surfaces; the highlight on a very smooth surface is a single hot pixel or vanishes |
| [Multiple-scattering energy compensation](lessons/multiscatter-energy.md) (multiple scattering, energy compensation, Kulla-Conty, white furnace test, directional albedo, energy preservation) | rough metal looks darker than polished metal; roughness slider on a metal also changes its brightness; rough gold or copper looks pale after I fixed the darkening |
| [Clear coat, sheen, anisotropy and thin film](lessons/material-lobes.md) (clear coat, clearcoat, lacquer, car paint, coat, sheen) | car paint looks like flat colored plastic with no depth; velvet or cloth looks like hard plastic with no glow at the edges; brushed metal highlight is a round dot instead of a streak |
| [Cornea, iris and catchlights](lessons/eye-shading.md) (eye shader, corneal refraction, iris depth, catchlight) | reflected glints follow the iris; eyes look flat from the side |
| [Hair and fiber scattering](lessons/hair-shading.md) (Marschner, R TT TRT, hair cards, fiber scattering) | hair looks like plastic; strand highlights flip on mirrored cards |
