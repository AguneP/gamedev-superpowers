# Ambient occlusion

Ambient occlusion (AO) estimates how much of the sky or ambient light each point can see. Creases, corners and contact points see less, so they get darker. Screen-space AO (SSAO) samples the depth buffer around each pixel and counts how many samples are blocked. It is cheap (often run at half resolution) but only knows what is on screen: geometry behind or outside the view casts nothing, edges get dark halos, and the result changes as the camera turns. HBAO marches along a few directions in the depth buffer to find the horizon angle, which is more accurate per sample. GTAO integrates the horizon angles with a cosine weight to match ground-truth AO closely, and adds a multi-bounce fit so bright surfaces do not get as dark. Ray-traced AO casts short rays (say 0.5-2 m) against the real scene, so off-screen and hidden geometry occludes correctly, but needs a denoiser at 1 ray per pixel. AO should only darken ambient/indirect light, never direct sunlight.

## When to use it

Almost every 3D game with ambient or probe lighting benefits. Bake AO into textures or lightmaps for static detail. Use SSAO/GTAO for dynamic objects and contact. Use ray-traced AO only when you already have ray tracing in the frame and the screen-space artifacts are visible.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Implement GTAO at half resolution: for each pixel, take 2-4 slice directions (rotated per pixel with blue noise and per frame), march up to a fixed world radius (~1 m, clamped in pixels) in both directions to find the max horizon angles, integrate the cosine-weighted visible arc analytically, apply the multi-bounce albedo fit, then denoise with a depth-aware spatial blur and temporal accumulation. Multiply AO only into indirect diffuse and specular occlusion, not direct lights.

- **Unity:** URP: Screen Space Ambient Occlusion renderer feature. HDRP: Ambient Occlusion override (GTAO-based) with an optional ray-traced mode. Bake AO into lightmaps for static scenes.
- **Unreal:** Screen-space AO in the post-process volume; Lumen provides its own short-range occlusion when enabled. Hardware ray-traced AO exists but is mostly replaced by Lumen.
- **Godot:** SSAO and SSIL in the Environment resource (Forward+ only); LightmapGI can bake AO for static meshes.

## Symptoms

- objects look like they float above the ground
- dark halos around characters against the sky or distant walls
- corner darkening appears and disappears as the camera turns
- AO gets much stronger when the camera moves close
- sunlit surfaces look dirty

## Mistakes to avoid

Applying AO to direct lighting so sunlit areas get dirty smudges. A radius in pixels rather than world units, so AO grows when the camera gets close. Dark halos around characters against distant backgrounds from no depth falloff. Ignoring that SSAO vanishes when the occluder leaves the screen edge. Stacking baked AO, SSAO and RTAO on the same surface and getting double-dark corners.

## Variants

Every AO method answers the same question (how much of the sky above this point is blocked?) with a different trade between cost, stability and what it can see.

- **Baked AO** (1998 →): Computed offline by tracing rays, stored in lightmaps or in a texture channel of each asset. Cost: free at run time. Good: exact, noise-free. Watch out: static only: moving objects neither receive nor cast it.
- **SSAO** (2007, Crytek): For each pixel, test a handful of random points in a sphere around it against the depth buffer; the fraction behind the depth is the occlusion. Cost: low. Good: any scene, no precomputation. Watch out: gray self-occlusion on flat walls, dark halos around objects, only sees what is on screen.
- **HBAO / HBAO+** (2008, NVIDIA): March the depth buffer in several directions to find the horizon angle in each; the sky above the horizons is open. Cost: medium. Good: far fewer artifacts than sphere sampling, crisper contact shadows. Watch out: still screen-space; HBAO+ trades some quality for speed with interleaved sampling.
- **SAO (scalable AO)** (2012, NVIDIA): Alchemy-style obscurance that reads a mip-mapped depth buffer, so wide radii cost the same as small ones. Cost: low–medium. Good: large radius at a fixed cost. Watch out: an obscurance approximation, not a physically weighted integral.
- **GTAO** (2016, Activision): Horizon-based, but the inner integral is solved analytically and cosine-weighted, so it matches a ray-traced reference; spread over frames with temporal and spatial filtering. Adds a multi-bounce fit and specular occlusion. Cost: medium. Good: close to ground truth, stable, the current default in many engines. Watch out: screen-space: off-screen and hidden occluders are still missing.
- **XeGTAO** (2021, Intel): An open-source, documented GTAO implementation with bent normals and a denoiser, ready to drop into an engine. Cost: medium. Good: readable reference code with tuning notes. Watch out: same screen-space limits as GTAO.
- **Distance-field AO** (2014, Unreal Engine 4): Cone-trace precomputed signed distance fields of meshes instead of the depth buffer, so occluders behind the camera still count. Cost: medium. Good: sees off-screen geometry, soft large-scale occlusion. Watch out: only static, rigid meshes; small details are lost at distance-field resolution.
- **Ray-traced AO** (2018 →): Short rays against the scene's BVH, one or a few per pixel, then a denoiser. Cost: high. Good: correct for off-screen and hidden geometry, moving objects included. Watch out: needs RT hardware and a denoiser; noise and ghosting if under-sampled.

## In VR

Screen-space AO can differ between the two eyes because each eye sees different depth edges, which shows up as shimmer; use a stable world-space radius, temporal filtering and keep it subtle. Standalone VR usually relies on AO baked into textures or lightmaps.

## Sources

- [Practical Real-Time Strategies for Accurate Indirect Occlusion](https://research.activision.com/publications/archives/practical-real-time-strategies-for-accurate-indirect-occlusion) (Jorge Jimenez, Xian-Chun Wu, Angelo Pesce, Adrian Jarabo, 2016). GTAO: horizon-based AO that matches ray-traced ground truth, a multi-bounce fit, and specular occlusion, all within a console budget.
- [Finding next gen: CryEngine 2](https://doi.org/10.1145/1281500.1281671) (Martin Mittring, 2007). Introduced screen-space ambient occlusion as shipped in Crysis.
- [Image-space horizon-based ambient occlusion](https://doi.org/10.1145/1401032.1401061) (Louis Bavoil, Miguel Sainz, Rouslan Dimitrov, 2008). HBAO: marching the depth buffer to find horizon angles, the step between SSAO and GTAO.
- [An ambient light illumination model](https://doi.org/10.1007/978-3-7091-6453-2_5) (S. Zhukov, A. Iones, G. Kronin, 1998). The 'obscurance' model that ambient occlusion grew from: ambient light reduced by nearby geometry within a distance.
- [Ray Tracing Gems](https://doi.org/10.1007/978-1-4842-4427-2) (Eric Haines, Tomas Akenine-Moller (eds.), 2019). Free book on real-time ray tracing with DXR; the place to start before replacing screen-space AO with traced rays plus a denoiser.
- [Hardware Ray Tracing in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/hardware-ray-tracing-in-unreal-engine) (Epic Games, 2024). What ray-traced effects (shadows, AO, reflections, translucency) cost and how they are configured in a shipping engine.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/ambient-occlusion
