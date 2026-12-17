# Real-time ray tracing

Also called: RTX, DXR, DirectX Raytracing, hardware ray tracing, BLAS, TLAS, acceleration structure, Vulkan ray tracing, RT cores, RayTracingAccelerationStructure, inline ray queries, two-level BVH.

Ray tracing finds what a ray hits by walking an acceleration structure instead of testing every triangle. GPUs use a two-level bounding volume hierarchy (BVH): a bottom-level structure (BLAS) per mesh holding its triangles, and a top-level structure (TLAS) holding instances of those meshes with transforms. Static meshes build their BLAS once; skinned or deforming meshes must refit or rebuild every frame, and the TLAS is rebuilt every frame. Games use hybrid rendering: rasterise primary visibility as usual, then trace rays only for effects raster does badly (shadows, reflections, GI, AO). The budget is rays per pixel: 1 ray per pixel at 1080p is about 2 million rays, or about 124 million rays per second at 60 fps, per effect. Pipeline ray tracing (DXR 1.0 / Vulkan ray tracing pipelines) uses shader tables to run per-material hit shaders; inline ray tracing (RayQuery in DXR 1.1) traces from any shader and is simpler for shadow or AO rays. The costs are BVH builds, incoherent memory access, and shading at hit points.

**Read first** [Ray Tracing Gems](https://doi.org/10.1007/978-1-4842-4427-2) by Eric Haines, Tomas Akenine-Moller (eds.). Free collection on DXR basics, ray offsets, BVH use, hybrid rendering and denoising from people who shipped RT games.

## When to use it

Use for effects screen-space methods get wrong: soft shadows from area lights, off-screen reflections, dynamic GI. Skip it on hardware without RT cores, on standalone VR and mobile, and when baked lighting already looks right.

## When not to use it

Don't add ray tracing for consoles' base mode, mobile, standalone VR, or GPUs without RT hardware, or when baked lighting already looks right. In Godot there is no built-in hardware ray tracing, so use SDFGI or VoxelGI. In Unity it is HDRP only, and HDRP is in maintenance mode (no new features planned), so don't start a new project around it without telling the person.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Add hybrid ray-traced shadows: keep rasterised G-buffer, build one BLAS per static mesh at load (prefer fast trace), refit skinned meshes each frame with full rebuilds every N frames, rebuild the TLAS each frame, and in a compute pass use inline ray queries (RayQuery) from each pixel toward one jittered point on the light with ACCEPT_FIRST_HIT_AND_END_SEARCH. Trace at 1 ray per pixel, mark alpha-tested geometry non-opaque only where needed, then denoise. Log BLAS build time, TLAS build time and trace time separately.

- **Unity:** HDRP only: enable DXR in the HDRP asset and use ray-traced shadows, reflections, AO and GI overrides; the RayTracingAccelerationStructure API is available for custom passes. Since Unity 6.5 HDRP is in maintenance mode (no new features planned) and URP has no ray-traced overrides.
- **Unreal:** Enable Support Hardware Ray Tracing; Lumen can use it for GI and reflections, plus ray-traced shadows and translucency. Use ProfileGPU and ray tracing debug views to find costly instances.
- **Godot:** No built-in hardware ray tracing in the stable release at time of writing; SDFGI and VoxelGI give ray-traced-style effects through software tracing of distance fields and voxels.

## Symptoms

- GPU frame time spikes when many skinned characters appear
- ray-traced shadows look noisy or speckled
- frame time scales with how many rough reflective surfaces are on screen
- foliage makes ray tracing much slower
- acne or dark speckles on surfaces with RT shadows

## Mistakes to avoid

Rebuilding every BLAS every frame instead of refitting or reusing. Marking all geometry non-opaque so every hit runs an any-hit shader. Tracing full-resolution reflections with full material shading on rough surfaces. No ray offset, causing self-intersection acne. Measuring trace time but ignoring BVH builds and the denoiser, which can cost as much.

## Check that it worked

Log BLAS build, TLAS build, trace and denoise times separately in the GPU profiler and compare the total with a budget you agree on first (for example 3 ms at 1080p, 60 fps). Render a flat plane with only the ray-traced shadow visible: no speckles (acne) should show. Capture RT on and off from a fixed camera. Compare refitting skinned meshes with full rebuilds, and report rays per pixel.

## In VR

Not practical on standalone headsets (no RT hardware, strict thermal budgets). On PC VR and PSVR2-class hardware, two eyes at high resolution and 90-120 Hz leave very little for rays; if used at all, keep it to low-resolution, low-ray-count effects like soft shadows for a few lights, and keep the denoiser stable between eyes.

## Sources

- [Ray Tracing Gems](https://doi.org/10.1007/978-1-4842-4427-2) (Eric Haines, Tomas Akenine-Moller (eds.), 2019). Free collection on DXR basics, ray offsets, BVH use, hybrid rendering and denoising from people who shipped RT games.
- [Hybrid Rendering for Real-Time Ray Tracing](https://media.contentapi.ea.com/content/dam/ea/seed/presentations/2019-ray-tracing-gems-chapter-25-barre-brisebois-et-al.pdf) (Colin Barre-Brisebois, Henrik Halen, Graham Wihlidal, Andrew Lauritzen, Jasper Bekkers, Tomasz Stachowiak, Johan Andersson, 2019). PICA PICA: which effects to rasterise, compute or trace, with budgets for shadows, reflections, AO and GI.
- [DirectX Raytracing (DXR) Functional Spec](https://microsoft.github.io/DirectX-Specs/d3d/Raytracing.html) (Microsoft, 2024). Authoritative definitions of BLAS/TLAS, shader tables, ray flags, and the inline raytracing (RayQuery) model.
- [Maximizing Parallelism in the Construction of BVHs, Octrees, and k-d Trees](https://doi.org/10.2312/EGGH/HPG12/033-037) (Tero Karras, 2012). Fast parallel BVH builds on the GPU, the kind of build behind per-frame acceleration structure updates.
- [An improved illumination model for shaded display](https://doi.org/10.1145/358876.358882) (Turner Whitted, 1980). The classic recursive ray tracer: shadow, reflection and refraction rays.
- [Video Series: Shiny Pixels and Beyond: Real-Time Ray Tracing at SEED](https://developer.nvidia.com/blog/video-series-shiny-pixels-and-beyond-real-time-raytracing-at-seed/) (NVIDIA, 2018). The GDC 2018 SEED talk in video form: early hybrid RT with half-resolution reflections and spatiotemporal filtering.
- [Hardware Ray Tracing in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/hardware-ray-tracing-in-unreal-engine) (Epic Games, 2024). Which effects use hardware RT in UE5, project settings and performance notes.
- [Ray Tracing in One Weekend](https://raytracing.github.io/books/RayTracingInOneWeekend.html) (Peter Shirley, Trevor David Black & Steve Hollasch, 2025, Rays, a Simple Camera, and Background). Follow a primary ray from a pixel through a virtual camera into the scene.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/ray-tracing

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
