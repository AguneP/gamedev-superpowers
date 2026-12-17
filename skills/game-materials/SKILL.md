---
name: game-materials
description: "MUST read before writing game material shaders or tuning surfaces. Covers GGX, Fresnel, PBR metal and roughness, clear coat, sheen, subsurface scattering for skin and leaves, triplanar mapping, height blending, decals, dirt and wetness. Also for plastic, repetitive or sparkling surfaces. Use even for simple requests."
---

# Materials & surfaces

How surfaces respond to light and how they are layered and aged: microfacet BRDFs, clear coat and sheen, subsurface scattering, triplanar mapping, blending, anti-tiling, decals and weathering.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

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
