# Ambient occlusion

Also called: AO, SSAO, HBAO, HBAO+, GTAO, XeGTAO, SAO, screen-space ambient occlusion, ground truth AO, contact darkening, distance field ambient occlusion, RTAO.

Ambient occlusion (AO) estimates how much of the sky or ambient light each point can see. Creases, corners and contact points see less, so they get darker. Screen-space AO (SSAO) samples the depth buffer around each pixel and counts how many samples are blocked. It is cheap (often run at half resolution) but only knows what is on screen: geometry behind or outside the view casts nothing, edges get dark halos, and the result changes as the camera turns. HBAO marches along a few directions in the depth buffer to find the horizon angle, which is more accurate per sample. GTAO integrates the horizon angles with a cosine weight to match ground-truth AO closely, and adds a multi-bounce fit so bright surfaces do not get as dark. Ray-traced AO casts short rays (say 0.5-2 m) against the real scene, so off-screen and hidden geometry occludes correctly, but needs a denoiser at 1 ray per pixel. AO should only darken ambient/indirect light, never direct sunlight.

**Read first** [Practical Real-Time Strategies for Accurate Indirect Occlusion](https://research.activision.com/publications/archives/practical-real-time-strategies-for-accurate-indirect-occlusion) by Jorge Jimenez, Xian-Chun Wu, Angelo Pesce, Adrian Jarabo. GTAO: horizon-based AO that matches ray-traced ground truth, a multi-bounce fit, and specular occlusion, all within a console budget.

## When to use it

Almost every 3D game with ambient or probe lighting benefits. Bake AO into textures or lightmaps for static detail. Use SSAO/GTAO for dynamic objects and contact. Use ray-traced AO only when you already have ray tracing in the frame and the screen-space artifacts are visible.

## When not to use it

Don't add screen-space AO to flat-shaded or heavily stylized scenes, or on top of baked AO, because corners get double dark. On mobile and standalone VR it is often too expensive; bake it. Don't turn on ray-traced AO when ray-traced GI or Lumen is already in the frame. If the picture looks flat, look at the lighting and the contrast before adding AO.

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

## Check that it worked

Switch to the AO-only debug view and check the values: white on open surfaces, dark only in creases. Compare a directly lit area with AO on and off; the pixel difference must stay under 1% because AO only darkens ambient light. Take screenshots at 1 m and 5 m from the same crease to confirm the radius is in world units, and measure the AO pass at 1080p on the target GPU (aim for 1 ms or less).

## Variants

AO methods from baked to ray-traced, plus the AO-derived terms (bent normals, specular occlusion, micro-shadowing) that stop occluded areas from glowing.

- **Baked AO** (1998 →): Computed offline by tracing rays, stored in lightmaps or in a texture channel of each asset. Cost: free at run time. Good: exact, noise-free. Watch out: static only: moving objects neither receive nor cast it.
- **Bent normals** (2002 →): Store the average unoccluded direction next to the occlusion value, and use it instead of the surface normal when looking up diffuse sky or probe light. Cost: low; one extra vector from the bake or AO pass. Good: ambient light takes the color of the open sky, not of the occluded side, and leaks less. Watch out: only for ambient light, never direct light; needs the extra data stored or output; mixing with normal maps needs care.
- **SSAO** (2007, Crytek): For each pixel, test a handful of random points in a sphere around it against the depth buffer; the fraction behind the depth is the occlusion. Cost: low. Good: any scene, no precomputation. Watch out: gray self-occlusion on flat walls, dark halos around objects, only sees what is on screen.
- **HBAO / HBAO+** (2008, NVIDIA): March the depth buffer in several directions to find the horizon angle in each; the sky above the horizons is open. Cost: medium. Good: far fewer artifacts than sphere sampling, crisper contact shadows. Watch out: still screen-space; HBAO+ trades some quality for speed with interleaved sampling.
- **SAO (scalable AO)** (2012, NVIDIA): Alchemy-style obscurance that reads a mip-mapped depth buffer, so wide radii cost the same as small ones. Cost: low–medium. Good: large radius at a fixed cost. Watch out: an obscurance approximation, not a physically weighted integral.
- **Specular occlusion** (2014, Frostbite): Turn the AO value into a specular occlusion that also depends on roughness and view angle, then multiply reflection-probe light by it. Plain AO is too wide for a glossy lobe. Cost: a few operations in the lighting shader; no extra pass. Good: stops reflection probes from glowing inside crevices, using AO you already have. Watch out: an empirical fit, not physical; on very smooth surfaces SSR or ray-traced reflections are a better answer.
- **GTAO** (2016, Activision): Horizon-based, but the inner integral is solved analytically and cosine-weighted, so it matches a ray-traced reference; spread over frames with temporal and spatial filtering. Adds a multi-bounce fit and specular occlusion. Cost: medium. Good: close to ground truth, stable, the current default in many engines. Watch out: screen-space: off-screen and hidden occluders are still missing.
- **Micro-shadowing** (2016, Naughty Dog): Treat the baked AO value as a cone angle. When the light arrives lower than the edge of that cone, fade the direct light out softly, mostly near the light terminator. Cost: a few operations in the material or lighting shader. Good: fills small cracks that the low-poly mesh and normal map cannot shadow, so direct light looks less flat. Watch out: approximate: AO plus a normal is not enough data, as the authors say; it needs consistent AO maps.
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

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/ambient-occlusion

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
