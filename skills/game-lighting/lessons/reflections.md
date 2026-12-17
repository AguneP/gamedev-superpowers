# Reflections

Also called: reflection probes, reflection captures, SSR, screen space reflections, planar reflections, cubemap reflections, box projection, parallax-corrected cubemaps, Lumen Reflections, ray-traced reflections, mirror rendering, stochastic SSR.

Glossy and mirror surfaces need to show what is around them. Reflection probes (cube maps) capture the scene from one point into six faces, prefiltered into mip levels for rough surfaces. They are cheap to sample but only correct at the capture point; parallax correction with a box or sphere proxy helps in rooms. Screen-space reflections (SSR) ray-march the depth buffer in the reflected direction. They line up perfectly with on-screen geometry, but anything off-screen, behind an object or facing away from the camera cannot be reflected, so reflections cut off at screen edges and vanish when you look down. SSR must fall back to probes where the ray fails. Ray-traced reflections trace real rays against the scene, so they work off-screen, but each hit needs shading (materials, lights, shadows), which is the expensive part. Common budgets are half resolution, rays only on surfaces below a roughness cutoff, and a denoiser for glossy results.

**Read first** [Efficient GPU Screen-Space Ray Tracing](https://jcgt.org/published/0003/04/04/) by Morgan McGuire, Michael Mara. Clear explanation of marching the depth buffer in screen space (DDA), thickness, and why rays fail. Free, with code.

## When to use it

Probes always, as the fallback. SSR for wet floors, water and polished surfaces seen at grazing angles in third- or first-person games. Ray-traced reflections for mirrors, glass and off-screen content on RT-capable PC and console hardware.

## When not to use it

Don't turn on screen-space or ray-traced reflections everywhere. Matte surfaces (roughness above about 0.4) look the same with a probe, and mobile and VR usually can't afford more than probes. Use planar reflections only for a single flat mirror or water surface, since each one costs a second render. In a mostly matte level, well-placed box-projected probes are enough.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Layer reflections: per-room box-projected reflection probes as the base, SSR (hierarchical depth march, max ~64 steps, thickness test, fade near screen edges and for rays pointing at the camera) blended over them, and ray-traced reflections only on surfaces with roughness below ~0.4, traced at half resolution and denoised. Normalize probe brightness against the local lighting so reflections do not glow in dark corners.

- **Unity:** Reflection Probes (baked, realtime or custom) with Box Projection; HDRP adds SSR and ray-traced reflections in the Screen Space Reflection override.
- **Unreal:** Lumen Reflections by default (screen traces, then distance-field or hardware RT, Hit Lighting for highest quality); Sphere/Box Reflection Captures and SSR when Lumen is off.
- **Godot:** ReflectionProbe nodes with box projection and Once/Always update; SSR in the Environment (Forward+); VoxelGI and SDFGI also feed rough reflections.

## Symptoms

- reflections in puddles disappear when looking down
- reflections cut off at the edge of the screen
- indoor floors reflect the bright sky
- a reflection slides across the floor as the player walks
- a mirror shows nothing behind the player

## Mistakes to avoid

SSR with no fallback, leaving black holes where rays fail. A hard cut-off at the screen edge instead of a fade. One global sky cube map used indoors, making interiors glow. Probes captured with the wrong exposure or before lighting is final. Tracing ray-traced reflections on every rough surface where a probe would look the same.

## Check that it worked

Set up a reflective floor with an object just off screen and compare SSR on and off: count pixels in the reflective area with luminance under 0.01, which should be 0 (no black holes where rays fail). Pitch the camera down and sweep objects across the screen edge to check the reflection fades instead of cutting. Measure each technique's GPU time separately, and compare a probe's average brightness with the room's lighting; they should be within about 2x.

## Variants

Reflection methods trade correctness for cost; shipped games layer several and fall back from one to the next.

- **Environment / cube maps** (1976): Look up a pre-rendered image of the surroundings by the reflected direction. Cost: very low. Good: cheap, stable, works on rough surfaces with prefiltered mips. Watch out: assumes the environment is infinitely far: reflections slide and do not line up.
- **Parallax-corrected probes** (2012): Intersect the reflected ray with a proxy box around the probe before the lookup, so the reflection lines up with the room. Cost: low. Good: convincing interiors from baked probes. Watch out: only correct for box-like rooms; static content.
- **Planar reflections** (1990s →): Render the scene a second time from a camera mirrored in the plane. Cost: high (a second scene render). Good: exact for one flat surface such as water or a mirror. Watch out: one plane per extra render; doubles draw calls.
- **Screen-space reflections** (2011 →): March the reflected ray through the depth buffer and reuse the color where it hits. Cost: medium. Good: dynamic, contact-correct reflections of what is on screen. Watch out: anything off screen or hidden is missing; needs a probe fallback.
- **Hi-Z screen-space reflections** (2014): Build a max-depth mip chain of the depth buffer. The ray takes large steps through empty space and drops to finer mips only near a surface. The chapter also cone-traces the color pyramid for glossy blur. Cost: medium; the mip build plus fewer samples per ray than a linear march. Good: long rays stay affordable, and rough surfaces get blurrier reflections with distance. Watch out: same screen-space gaps as plain SSR; the fast tracer and the cone tracer want different step patterns.
- **Stochastic SSR** (2015, Frostbite): Importance-sample rough reflections with a few rays per pixel, reuse neighbors' rays and filter over time. Cost: medium. Good: glossy reflections that match the material roughness. Watch out: screen-space limits remain; temporal noise.
- **Ray-traced reflections** (2018 →): Trace reflection rays against the BVH, shade the hits, and denoise; often hybrid with SSR first. Cost: high. Good: off-screen and hidden objects reflect correctly. Watch out: shading the hit points is expensive; needs simplified materials and a denoiser.
- **Hybrid SSR with ray-traced fallback** (2018 →): Trace the screen first, which is cheap and exact for what is visible. Rays that miss or leave the screen continue in the world (hardware rays or distance fields), and probes catch what is left. Lumen works this way. Cost: high but adaptive; expensive rays only where screen traces fail. Good: off-screen and hidden surfaces appear, and on-screen detail stays sharp. Watch out: visible seams where the tracers disagree; needs ray-tracing hardware or distance fields, plus denoising and tuning.

## In VR

SSR is risky in VR: each eye sees different on-screen content, so reflections can differ between eyes and break stereo fusion. Prefer parallax-corrected probes and baked reflections; on standalone, a few low-resolution probes are the realistic budget. Planar or ray-traced mirrors cost a full extra view per eye.

## Shipped games

- **Portal (2007)**: Seeing through a portal means rendering the scene again from a virtual camera behind the other portal. Moving the near plane onto the portal surface with an oblique projection keeps objects behind the portal from showing up, without an extra clip plane. Recursion depth is capped for cost. [Oblique View Frustum Depth Projection and Clipping](https://terathon.com/lengyel/Lengyel-Oblique.pdf)

## Sources

- [Efficient GPU Screen-Space Ray Tracing](https://jcgt.org/published/0003/04/04/) (Morgan McGuire, Michael Mara, 2014). Clear explanation of marching the depth buffer in screen space (DDA), thickness, and why rays fail. Free, with code.
- [Stochastic Screen-Space Reflections](https://advances.realtimerendering.com/s2015/index.html) (Tomasz Stachowiak, 2015). Frostbite's SSR for glossy surfaces: importance-sampled rays, ray reuse between neighbors and temporal filtering.
- [Image-based Lighting approaches and parallax-corrected cubemap](https://seblagarde.wordpress.com/2012/09/29/image-based-lighting-approaches-and-parallax-corrected-cubemap/) (Sebastien Lagarde, 2012). How local cube maps with box proxies fix the 'reflection slides across the floor' problem, with shader code.
- [Texture and reflection in computer generated images](https://doi.org/10.1145/360349.360353) (James F. Blinn, Martin E. Newell, 1976). The origin of environment (reflection) mapping.
- [Environment Mapping and Other Applications of World Projections](https://doi.org/10.1109/MCG.1986.276658) (Ned Greene, 1986). Introduced cube maps as the projection for environment maps, still the format of every reflection probe.
- [Hybrid Rendering for Real-Time Ray Tracing](https://media.contentapi.ea.com/content/dam/ea/seed/presentations/2019-ray-tracing-gems-chapter-25-barre-brisebois-et-al.pdf) (Colin Barre-Brisebois, Henrik Halen, Graham Wihlidal, Andrew Lauritzen, Jasper Bekkers, Tomasz Stachowiak, Johan Andersson, 2019). PICA PICA's ray-traced reflections at half resolution with spatiotemporal reconstruction, inside a raster pipeline.
- [Reflection probes](https://docs.godotengine.org/en/stable/tutorials/3d/global_illumination/reflection_probes.html) (Godot Engine contributors, 2024). Box projection, update modes and blending between probes in practice.
- [Oblique View Frustum Depth Projection and Clipping](https://terathon.com/lengyel/Lengyel-Oblique.pdf) (Eric Lengyel, 2005). Turn the near plane into the mirror or portal plane by editing the projection matrix, so nothing behind the portal leaks into the view; also covers the depth-precision cost.
- [Half-Life 2 / Valve Source Shading](https://cdn.fastly.steamstatic.com/apps/valve/2004/GDC2004_Half-Life2_Shading.pdf) (Gary McTaggart, 2004). The original slides for radiosity normal mapping, the lighting equation for models, shader permutations and water reflection/refraction.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/reflections

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
