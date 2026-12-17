# Volumetric fog and light shafts

Also called: god rays, crepuscular rays, volumetric lighting, froxel, froxels, light scattering, height fog, Exponential Height Fog, FogVolume, volumetric light, godrays, sunbeams.

Ordinary fog blends a surface toward a color by distance. Volumetric fog treats the air as a material: every bit of space can absorb and scatter light, so a spotlight shows a cone, a window casts shafts and a shadow carves a dark wedge through haze. Each point has a density (how much light it removes per meter), a color (albedo) and a phase function that says whether it scatters forward toward you, as haze does around the sun. The standard real-time method is a froxel grid. Cut the camera's view frustum into a 3D grid of small cells (frustum voxels), spaced more finely near the camera. Bart Wronski's Assassin's Creed IV talk (2014) used grids around 160x90x64-128 and about 1.1 ms. Hillaire's Frostbite version (2015) used 8x8-pixel tiles and 64 depth slices. A compute shader fills each cell with density and the light that scatters in, using shadow maps. A second pass adds the cells up along depth, in a way that conserves energy. Surfaces then read the result with one 3D texture lookup. Because the grid is coarse, the position is jittered every frame and blended with the reprojected previous frame. The cheap alternative is a screen-space radial blur from the light (Mitchell, 2007), which needs the light on screen.

**Read first** [Volumetric Fog: Unified Compute Shader Based Solution to Atmospheric Scattering](https://advances.realtimerendering.com/s2014/wronski/bwronski_volumetric_fog_siggraph2014.pdf) by Bartlomiej Wronski (Ubisoft Montreal). The froxel method as shipped in Assassin's Creed IV: grid sizes, exponential depth, shadow sampling, the integration pass and the costs (about 1.1 ms). Temporal reprojection is described as an extension after the game.

## When to use it

Use it when light and shadow in the air are part of the look and the lights can change: indoor shafts through windows, spotlights in dust, forests with haze, caves and horror corridors, sunsets over a valley. It is the right tool when fog must react to dynamic lights and shadows and when the density varies from place to place, such as a local mist bank. Do not use it for plain distance haze that never meets a light: exponential height fog is almost free. For a single, fixed god ray, a soft additive cone mesh or a baked card is cheaper and easier to art direct. Use the screen-space radial blur only when the light is always on screen, such as a sun over a horizon. On mobile and standalone VR, plan on baked or faked shafts.

## When not to use it

Do not use froxel fog for plain distance haze; exponential height fog costs almost nothing. Do not enable shadows for many point lights inside the volume. For one fixed shaft through a window, a soft additive cone or card is cheaper and easier to control. If the sun is always on screen, a screen-space radial blur may be all you need. On weak hardware, plan to bake or fake the fog.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Build a froxel volumetric fog. Create two RGBA16F 3D textures of 160x90x64 (scatter RGB, extinction A), with exponential depth slices out to 64 m. Per frame in compute: (1) per froxel, jitter the sample position with a Halton sequence, compute world position, density = 0.02 to 0.05 per meter times a height falloff, albedo 0.9; (2) add the sun with its shadow cascades times a Henyey-Greenstein phase (g = 0.2); (3) blend with the reprojected history (about 90 percent history); (4) integrate front to back with S = (Ls - Ls * exp(-sigma * dz)) / sigma and a running transmittance; (5) in the composite, color = color * T + S. Debug views: one slice, density only, history on and off.

- **Unity:** HDRP: add a Fog override to a Volume and enable Volumetric Fog; set Albedo, Volumetric Fog Distance, Anisotropy, Denoising Mode (None, Reprojection, Gaussian or Both) and Slice Distribution Uniformity (0 is exponential). Fog Control Mode Balance exposes a Volumetric Fog Budget and a Resolution Depth Ratio; Manual exposes Screen Resolution Percentage and Volume Slice Count. Add Local Volumetric Fog objects for banks of mist, and use each light's volumetric settings. URP in Unity 6 has no official volumetric fog; community packages exist, so check their license and Unity version before relying on one.
- **Unreal:** Exponential Height Fog > Volumetric Fog: enable it, set View Distance, Scattering Distribution (anisotropy), Albedo, Emissive and Extinction Scale. Lights have Volumetric Scattering Intensity and Cast Volumetric Shadow (point and spot lights with shadows cost about three times more). Cvars (5.4 source defaults): r.VolumetricFog.GridPixelSize 16, r.VolumetricFog.GridSizeZ 64 (128 at the highest scalability), r.VolumetricFog.HistoryWeight 0.9. Local Fog Volume actors add mist banks. For a cheaper sun shaft use the Directional Light's Light Shaft Occlusion and Light Shaft Bloom.
- **Godot:** Forward+ only. Environment > Volumetric Fog: volumetric_fog_enabled, density (0.05), albedo, emission, anisotropy (0.2), length (64), detail_spread (2.0), gi_inject, ambient_inject, sky_affect, and temporal_reprojection_enabled with amount 0.9. Add FogVolume nodes (Ellipsoid, Cone, Cylinder, Box or World) with a FogMaterial for local fog, even negative density to carve holes. Light3D light_volumetric_fog_energy controls how much each light feeds the fog. Project Settings rendering/environment/volumetric_fog/volume_size and volume_depth (64 each) set the froxel resolution.

## Symptoms

- i want visible light shafts through a window or trees
- fog does not react to my lights or shadows
- volumetric fog shows visible slices or flickers
- volumetric fog costs too many milliseconds
- god rays disappear when the sun leaves the screen

## Mistakes to avoid

Adding the integrated light on top of the scene without multiplying the scene by the transmittance, so the fog only brightens and never hides. Summing slices as scatter times thickness, which blows up at high density; use the closed-form slice integral. No jitter or temporal blending, so the grid shows as slices and flickers; or too much history, leaving ghost trails when the camera or a light moves. Letting every point light cast a volumetric shadow, which multiplies the cost. A grid too coarse near the camera, so shafts look blocky at the player's eye. A hard seam where the fog volume ends at its maximum distance.

## Check that it worked

Test the extinction first: with a uniform density of 0.05 per meter and no lights, a white surface 10 meters away should show a transmittance of exp(-0.5), about 0.607, so its pixel value should be within 2 percent of 0.607 times the unfogged value. Raise the density to 10 per meter and confirm no pixel exceeds the light radiance times albedo (energy conservation). Freeze the camera and measure frame-to-frame brightness noise with jitter on: it should be under about 1 percent after the temporal blend. Time the passes with a GPU timer at 1080p and compare 8 and 16 pixel tiles; plan for about 1 to 3 ms at 8 pixels on a desktop GPU.

## Variants

Ways to get light shafts and fog, cheapest first.

- **Exponential height fog** (2006): Fog density falls off exponentially with height. Integrate it in closed form along each view ray, in the pixel shader, with no volume and no ray march. Cost: a few operations per pixel. Good: smooth, noise-free distance and valley fog for almost nothing; the cheapest fog that still looks like fog. Watch out: one global layer: no local density, no light shafts, no shadows in the fog, no per-light scattering.
- **Screen-space radial blur** (2007): Blur the bright, unoccluded sky pixels along rays toward the light's screen position. Cost: One full-screen pass with tens of samples per pixel.. Good: Cheap and works on old hardware.. Watch out: Needs the light on screen; no real density or shadowed local fog..
- **Froxel volume (compute)** (2014): A 3D grid in the view frustum holds density and in-scattered light; integrate along depth and sample from surfaces. Cost: About 1 ms on 2013 consoles in AC IV.. Good: Works for any number of lights, shadows and local density, fully dynamic.. Watch out: Coarse grid needs jitter and temporal filtering; memory and tuning..
- **Physically based unified volumes** (2015): Describe all participating media (fog, smoke, particles) with scattering, absorption and phase, and put them in one froxel grid. Cost: About 0.8 to 3 ms on PS4 at 900p, depending on tile size.. Good: Energy conserving, artist parameters match physical ones, particles and fog share lighting.. Watch out: More setup; cost scales with grid resolution..

## In VR

A froxel grid is computed per eye or for a wide shared frustum, so the cost doubles or the grid gets coarser. Use larger tiles and fewer slices on mobile VR or bake the shafts. Temporal reprojection artifacts (ghosting, shimmer) are more visible and more uncomfortable in a headset; keep history blending conservative and test with fast head turns.

## Sources

- [Volumetric Fog: Unified Compute Shader Based Solution to Atmospheric Scattering](https://advances.realtimerendering.com/s2014/wronski/bwronski_volumetric_fog_siggraph2014.pdf) (Bartlomiej Wronski (Ubisoft Montreal), 2014). The froxel method as shipped in Assassin's Creed IV: grid sizes, exponential depth, shadow sampling, the integration pass and the costs (about 1.1 ms). Temporal reprojection is described as an extension after the game.
- [Physically Based and Unified Volumetric Rendering in Frostbite](https://www.slideshare.net/slideshow/physically-based-and-unified-volumetric-rendering-in-frostbite/51840934) (Sébastien Hillaire (DICE), 2015). A physically based version: scattering, absorption, albedo and phase parameters, 8x8-pixel froxels, Halton jitter with a temporal filter, and the energy-conserving slice integral. PS4 costs at 900p are given for 8x8 and 16x16 tiles. The original deck is a PPTX on the course page.
- [Volumetric Light Scattering as a Post-Process (GPU Gems 3, ch. 13)](https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-13-volumetric-light-scattering-post-process) (Kenny Mitchell, 2007). The screen-space radial blur toward the light, with decay, weight, exposure and density parameters, and its limit: the light has to be on screen.
- [Volumetric Fog in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/volumetric-fog-in-unreal-engine) (Epic Games, 2025). Exponential Height Fog's Volumetric Fog options (View Distance, Scattering Distribution, Albedo, Extinction Scale), per-light Volumetric Scattering Intensity and Cast Volumetric Shadow, and the GridSizeZ quality knob.
- [Using Light Shafts in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/using-light-shafts-in-unreal-engine) (Epic Games, 2025). The cheaper screen-space light shafts on a directional light: Occlusion and Bloom settings, and the limit that the sun can be only slightly off screen.
- [Fog Volume override reference (HDRP)](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.0/manual/fog-volume-override-reference.html) (Unity Technologies, 2025). Volumetric Fog toggle, Albedo, Volumetric Fog Distance, Anisotropy, Denoising Mode, Slice Distribution Uniformity and the Balance and Manual control modes in HDRP.
- [Local Volumetric Fog reference (HDRP)](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.0/manual/local-volumetric-fog-volume-reference.html) (Unity Technologies, 2025). Fog boxes with Blend Distance, Size, a 3D Density Mask Texture, Blending Mode and Priority for mist banks and local effects.
- [Volumetric fog and fog volumes](https://docs.godotengine.org/en/stable/tutorials/3d/volumetric_fog.html) (Godot Engine contributors, 2025). Environment volumetric fog (density, albedo, anisotropy, length, temporal reprojection), FogVolume nodes with FogMaterial, per-light fog energy, and the Forward+ requirement.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Ch. 14 Volumetric and Translucency Rendering). The theory of absorption, scattering and phase functions that froxel fog implements, and how it relates to participating media in games.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/volumetric-fog

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
