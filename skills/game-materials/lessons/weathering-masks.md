# Weathering: wear, dirt, wetness and snow

Also called: procedural wear, edge wear, cavity dirt, wet surfaces, wetness shader, puddles, rain wetness, snow accumulation, procedural snow, moss mask, smart material, smart mask, curvature mask, dirt mask, dynamic weather materials, material layering, world aligned blend, up vector blend.

Surfaces change with what has happened to them: paint chips off edges, dirt collects in cavities, rain darkens and glosses porous materials and fills the low spots, and snow lands on whatever faces the sky. You can drive all four from a few masks and a blend, so one asset works in every weather. The masks come from geometry. Curvature (convex edges, concave creases) gives edge wear and cavity grime. Ambient occlusion marks crevices and undersides. The world-space up component of the normal, dot(N, up), says what faces the sky, so snow, moss and dust go where it is high. A height map says where water pools. Break each mask with noise so it never looks clean, then use it to blend between two parameter sets, dry and weathered. For wetness, darken the albedo of porous, rough materials, lower the roughness, and flatten the normal in puddles; metals and smooth materials are not darkened (Lagarde). Snow is a separate material, lerped in with an up mask, and thinned toward edges. Baked masks are exact but fixed; runtime masks are dynamic but coarser.

**Read first** [Water drop 3b - Physically based wet surfaces](https://seblagarde.wordpress.com/2013/04/14/water-drop-3b-physically-based-wet-surfaces/) by Sébastien Lagarde. The key reading for wetness: why porous rough materials darken and smooth ones do not, the porosity factor lerp(1, 0.2, porosity), the roughness change, ignoring metals, and thin water layers and puddles. Numbers and code included.

## When to use it

Use it for reusable assets in a world whose conditions change (rain, seasons, snow), for modular kits that should not look new and identical, and for props that need an aged look without a unique texture each. Pick the source of each mask: baked curvature and AO for edge wear and grime on static meshes, painted vertex colors for art direction, world-space normal and height for snow, dust and moss, and a height or vertex mask for puddles. If the weather is fixed in your game, bake it into the textures instead (Lagarde's Remember Me used ready-made wet textures because its rain was static: fit the feature to the game). Do not run an expensive runtime mask when a baked texture does the same job, and do not use world-up masks on objects that rotate freely and should look the same from any side.

## When not to use it

If the conditions do not change at runtime, bake the weathering into the textures (a Substance smart material or generator): it is cheaper, art-directable and exact. Do not use screen-space curvature for edge wear on low-poly assets; bake it. Do not run all four effects on every pixel of a mobile game: turn on only the ones that change (usually wetness or snow), and use a decal or a vertex color blend for the rest. If a prop is rotated at will and should look the same from every side, a world-up snow mask will put snow on the wrong face.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Build a weathering layer applied after the base material. Inputs per pixel: curvature (0.5 flat), AO, height (0 low, 1 high), shading normal in world space, world position; globals dirt, wet and snow in 0 to 1. Edge wear = smoothstep(0.55, 0.75, curvature + (noise - 0.5) * 0.3) * dirt. Cavity grime = (1 - AO)^2 * dirt. Wet: porosity = smoothstep(0.4, 0.8, roughness) * (1 - metallic); albedo *= lerp(1, lerp(1, 0.2, porosity), wet); roughness *= lerp(1, lerp(1, 0.2, porosity), 0.5 * wet); pool = saturate((wet * 0.6 - height) * 8): flat normal, roughness 0.02. Snow = smoothstep(0.55, 0.85, N.up + noise) * snow. Debug: one grayscale view per mask.

- **Unity:** No built-in weathering node in Lit or Terrain Lit that I could find; build it as a Shader Graph subgraph using the Normal Vector node (World space) and the Position node (World space) with a noise node. Use baked curvature and AO packed into a mask texture or vertex colors. Wet or dirty patches can also come from decals: URP DBuffer Surface Data Albedo Normal MAOS changes base color, normal, metallic, smoothness and occlusion, so a decal can darken and gloss a spot. For terrain the Shader Graph Terrain Shaders sample has an Altitude Mask and a Terrain Angle Mask (white on flat, black on steep) that drive snow and rock automatically.
- **Unreal:** In a material, take the Pixel Normal in world space and use its Z (Unreal is Z-up) for the up mask; Absolute World Position drives height. DistanceToNearestSurface and DistanceFieldGradient give contact and cavity masks for any mesh when Generate Mesh Distance Fields is on. Paint masks with mesh vertex color, or write wetness into a Runtime Virtual Texture over the landscape. Water over a base layer can be built with Substrate's vertical layering; the UE 5.9 docs page marks Substrate as Beta. Landscape Layer Blend can drive the wet and snowy variants of a layer.
- **Godot:** StandardMaterial3D has no wetness or snow. In a spatial fragment shader, NORMAL is in view space; the world normal is (INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz, and render_mode world_vertex_coords gives world-space vertex data in vertex(). Use that .y for the up mask. Decal nodes can carry wetness: set Albedo Mix to 0 for normal and ORM-only decals such as puddles and footprints. Terrain3D has an Auto Shader that picks textures by slope and height, and its world-normal blend adjustment lets a normal map shape an overlay.

## Symptoms

- dirt and wear need to appear on any asset without hand painting each one
- i want rain to make the world wet and leave puddles
- snow should cover only the tops of objects and not the undersides
- wet surfaces look like plastic or are too dark everywhere, even on metal
- the edges of my props look too clean and brand new

## Mistakes to avoid

Darkening every surface the same amount, metals and smooth materials included; the darkening comes from water soaking into rough porous material, so scale it by porosity, skip metal, and work in linear color (Lagarde criticises games that apply one factor to every surface). Snow from the vertex normal only, which ignores normal-map detail (the CoH2 talk uses the pixel normal) and snows under roofs; add a shelter mask, for example a top-down depth map. Making snow a pure color swap: it also needs its own roughness, a flatter normal and a thinner edge, because real snow melts back from edges first. Estimating curvature from screen-space derivatives for edge wear, which changes with resolution and distance and fails at silhouettes; bake it for static meshes. Reusing baked AO on kit pieces placed in new spots, so grime shows in the wrong seams. Puddles with no reflections, which read as dark paint.

## Check that it worked

Add one debug view per mask (edge wear, cavity, wet, pool, snow) in grayscale, and check each on a cube, a sphere and a rotated prop. Check that at wet = 1 and porosity 1 the albedo is multiplied by 0.2 (Lagarde's chosen floor; his measured data spans 0.2 to 1.0), that a metal albedo does not change, and that puddle pixels have roughness near 0.02 and a flat normal. At snow = 1 the faces with normal.y below 0.5 must be unchanged, and a surface under a roof must stay clear. Compare GPU time with all effects on and with all at 0; the branch for amount 0 should cost close to nothing if you skip it.

## Variants

Where the mask comes from, from simplest to most dynamic.

- **Painted vertex or texture masks** (classic): Artists paint wear, dirt or puddle locations into vertex colors or a mask texture and the shader blends dry and weathered parameters. Cost: One extra channel; no runtime math beyond a lerp.. Good: Full art control, cheap, works on any hardware.. Watch out: Hand work for each asset and level; static..
- **Baked curvature and AO generators** (2010s): Bake curvature, AO, position and world-space normal maps from the mesh, then build wear and dirt masks from them with a generator or smart material, and bake the result into the texture set or keep the mask. Cost: Free at runtime if baked into the textures; one mask texture if kept.. Good: Accurate edges and cavities, art directable, the standard in tools.. Watch out: Tied to the mesh and its UVs; kit pieces reused in new places get wrong grime; static..
- **World-space normal and height masks** (2013): Compare the pixel normal with the world up vector for snow, dust and moss, add noise, optionally read a height map for puddles or a top-down depth for shelter. Cost: A dot product, a few noise samples and a lerp.. Good: Works on any mesh with no authoring and can change at runtime.. Watch out: Looks the same everywhere without noise; ignores shelter unless you add it; wrong on freely rotated props..
- **Distance-field contact masks** (2020s): Read the distance to the nearest surface from a global distance field to darken grime where objects meet the ground or each other. Cost: One global distance field lookup per pixel; needs the field generated.. Good: Works for any mesh and any placement, with no baking.. Watch out: Coarse, low resolution; only in engines that provide the distance field..
- **Accumulated state (rain simulation, RVT)** (2013): Keep a wetness or snow amount that rises and falls over time and per area, then apply the dry-to-wet blend with that amount. Cost: A global value costs nothing; a per-area texture costs one fetch and an update pass.. Good: Rain that builds up, puddles that dry slowly, snow that melts.. Watch out: Needs a design for state and storage; spatial resolution is limited..

## In VR

Wet and snowy looks depend on highlights and reflections that differ per eye, so check puddle reflections (probes or screen-space) in stereo; a screen-space-only puddle can look wrong in a headset. Keep the noise that breaks masks in world space so it does not swim between eyes.

## Sources

- [Water drop 3b - Physically based wet surfaces](https://seblagarde.wordpress.com/2013/04/14/water-drop-3b-physically-based-wet-surfaces/) (Sébastien Lagarde, 2013). The key reading for wetness: why porous rough materials darken and smooth ones do not, the porosity factor lerp(1, 0.2, porosity), the roughness change, ignoring metals, and thin water layers and puddles. Numbers and code included.
- [Water drop 2b - Dynamic rain and its effects](https://seblagarde.wordpress.com/2013/01/03/water-drop-2b-dynamic-rain-and-its-effects/) (Sébastien Lagarde, 2013). Dry, wet, drenched and puddle regions; puddles painted in vertex color alpha or taken from the height map (black means low, water collects); flattening the normal as water gets deeper.
- [Water drop 1 - Observe rainy world](https://seblagarde.wordpress.com/2012/12/10/observe-rainy-world/) (Sébastien Lagarde, 2012). Photo reference of how real wet worlds look (reflections, water collecting in low spots, Fresnel on water layers). Look before you tune numbers.
- [Company of Heroes 2 Rendering Tech: The cold facts of recreating the hardest winter conditions of World War 2](https://www.slideshare.net/proyZ/daniel-barrero-coh2renderingtech) (Daniel Barrero (Relic Entertainment), 2013). Procedural snow on world objects from the up vector and the pixel normal (so normal maps count), how to control the amount, edge fading and virtual extrusion, and why painting snow into every texture does not scale.
- [Real-time Rendering of Accumulated Snow](https://ep.liu.se/ecp/013/007/ecp01307.pdf) (Per Ohlsson and Stefan Seipel, 2004). A shadow-map-like depth test from above decides how much snow a surface gets, modified by slope, so sheltered surfaces stay clear. The idea behind a shelter mask.
- [Metal Edge Wear generator](https://experienceleague.adobe.com/en/docs/substance-3d-painter/using/effects/generators/metal-edge-wear) (Adobe (Substance 3D Painter), 2026). How a production tool builds an edge wear mask: baked curvature, ambient occlusion, position and world-space normal, plus grunge noise. Copy the inputs and the parameters (Curvature Weight, AO masking, contrast).
- [Mask Editor generator](https://experienceleague.adobe.com/en/docs/substance-3d-painter/using/effects/generators/mask-editor) (Adobe (Substance 3D Painter), 2026). A general mask builder that combines textures, AO, curvature, world-space normal, position gradient and thickness. A good map of which baked inputs a weathering mask can use.
- [Utility Material Expressions (Distance Field nodes)](https://dev.epicgames.com/documentation/en-us/unreal-engine/utility-material-expressions-in-unreal-engine) (Epic Games, 2026). DistanceToNearestSurface and DistanceFieldGradient, which give a runtime contact and cavity signal for any mesh (they need Generate Mesh Distance Fields in the project settings).
- [Spatial shaders](https://docs.godotengine.org/en/stable/tutorials/shaders/shader_reference/spatial_shader.html) (Godot Engine contributors, 2026). NORMAL, INV_VIEW_MATRIX and the world_vertex_coords render mode, which is what you need to get a world-space up mask in a Godot shader.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/weathering-masks

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
