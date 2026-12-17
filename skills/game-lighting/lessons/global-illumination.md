# Global illumination

Also called: GI, indirect lighting, bounce lighting, light probes, Adaptive Probe Volumes, Lumen, SDFGI, VoxelGI, DDGI, voxel cone tracing, color bleeding, irradiance volumes.

Direct lighting only covers the path light -> surface -> eye. Global illumination (GI) adds the bounces: a red wall tints the floor, a sunlit room lights its own shadowed corners. Baked lightmaps store precomputed bounced light in a texture per static object. They look great and cost almost nothing at runtime, but cannot change when lights or geometry move, need UV2 unwraps, and take minutes to hours to bake. Light probes (irradiance volumes) store bounced light at points in space, often as spherical harmonics (9 coefficients per color channel for order 2), so moving objects can pick it up. Dynamic GI recomputes bounces at runtime: DDGI/RTXGI updates a grid of probes with a few hundred rays each per frame; Lumen traces against distance fields or hardware ray tracing and caches lighting on surfaces; Godot SDFGI traces cascaded signed distance fields. Dynamic GI typically costs several milliseconds per frame and lags a few frames behind sudden changes.

**Read first** [Dynamic Diffuse Global Illumination with Ray-Traced Irradiance Fields](https://jcgt.org/published/0008/02/01/) by Zander Majercik, Jean-Philippe Guertin, Derek Nowrouzezahrai, Morgan McGuire. DDGI: ray-traced probe grid with irradiance and distance in octahedral maps, visibility tests to stop leaks, and hysteresis to spread cost over frames. The basis of RTXGI.

## When to use it

Baked when lighting is static (most interiors, stylised games, VR, mobile). Probes always, so characters and props match the baked world. Dynamic GI for time-of-day, destructible or player-built levels, and doors or lights that change the room's lighting, on desktop and current consoles.

## When not to use it

Don't turn on dynamic GI (Lumen, SDFGI, VoxelGI) when nothing about the lighting changes at runtime, or on mobile, standalone VR and low-end PCs; bake lightmaps and probes instead. Don't bake for levels built at runtime or generated procedurally. Don't enable two GI systems at once, because their results add up.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Bake GI for static geometry into lightmaps (texel density ~10-20 texels/m for walls, less for distant terrain), place light probes on a grid in playable space (denser near light transitions, ~1-2 m apart) so dynamic objects receive bounce light, and only use a dynamic GI system (DDGI probes with distance-based visibility, Lumen or SDFGI) if lights or geometry change at runtime. Budget dynamic GI at a fixed ms cost, update a subset of probes per frame, and hide the multi-frame lag with hysteresis around 0.95-0.98.

- **Unity:** Bake with the Progressive Lightmapper; use Light Probe Groups or Adaptive Probe Volumes (URP/HDRP) for dynamic objects. HDRP adds ray-traced GI and screen-space GI on supported hardware.
- **Unreal:** Lumen is the default dynamic GI (software RT via mesh distance fields, or hardware RT); Lightmass bakes static lighting when Lumen is off, e.g. for mobile and VR.
- **Godot:** LightmapGI for static scenes (no GI from dynamic lights), VoxelGI for medium-sized dynamic scenes, SDFGI for large open worlds; VoxelGI and SDFGI are Forward+ only.

## Symptoms

- lighting looks flat and shadows are filled with one ambient color
- characters look pasted on top of a nicely baked level
- light leaks through walls into a dark room
- turning a light off leaves a glow that fades over a second
- lightmap bakes take hours and every change needs a rebake

## When a room looks flat

Check color textures, normal maps and the exposure curve first. A hemisphere light changes with orientation but knows nothing about nearby walls. For static geometry bake the diffuse bounce into lightmaps and sample probes on moving objects. Give shiny objects a local reflection probe. In three.js use a filtered room capture as scene.environment and reduce the uniform ambient term. Compare the same camera and exposure with direct lights disabled. Count the exact shadowed point lights (six cube views each) and check which meshes have castShadow enabled: disable castShadow on flat floors and reserve cube-shadow updates for the key or nearest lights, comparing draw calls from the same camera.

## Mistakes to avoid

Light leaking through thin walls because probes on the other side are sampled without a visibility test. Lightmap seams from too little UV padding. Dynamic objects that look pasted-on because no probes were placed. Turning on dynamic GI everywhere when nothing in the level moves. Expecting instant response: probe and surface caches converge over several frames, so a light switched off leaves a fading glow.

## Check that it worked

Read the GI pass time in the GPU profiler and compare it with a budget you set (for example 3 ms on the target GPU). Capture screenshots with GI on and off from a fixed camera. Switch a light off and record how many frames pass until a nearby wall's brightness settles within 5%. Check for leaks by sampling the lighting just behind a thin wall (it should be near zero) and use the lightmap density debug view to confirm the texel density, about 10-20 per meter.

## Variants

GI methods range from fully baked to fully traced; most games mix a baked base with a cheaper dynamic layer.

- **Lightmaps (radiosity / baked)** (1984 →): Solve light bouncing offline and store the result in textures on static surfaces. Cost: free at run time, long bakes. Good: high quality, cheap to display, the VR and mobile default. Watch out: static lights and geometry; memory for the maps.
- **Irradiance volumes / light probes** (1998 →): Store incoming light at points in space so moving objects can pick up baked bounce light. Cost: low. Good: dynamic objects match the baked world. Watch out: leaks through thin walls, coarse.
- **Spherical-harmonic probes** (2001): Compress each probe's lighting into 9 spherical-harmonic coefficients that are cheap to evaluate per pixel. Cost: very low. Good: smooth, tiny storage. Watch out: only low-frequency light; no sharp bounces.
- **Screen-space GI (SSGI)** (2009 →): Treat the lit screen as the whole scene. Gather bounced light from nearby on-screen pixels or short depth-buffer rays, and add it to the lighting you already have. Cost: medium; usually run at half resolution and denoised. Good: fully dynamic with no bake, colored bounce from anything visible, any geometry. Watch out: only sees the screen, so the lighting changes when the camera turns or a bright surface leaves the frame; noisy.
- **Voxel cone tracing** (2011): Voxelize the scene into a mip-mapped 3D texture and trace a few wide cones through it per pixel. Cost: high memory and voxelization cost. Good: fully dynamic diffuse and glossy bounce. Watch out: light leaks, voxel resolution limits.
- **DDGI (ray-traced probes)** (2019, NVIDIA): A probe grid updated every frame with a few rays per probe, storing distance too so probes behind walls are ignored. Cost: medium. Good: dynamic, leak-resistant, scalable. Watch out: still low-frequency; needs probe placement care.
- **Surfel GI** (2021, EA SEED / Frostbite): Spawn small discs (surfels) on surfaces as they come into view. Each one keeps accumulating light from a few rays per frame, and pixels gather from nearby surfels. Cost: medium to high; hardware ray tracing with a set ray budget. Good: no pre-computation, no special UVs; handles skinned characters and large scenes. Watch out: indirect diffuse only in the shipped version; needs hardware ray tracing; lighting lags behind fast changes.
- **Lumen** (2022, Unreal Engine 5): A hybrid: screen traces first, then signed distance fields or hardware rays, with a surface cache and radiance caching. Cost: high, scalable. Good: dynamic GI and reflections without baking. Watch out: noise and lag after fast lighting changes; heavy on low-end hardware.
- **Radiance cache (world-space probes)** (2022 (GI-1.0, Brixelizer GI)): Two caches. Probes on visible surfaces give screen-sized detail, and a world-space cache (a spatial hash of cells) stores incoming light for the rays they shoot. Lumen and AMD's GI-1.0 both build on screen-space radiance caching. Cost: medium; 3.5-4.2 ms at 1080p on a Radeon RX 6900 XT in the GI-1.0 paper. Good: responsive and leak-resistant, and the rays are shared across pixels and frames. Watch out: two caches, hashing and denoising to build and tune; needs a way to trace the scene, and lagging cache updates after lighting changes.
- **Path-traced GI** (2023 → (e.g. Cyberpunk 2077 RT Overdrive)): Trace full light paths per pixel with resampling (ReSTIR) and heavy denoising. Cost: very high. Good: closest to ground truth, unified lighting. Watch out: top-end GPUs only; relies on upscaling and frame generation.

## In VR

On standalone headsets bake everything: lightmaps plus probes are the only GI that fits a mobile GPU at 72-90 Hz. On PC VR or PSVR2, dynamic GI must be rendered for both eyes at high resolution; prefer baked lighting and reserve dynamic GI for low-frequency probe updates spread over many frames.

## Shipped games

- **Half-Life 2 (2004)**: HL2 bakes radiosity lighting into three lightmaps, one per basis direction, so normal-mapped surfaces still react to the baked light. Moving characters get light from an 'ambient cube' (six colors) sampled from the baked lighting, so they match the room. [Shading in Valve's Source Engine](https://cdn.fastly.steamstatic.com/apps/valve/2006/SIGGRAPH06_Course_ShadingInValvesSourceEngine.pdf)
- **Half-Life 2**: Radiosity normal mapping stores baked light in three basis directions so normal maps still respond to bounced light, and ambient cubes light moving characters to match. [Shading in Valve's Source Engine](https://advances.realtimerendering.com/s2006/Chapter7-Shading_in_Valve%27s_Source_Engine.pdf)

## Sources

- [Dynamic Diffuse Global Illumination with Ray-Traced Irradiance Fields](https://jcgt.org/published/0008/02/01/) (Zander Majercik, Jean-Philippe Guertin, Derek Nowrouzezahrai, Morgan McGuire, 2019). DDGI: ray-traced probe grid with irradiance and distance in octahedral maps, visibility tests to stop leaks, and hysteresis to spread cost over frames. The basis of RTXGI.
- [The irradiance volume](https://doi.org/10.1109/38.656788) (G. Greger, P. Shirley, P. M. Hubbard, D. P. Greenberg, 1998). The original idea behind light probes: precompute incoming light at points in a volume so moving objects can be lit by it.
- [An efficient representation for irradiance environment maps](https://doi.org/10.1145/383259.383317) (Ravi Ramamoorthi, Pat Hanrahan, 2001). Shows diffuse lighting can be stored with 9 spherical harmonic coefficients, which is what most engines store per probe.
- [Lumen: Real-time Global Illumination in Unreal Engine 5](https://advances.realtimerendering.com/s2022/index.html) (Daniel Wright, Krzysztof Narkowicz, Patrick Kelly, 2022). How Lumen combines screen traces, distance-field traces, a surface cache and hardware RT to hit console budgets.
- [Exploring Raytraced Future in Metro Exodus](https://developer.download.nvidia.com/video/gputechconf/gtc/2019/presentation/s9985-exploring-ray-traced-future-in-metro-exodus.pdf) (Oles Shyshkovtsov, Sergei Karmalsky, Benjamin Archard, Dmitry Zhdan, 2019). A shipped one-bounce ray-traced GI: screen-space pre-trace, ray tracing and a two-pass denoiser.
- [Interactive Indirect Illumination Using Voxel Cone Tracing](https://doi.org/10.1111/j.1467-8659.2011.02063.x) (Cyril Crassin, Fabrice Neyret, Miguel Sainz, Simon Green, Elmar Eisemann, 2011). Voxel cone tracing, the approach behind Godot's VoxelGI and several pre-RT dynamic GI systems.
- [Introduction to global illumination](https://docs.godotengine.org/en/stable/tutorials/3d/global_illumination/introduction_to_global_illumination.html) (Godot Engine contributors, 2024). Side-by-side comparison of LightmapGI, VoxelGI, SDFGI and ReflectionProbe: quality, cost, and what each supports.
- [Shading in Valve's Source Engine](https://cdn.fastly.steamstatic.com/apps/valve/2006/SIGGRAPH06_Course_ShadingInValvesSourceEngine.pdf) (Jason L. Mitchell, Gary McTaggart, Chris Green, 2006). Radiosity normal mapping (baked light stored in three basis directions so normal maps still respond to it), the ambient cube for characters, HDR and color correction.
- [Michael Abrash's Graphics Programming Black Book, Special Edition](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-68.md) (Michael Abrash, 1997, Ch. 68: Quake's Lighting Model). Precomputed lightmaps combined with textures in a surface cache: the baked-lighting approach Half-Life later inherited.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/global-illumination

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
