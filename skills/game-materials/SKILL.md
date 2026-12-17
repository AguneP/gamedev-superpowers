---
name: game-materials
description: "Use when writing or tuning material shaders: GGX and Fresnel, metal and roughness response, clear coat, sheen, anisotropy, subsurface scattering, triplanar mapping, height-based blending, texture tiling, decals, wear, dirt, wetness and snow. Also when surfaces look plastic, flat, repetitive, too shiny or sparkly in the distance."
---

# Materials & surfaces

How surfaces respond to light and how they are layered and aged: microfacet BRDFs, clear coat and sheen, subsurface scattering, triplanar mapping, blending, anti-tiling, decals and weathering.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Microfacet BRDF: GGX, Fresnel and energy](lessons/microfacet-brdf.md) (GGX, Trowbridge-Reitz, Cook-Torrance, Smith G, Schlick Fresnel, F0) | rough metal looks dark and muddy next to polished metal; specular highlights sparkle or crawl on glossy normal-mapped surfaces; the highlight on a very smooth surface is a single hot pixel or vanishes |
| [Clear coat, sheen, anisotropy and thin film](lessons/material-lobes.md) (clear coat, clearcoat, lacquer, car paint, coat, sheen) | car paint looks like flat colored plastic with no depth; velvet or cloth looks like hard plastic with no glow at the edges; brushed metal highlight is a round dot instead of a streak |
| [Subsurface scattering and translucency](lessons/subsurface-scattering.md) (SSS, subsurface scattering, sub-surface scattering, translucency, transmission, BSSRDF) | skin looks like plastic or wax; ears and fingers do not glow when lit from behind; leaves and grass look opaque and flat against the sun |
| [Triplanar mapping](lessons/triplanar-mapping.md) (triplanar, tri-planar, box mapping, box projection, world aligned texture, world-aligned texture) | texture stretches on cliffs and steep terrain; voxel or marching-cubes mesh has no UVs to texture with; terrain texture streaks down vertical faces |
| [Height-based material blending](lessons/height-blending.md) (height blend, height lerp, heightmap-based blending, texture splatting, splat map, terrain layer blending) | terrain texture transitions look like a blurry cross-fade; sand fades over the rocks instead of settling between them; grass to dirt blend looks smeared and fake |
| [Hiding texture tiling](lessons/anti-tiling.md) (texture tiling, tile breakup, tiling breakup, detiling, de-tiling, anti-tile) | i can see the texture repeating on the ground from far away; the terrain shows a grid of bright and dark blobs; large floors or walls look like wallpaper |
| [Decals](lessons/decals.md) (deferred decals, DBuffer decals, screen-space decals, projected decals, box decals, decal projector) | bullet holes or grime need to go onto any surface, including curved and moving ones; my decal flickers or z-fights with the wall; the decal stretches on steep or curved surfaces |
| [Weathering: wear, dirt, wetness and snow](lessons/weathering-masks.md) (procedural wear, edge wear, cavity dirt, wet surfaces, wetness shader, puddles) | dirt and wear need to appear on any asset without hand painting each one; i want rain to make the world wet and leave puddles; snow should cover only the tops of objects and not the undersides |
