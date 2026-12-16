# Global illumination

Direct lighting only covers the path light -> surface -> eye. Global illumination (GI) adds the bounces: a red wall tints the floor, a sunlit room lights its own shadowed corners. Baked lightmaps store precomputed bounced light in a texture per static object. They look great and cost almost nothing at runtime, but cannot change when lights or geometry move, need UV2 unwraps, and take minutes to hours to bake. Light probes (irradiance volumes) store bounced light at points in space, often as spherical harmonics (9 coefficients per color channel for order 2), so moving objects can pick it up. Dynamic GI recomputes bounces at runtime: DDGI/RTXGI updates a grid of probes with a few hundred rays each per frame; Lumen traces against distance fields or hardware ray tracing and caches lighting on surfaces; Godot SDFGI traces cascaded signed distance fields. Dynamic GI typically costs several milliseconds per frame and lags a few frames behind sudden changes.

## When to use it

Baked when lighting is static (most interiors, stylised games, VR, mobile). Probes always, so characters and props match the baked world. Dynamic GI for time-of-day, destructible or player-built levels, and doors or lights that change the room's lighting, on desktop and current consoles.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Bake GI for static geometry into lightmaps (texel density ~10-20 texels/m for walls, less for distant terrain), place light probes on a grid in playable space (denser near light transitions, ~1-2 m apart) so dynamic objects receive bounce light, and only use a dynamic GI system (DDGI probes with distance-based visibility, Lumen or SDFGI) if lights or geometry change at runtime. Budget dynamic GI at a fixed ms cost, update a subset of probes per frame, and hide the multi-frame lag with hysteresis around 0.95-0.98.

- **Unity:** Bake with the Progressive Lightmapper; use Light Probe Groups or Adaptive Probe Volumes (URP/HDRP) for dynamic objects. HDRP adds ray-traced GI and screen-space GI on supported hardware.
- **Unreal:** Lumen is the default dynamic GI (software RT via mesh distance fields, or hardware RT); Lightmass bakes static lighting when Lumen is off, e.g. for mobile and VR.
- **Godot:** LightmapGI for static scenes (no GI from dynamic lights), VoxelGI for medium-sized dynamic scenes, SDFGI for large open worlds; VoxelGI and SDFGI are Forward+ only.

## Symptoms

- shadowed areas are flat, uniformly dark or a single ambient color
- characters look pasted on top of a nicely baked level
- light leaks through walls into a dark room
- turning a light off leaves a glow that fades over a second
- lightmap bakes take hours and every change needs a rebake

## Mistakes to avoid

Light leaking through thin walls because probes on the other side are sampled without a visibility test. Lightmap seams from too little UV padding. Dynamic objects that look pasted-on because no probes were placed. Turning on dynamic GI everywhere when nothing in the level moves. Expecting instant response: probe and surface caches converge over several frames, so a light switched off leaves a fading glow.

## Variants

GI methods range from fully baked to fully traced; most games mix a baked base with a cheaper dynamic layer.

- **Lightmaps (radiosity / baked)** (1984 →): Solve light bouncing offline and store the result in textures on static surfaces. Cost: free at run time, long bakes. Good: high quality, cheap to display, the VR and mobile default. Watch out: static lights and geometry; memory for the maps.
- **Irradiance volumes / light probes** (1998 →): Store incoming light at points in space so moving objects can pick up baked bounce light. Cost: low. Good: dynamic objects match the baked world. Watch out: leaks through thin walls, coarse.
- **Spherical-harmonic probes** (2001): Compress each probe's lighting into 9 spherical-harmonic coefficients that are cheap to evaluate per pixel. Cost: very low. Good: smooth, tiny storage. Watch out: only low-frequency light; no sharp bounces.
- **Voxel cone tracing** (2011): Voxelize the scene into a mip-mapped 3D texture and trace a few wide cones through it per pixel. Cost: high memory and voxelization cost. Good: fully dynamic diffuse and glossy bounce. Watch out: light leaks, voxel resolution limits.
- **DDGI (ray-traced probes)** (2019, NVIDIA): A probe grid updated every frame with a few rays per probe, storing distance too so probes behind walls are ignored. Cost: medium. Good: dynamic, leak-resistant, scalable. Watch out: still low-frequency; needs probe placement care.
- **Lumen** (2022, Unreal Engine 5): A hybrid: screen traces first, then signed distance fields or hardware rays, with a surface cache and radiance caching. Cost: high, scalable. Good: dynamic GI and reflections without baking. Watch out: noise and lag after fast lighting changes; heavy on low-end hardware.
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

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/global-illumination
