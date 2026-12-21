# Screen-space reflections

Also called: SSR, screen-space reflections, stochastic SSR, SSSR, Hi-Z tracing, reflection probe fallback, screen space ray tracing.

Reflect what is already on screen by marching rays through the depth buffer. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/screen-space-reflections/

## Symptoms

- reflections disappear when looking down
- reflections cut off at the screen edge
- black holes in floor reflections
- reflections stretch into vertical streaks
- objects behind a pillar are missing from the reflection

## Use it when

Use SSR for wet streets, polished floors, calm water and glossy cars, where reflections of nearby dynamic objects sell the scene. Pair it with reflection probes or ray-traced reflections for what is off screen. Skip it on mostly rough materials, in top-down games where the reflected rays leave the screen almost at once, and on low-end hardware.

## Not when

Do not use SSR as the only reflection source; it has nothing for off-screen content. Skip it for mostly rough scenes, top-down cameras and mobile GPUs. For a single large flat mirror or water plane, a planar reflection is more correct.

## Targets and checks

Render a debug mask of hit (green) and miss (red) pixels; tilting the camera down should increase misses, and every miss must show the probe, never black. Move an object toward the screen edge and confirm its reflection fades out smoothly. Check thin objects (poles, railings) for streaks and lower thickness until they are gone. Time the pass: half-resolution SSR with 48 steps should be about 1 ms at 1080p on console-class hardware. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Implement screen-space reflections as a pass after the opaque lighting, reading HDR color, linear depth and normals (plus roughness). For each pixel with reflectance above a threshold, reflect the view vector, then march in screen space with a perspective-correct DDA (McGuire and Mara 2014) or a Hi-Z traversal: max 32-64 steps at half resolution, stride growing with distance, and a thickness test (hit when ray depth is behind the stored depth by less than thickness). Refine the hit with 4-6 binary search steps. Fade the result by distance to the screen edges, by ray length, and where the reflected ray faces the camera. Blend over the reflection probe or sky with the Fresnel term; never return black on a miss. For rough surfaces jitter the ray by the GGX lobe and resolve with a spatial and temporal filter. Expose max steps, thickness, max distance and edge fade.

- **Unity:** HDRP: Screen Space Reflection override (Algorithm Approximation or PBR Accumulation, Minimum Smoothness, Object Thickness, Screen Edge Fade Distance, Max Ray Steps); fallback to reflection probes and sky. URP has no built-in SSR in Unity 6; use reflection probes or a renderer feature.
- **Unreal:** With Lumen, reflections are traced and SSR is the cheap first step; without Lumen, Post Process Volume > Screen Space Reflections (Intensity, Quality, Max Roughness). `r.SSR.Quality` 0-4 sets steps. Reflection Captures fill the misses.
- **Godot:** Environment > SSR (Forward+ only): Max Steps, Fade In, Fade Out, Depth Tolerance. ReflectionProbe nodes and the sky fill the misses. Not available in the Mobile and Compatibility renderers.

## Traps

Returning black when the ray misses, so reflections have holes; always fall back to a probe. No edge fade, so reflections snap off at the screen border. Thickness too large, so rays hit thin objects they passed behind and reflections stretch into streaks. Marching at full resolution with 128 steps on every pixel, including rough ones that need no sharp reflection. Using it as the only reflection source in a scene that the camera views from above.

## In VR

SSR is risky in VR: each eye sees a different screen, so rays that hit in one eye miss in the other and reflections disagree between eyes. Prefer probes, planar reflections for one water plane, or ray tracing.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Efficient GPU Screen-Space Ray Tracing](https://jcgt.org/published/0003/04/04/) (Morgan McGuire, Michael Mara, 2014). Perspective-correct DDA marching in screen space so every step moves one pixel, with complete shader code and the thickness test.
- [Stochastic Screen-Space Reflections](https://advances.realtimerendering.com/s2015/Stochastic%20Screen-Space%20Reflections.pptx) (Tomasz Stachowiak (Frostbite, EA), 2015). Glossy SSR for Mirror's Edge Catalyst: importance-sampled rays, hit reuse between neighbors, Hi-Z tracing and temporal resolve.
- [Reflections and Volumetrics of Killzone Shadow Fall](https://advances.realtimerendering.com/s2014/valient/Valient_Siggraph14_Killzone.pptx) (Michal Valient (Guerrilla Games), 2014). A shipped PS4 reflection system that layers SSR over local cube maps, with the fallback rules between them.
- [FidelityFX Stochastic Screen Space Reflections (SSSR)](https://gpuopen.com/fidelityfx-sssr/) (AMD GPUOpen, 2020). Open-source, production-quality Hi-Z SSR with denoising, ready to drop into an engine.
- [Screen Space Reflections in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/screen-space-reflections-in-unreal-engine) (Epic Games, 2025). Quality and Max Roughness settings and how SSR combines with Lumen and reflection captures.
- [Use the screen space reflection (SSR) override](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.0/manual/Override-Screen-Space-Reflection.html) (Unity Technologies, 2025). HDRP's PBR Accumulation and Approximation algorithms, object thickness, edge fade and the fallback hierarchy.

Shipped games:

- **Killzone Shadow Fall**: Each reflection tries the screen first, then a cubemap placed by an artist, then a background cubemap. A miss falls through to the next one, so there is always something to show. The half-resolution ray trace took about 0.73 ms on PS4. [Reflections and Volumetrics of Killzone Shadow Fall](https://advances.realtimerendering.com/s2014/valient/Valient_Siggraph14_Killzone.pptx)
