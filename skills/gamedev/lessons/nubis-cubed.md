# Voxel clouds: Nubis³

Also called: voxel clouds, Nubis, dimensional profile, up-rez, NVDF, signed distance field, value erosion, volumetric clouds.

Build the cloud in a coarse 3D grid, then invent the fine detail while the ray passes. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/nubis-cubed/

## Symptoms

- clouds fall apart or look flat when the player flies into them
- clouds cannot have caves, arches or a specific silhouette
- voxel cloud memory explodes with resolution
- the ray march spends most steps in empty sky
- distant clouds boil with noise

## Use it when

Use it when the camera flies through or around clouds, or a quest needs one particular cloud shape, and the platform can spend a few milliseconds on them. For clouds seen only from the ground, the vertical profile method in the volumetric clouds lesson costs far less memory and no modeling.

## Not when

Do not use it for ground-only skies, on mobile or for a painted style. Do not start with a dense high-resolution grid: the memory grows with the cube of resolution, and detail should come from noise. Do not copy millisecond figures from a talk into a budget without measuring on your target.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Voxel resolution: memory against how much shape survives without noise
- Noise set and mip distance: detail up close and shimmer far away
- Distance field precision: steps wasted against surface artifacts
- Adaptive step growth: cost against missed thin wisps
- Cached light grid: render time against light that updates late
- Render resolution and near/far split: fill cost
- Art: a few reused, rotated cloud pieces can fill a sky

## Shipping bar

What a shipped version does that a first working version leaves out: Nubis³ grew and composited clouds offline, up-rezzed a coarse profile with a 128^3 four-channel noise, skipped empty space with a compressed distance field, cached summed sun density every 8 frames (also improving long shadows), and rendered clouds closer than 200 m at 480 x 270 and the rest at 960 x 540.

Signs of the first-try version, to look for in a render or a run:
- Density stored as one blurry 3D texture with no up-rez
- The same step size through empty sky and dense cloud
- Cloud interiors that look like fog

Measured cost: 2.2 to 4 ms for the voxel cloud ray march, and 25.166 MB for the voxel method's cloudscape, as given on the talk's slides for Guerrilla's development build.

From [Nubis³: Methods (and Madness) to Model and Render Immersive Real-Time Voxel-Based Clouds](https://advances.realtimerendering.com/s2023/Nubis%20Cubed%20(Advances%202023).pdf).

## Targets and checks

Fly a fixed camera path into, through and out of a cloud and record GPU time of the cloud pass at the target resolution. Show step counts: empty sky should take few. Compare the distance-field march against a fixed-step march for missed thin parts. Report texture memory per cloudscape. Look for popping between noise mips and boiling at distance. Runnable recipes: [visual](../../game-verify/visual.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Add flyable voxel clouds on top of a working volumetric cloud pass. Bake a coarse grid (start at 256 x 256 x 64) holding dimensional profile, detail type and density scale, plus a signed distance field of the cloud surface. In the march, step by max(sdf distance, a step that grows with the square root of distance), sample the modeling data only inside, and up-rez the profile with a 128^3 tiling noise (value erosion, wisps blending to billows), with a noise mip chosen by distance. Cache summed light density toward the sun in a low-resolution grid updated over several frames. Show debug views for SDF, profile, step count and light grid. Measure before raising resolution.

- **Unity:** HDRP's volumetric clouds are a layer system; voxel clouds need your own pass (Custom Pass or a renderer feature) marching a Texture3D, with BC-compressed 3D textures where the platform supports them.
- **Unreal:** The Volumetric Cloud material can sample volume textures for the density; Sparse Volume Textures hold imported VDB data for heterogeneous volumes. Check cost and support for your version.
- **Godot:** No built-in voxel clouds: march a Texture3D in a CompositorEffect compute pass with your own history.

## Traps

Storing final density at high resolution, which runs out of memory long before it looks sharp. Compressing the distance field so hard that steps overshoot and the surface shows artifacts, or so softly that rays crawl. Sampling the finest noise mip at every distance. Marching toward the sun with fine steps at every sample. Jittering far samples the same way as near ones, which makes distant clouds boil.

## In VR

A flying headset view makes the cloud's interior and parallax matter and also doubles the march. Render at reduced resolution and check that reprojection artifacts and per-eye noise do not shimmer. On standalone headsets use imposters or a painted sky.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Nubis³: Methods (and Madness) to Model and Render Immersive Real-Time Voxel-Based Clouds](https://advances.realtimerendering.com/s2023/Nubis%20Cubed%20(Advances%202023).pdf) (Andrew Schneider (Guerrilla), 2023). Modeling, up-rez code, lighting cache, distance-field marching and the memory and time tables.
- [Nubis, Cubed](https://www.guerrilla-games.com/read/nubis-cubed) (Guerrilla, 2023). The team's own summary of what the voxel system had to do and how long it took.
- [Nubis, Evolved: Real-time Volumetric Clouds for Skies, Environments, and VFX](https://advances.realtimerendering.com/s2022/SIGGRAPH2022-Advances-NubisEvolved-NoVideos.pdf) (Andrew Schneider (Guerrilla), 2022). The vertical profile and envelope methods the voxel version grows from.
- [The Real-Time Volumetric Superstorms of 'Horizon Forbidden West'](https://www.gdcvault.com/play/1028023/The-Real-Time-Volumetric-Superstorms) (Andrew Schneider (Guerrilla), 2022). Storm clouds, internal lightning and faster-moving clouds in the layer system.
- [The Real-time Volumetric Cloudscapes of Horizon: Zero Dawn](https://advances.realtimerendering.com/s2015/The%20Real-time%20Volumetric%20Cloudscapes%20of%20Horizon%20-%20Zero%20Dawn%20-%20ARTR.pdf) (Andrew Schneider and Nathan Vos (Guerrilla), 2015). Where the noise shapes and lighting terms started.
- [Understanding BCn Texture Compression Formats](https://www.reedbeta.com/blog/understanding-bcn-texture-compression-formats/) (Nathan Reed, 2012). What the block formats used for the voxel data cost in bytes and quality.
