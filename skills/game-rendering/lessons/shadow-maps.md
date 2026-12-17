# Shadow maps

Also called: shadow acne, peter panning, cascaded shadow maps, CSM, PCF, PCSS, VSM, virtual shadow maps, shadow bias, soft shadows, ray-traced shadows, shadow cascades.

A shadow map renders the scene's depth from the light's point of view. When a pixel is shaded, it is projected into that map: if something closer to the light was stored there, the pixel is in shadow. The map has a finite resolution and depth precision, so a surface can shadow itself in stripes, called shadow acne. A depth bias fixes acne but too much of it detaches shadows from their casters, called peter-panning. Slope-scaled bias and normal offset grow the bias only where the surface is steep to the light, and cascades give the area near the camera more of the map's resolution.

**Read first** [Casting Curved Shadows on Curved Surfaces](https://doi.org/10.1145/965139.807402) by Lance Williams. The original shadow-map paper: render depth from the light and compare.

## When to use it

For every real-time light that casts shadows. Bake static shadows into lightmaps where possible, and limit the number of shadow-casting lights, since each one renders the scene again.

## When not to use it

Do not make every light cast shadows: a point light can render six faces every update. Count shadow views and compare draw calls from the same camera before and after limiting dynamic casters. Skip real-time shadows for small fill lights, on low-end mobile (use a blob shadow or a decal), in unlit or 2D styles, and for static geometry that a lightmap can hold. Do not fix acne with one large constant bias; it causes peter-panning. Use the engine's cascades rather than writing your own. Check the capture for the shadow pass cost and the number of casters before tuning anything.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Use cascaded shadow maps for the sun (3–4 cascades fitted to the view, stabilised against camera rotation), a small constant depth bias plus slope-scaled bias and a normal offset of ~1 texel, PCF or a similar soft filter, and tune bias against the worst case: grazing light on flat ground and thin objects touching the floor.

- **Unity:** Light → Shadows: Depth Bias, Normal Bias; URP asset: Cascade Count, Shadow Resolution, Soft Shadows.
- **Unreal:** Virtual Shadow Maps (default with Nanite) or cascaded shadow maps; Shadow Bias / Shadow Slope Bias per light. For VSM cost, find invalidations with the Shadow Casters view mode and cut moving casters and WPO (World Position Offset Disable Distance).
- **Godot:** DirectionalLight3D: shadow_bias, shadow_normal_bias, directional_shadow_mode (PSSM 2/4 splits).

## Symptoms

- stripes or moiré on lit surfaces (shadow acne)
- shadows float away from objects (peter-panning)
- blocky, jagged shadow edges
- shadow edges shimmer when the camera turns

## Mistakes to avoid

One huge shadow map stretched over the whole level. Fixing acne with a large constant bias only. Cascades that crawl and shimmer because they are not snapped to texels. Every light casting shadows by default.

## Check that it worked

Build a test scene: low sun (5 to 10 degrees) on flat ground, a thin box lying on the floor and a character standing on it. Screenshot it and check there are no stripes (acne) and that shadows touch their casters (no visible gap at contact). Turn the camera slowly through 360 degrees and compare frames: shadow edges must not crawl or shimmer when the camera only rotates. Use the cascade colour or split debug view to check the splits. Log the shadow-pass GPU ms and the shadow-casting light count per frame, and assert them against your budget.

## Variants

Most variants start from Williams' depth map and fight its two problems, aliasing and hard edges; capsule, distance-field, contact and cloud shadows add cheaper occlusion where a depth map is too coarse or too costly.

- **Basic shadow map** (1978): Render depth from the light, then compare each pixel's distance to the light against it. Cost: one extra depth pass per light. Good: simple, works with any geometry. Watch out: jagged edges, acne and peter-panning without bias tuning.
- **PCF** (1987): Do the depth comparison at several nearby texels and average the results, not the depths. Cost: low per extra tap. Good: soft-looking, anti-aliased edges. Watch out: uniform softness: contact points are as blurry as far edges.
- **Cascaded shadow maps** (2006 →): Split the view frustum by distance and give each slice its own shadow map, so texel density follows the camera. Cost: one depth pass per cascade. Good: sharp shadows near the camera over large outdoor views. Watch out: visible seams between cascades; shimmering unless snapped to texels.
- **Variance shadow maps** (2006): Store depth and depth², and use Chebyshev's inequality to estimate how much of a filtered region is lit, so the map itself can be blurred and mip-mapped. Cost: low to filter. Good: cheap wide blurs, hardware filtering. Watch out: light bleeding where shadows overlap.
- **PCSS (contact-hardening)** (2005, NVIDIA): Search the shadow map for blockers to estimate the penumbra width, then run PCF with that width. Cost: medium. Good: hard at contact, soft far away, like real area lights. Watch out: the blocker search is costly and noisy at large sizes.
- **Capsule shadows** (2010s →, Unreal Engine 4): Stand in for a character with a few capsules taken from its physics asset, and shade soft occlusion from those capsules per pixel. No shadow map is rendered. Cost: low; grows with the number of capsules and the pixels they cover. Good: very soft shadows that ground characters in indirectly lit areas, where shadow maps give nothing. Watch out: only spheres and capsules, so no crisp shape; Unreal skips it for lights that use Virtual Shadow Maps.
- **Distance-field shadows** (2015, Unreal Engine 4): March from each pixel toward the light through per-mesh signed distance fields. The closest distance the ray passes to an occluder also gives a cone estimate, so area-light penumbras cost nothing extra. Cost: medium; grows with the number of fields along each ray. Good: soft area shadows far from the camera, with no cascades and no shadow-map resolution to tune. Watch out: only meshes with a distance field; small details are lost at the field's resolution; fields take memory.
- **Cloud shadows** (2010s →): Darken the sun with the shadow of the clouds. Either project a scrolling cloud-density texture along the light direction, or sample a shadow map made from the cloud layer itself (Unreal's volumetric clouds use a ray-marched shadow or a cascaded Beer shadow map). Cost: very low for a scrolling texture; low to medium for a cloud shadow map. Good: large moving shadows that make the sky and weather readable from the ground. Watch out: a projected texture does not match the sky unless you drive both from the same data; sun only, and ignores scene geometry.
- **Contact shadows** (2019, Days Gone (sunlight)): For each pixel, march a short ray toward the light through the depth buffer. If the ray passes behind something visible, the pixel is shadowed. Add it on top of shadow maps. Cost: low to medium; one short ray march per pixel and light. Good: fine detail and tight contact points that no shadow-map resolution can hold. Watch out: only sees what is on screen, so hidden or off-screen casters leave no shadow; thin objects leak; short range.
- **Virtual shadow maps** (2021, Unreal Engine 5): One huge virtual shadow map (16k × 16k per light) split into pages that are only rendered where the screen needs them, and cached between frames. Cost: medium, scales with what changes. Good: consistent high resolution, pairs with dense Nanite geometry. Watch out: invalidations from moving lights or geometry are expensive.
- **Ray-traced shadows** (2018 →): Cast a ray from each pixel toward the light (several, for area lights) and denoise. Cost: high. Good: exact contact hardening, no bias or resolution problems. Watch out: needs RT hardware and a denoiser.

## In VR

Shadow passes render once for both eyes (they depend on the light, not the eye), but on Quest each cascade is expensive: use one or two cascades, short shadow distance and baked shadows for static geometry.

## Shipped games

- **DOOM (2016)**: A frame-by-frame breakdown of a 60 fps renderer: clustered forward lighting, shadow atlas, megatexture, TAA and post-processing. [DOOM (2016) - Graphics Study](https://www.adriancourreges.com/blog/2016/09/09/doom-2016-graphics-study/)

## Sources

- [Casting Curved Shadows on Curved Surfaces](https://doi.org/10.1145/965139.807402) (Lance Williams, 1978). The original shadow-map paper: render depth from the light and compare.
- [Common Techniques to Improve Shadow Depth Maps](https://learn.microsoft.com/en-us/windows/win32/dxtecharts/common-techniques-to-improve-shadow-depth-maps) (Microsoft, 2020). Acne, peter-panning, slope-scaled bias, fitting the light frustum and filtering, with diagrams.
- [Cascaded Shadow Maps](https://learn.microsoft.com/en-us/windows/win32/dxtecharts/cascaded-shadow-maps) (Microsoft, 2020). Splitting the view into cascades, fitting and stabilising them.
- [Shadow Mapping](https://learnopengl.com/Advanced-Lighting/Shadows/Shadow-Mapping) (Joey de Vries, 2016). A step-by-step implementation that shows acne, bias, peter-panning and PCF in pictures.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Ch. 7 Shadows). Shadow maps, biasing, filtering (PCF, PCSS, VSM) and cascades.
- [Real-World UE5 Optimization: Lighting & Shadows](https://www.youtube.com/watch?v=1uFR9lXrpyQ) (Tom Looman, 2026). Production audit of lighting and shadows in Far Far West (UE 5.8): Virtual Shadow Map invalidations, the Shadow Casters view mode, light draw distance and scalability.
- [GPU Profiling & Optimization in Unreal Engine 5 “Far Far West”](https://tomlooman.com/unreal-engine-optimization-farfarwest/) (Tom Looman, 2026). Written companion: GPU profiling CVars, Nanite masked foliage, WPO disable distance, and why distance-field shadows were turned off where Virtual Shadow Maps already cover distant shadows (`r.DistanceFieldShadowing 0`).
- [GPU Gems: Programming Techniques, Tips, and Tricks for Real-Time Graphics](https://developer.nvidia.com/gpugems/gpugems/contributors) (Randima Fernando (ed.), 2004, Ch. 11 Shadow Map Antialiasing; Ch. 12 Omnidirectional Shadow Mapping). Percentage-closer filtering for soft edges and cube shadow maps for point lights.
- [GPU Gems 3](https://developer.nvidia.com/gpugems/gpugems3/contributors) (Hubert Nguyen (ed.), 2007, Ch. 10 Parallel-Split Shadow Maps on Programmable GPUs; Ch. 8 Summed-Area Variance Shadow Maps). Splitting the view frustum into cascades, and filterable shadow maps for soft edges.
- [Foundations of Game Engine Development, Volume 2: Rendering](https://foundationsofgameenginedev.com/) (Eric Lengyel, 2019, §8.3 Shadow Maps (2D, cube, cascaded, depth offset)). All three common shadow-map types plus depth offset to fight acne.
- [Real-Time Shadows](https://www.routledge.com/Real-Time-Shadows/Eisemann-Schwarz-Assarsson-Wimmer/p/book/9781568814384) (Elmar Eisemann, Michael Schwarz, Ulf Assarsson, Michael Wimmer, 2011, Ch. Shadow Map Aliasing; Ch. Shadow Map Sampling; Ch. Filtered Hard Shadows). Why shadow maps alias, how to place samples (cascades, warping) and how to filter edges.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/shadow-maps

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
