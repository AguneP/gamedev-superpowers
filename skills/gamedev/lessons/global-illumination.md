# Global illumination

Also called: GI, indirect lighting, bounce lighting, light probes, Adaptive Probe Volumes, Lumen, SDFGI, VoxelGI, DDGI, voxel cone tracing, color bleeding, irradiance volumes.

Light that bounces before it reaches the eye. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/global-illumination/

## Symptoms

- lighting looks flat and shadows are filled with one ambient color
- characters look pasted on top of a nicely baked level
- light leaks through walls into a dark room
- turning a light off leaves a glow that fades over a second
- lightmap bakes take hours and every change needs a rebake

## Use it when

Bake a room when its walls and lights stay put. Sample nearby probes for moving characters. A door that opens onto bright sunlight may justify updating the indirect light as you play.

## Not when

Don't turn on dynamic GI (Lumen, SDFGI, VoxelGI) when nothing about the lighting changes at runtime, or on mobile, standalone VR and low-end PCs; bake lightmaps and probes instead. Don't bake for levels built at runtime or generated procedurally. Check which surfaces and bounces each system covers. A screen-space pass can supplement a bake, but adding the same bounce twice brightens the scene.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- baked, probe or traced method: what can change at run time
- probe or texel density: leaks and missing contact detail
- rays per frame and history: noise against lag
- emissive and sky contribution: what else lights the scene
- specular indirect: reflections agreeing with diffuse
- exposure: whether bounce is visible at all

## Shipping bar

What a shipped version does that a first working version leaves out: Indirect diffuse and reflections follow changes to lights and geometry, surfaces cache their lighting for rays to read, the update work has a fixed budget spent first where the view needs it, and the final gather traces few rays and reuses them across neighbors and frames.

Signs of the first-try version, to look for in a render or a run:
- Rooms with a closed door stay lit
- A moved light takes seconds to show in the bounce
- Glowing patches leak through thin walls
- Noise boils in corners
- Reflections show a different lighting from the diffuse

From [Lumen: Real-time Global Illumination in Unreal Engine 5](https://advances.realtimerendering.com/s2022/SIGGRAPH2022-Advances-Lumen-Wright%20et%20al.pdf).

## Targets and checks

Lock exposure. Compare direct-only, indirect-only and combined captures. Move a bright light outside a sealed, unlit room and check that its interior stays dark. In a dynamic setup, switch the light off and plot the lit wall’s indirect brightness until it settles. Compare with a fresh render of the off state. Time the update and shading passes on target hardware. For baked surfaces inspect texel density and seams at gameplay distance. Runnable recipes: [visual](../../game-verify/visual.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Bake static indirect lighting and interpolate visibility-aware probes for moving receivers. Add dynamic updates only for changing scenes. Compare direct-only, indirect-only and combined views. Measure wall leakage, update time and frames to settle after a light switch. Reset invalid history.

- **Unity:** Bake with the Progressive Lightmapper; use Light Probe Groups or Adaptive Probe Volumes (URP/HDRP) for dynamic objects. HDRP adds ray-traced GI and screen-space GI on supported hardware.
- **Unreal:** Lumen is the default dynamic GI (software RT via mesh distance fields, or hardware RT); Lightmass bakes static lighting when Lumen is off, e.g. for mobile and VR.
- **Godot:** LightmapGI for static scenes (no GI from dynamic lights), VoxelGI for medium-sized dynamic scenes, SDFGI for large open worlds; VoxelGI and SDFGI are Forward+ only.

## Traps

Light leaking through thin walls because probes on the other side are sampled without a visibility test. Lightmap seams from too little UV padding. Dynamic objects that look pasted-on because no probes were placed. Turning on dynamic GI everywhere when nothing in the level moves. Expecting instant response: probe and surface caches converge over several frames, so a light switched off leaves a fading glow.

## Audit local lights before adding fill

Fix exposure, check color texture decoding and inspect normal maps. In three.js, test a prefiltered room capture as scene.environment with direct lights disabled. Keep the PMREM render target alive until replacement and dispose of it then. Count shadowed point lights, six cube views per update and actual shadow casters. Remove unnecessary casters only after checking for leaks. Report texture bytes, draw calls and frame time from the same camera.

## Variants

GI methods range from fully baked to fully traced; most games mix a baked base with a cheaper dynamic layer.

- **Lightmaps (radiosity / baked)** (1984 →): Solve light bouncing offline and store the result in textures on static surfaces. Cost: texture reads and memory at run time, long bakes. Good: high quality, cheap to display, the VR and mobile default. Watch out: static lights and geometry; memory for the maps.
- **Irradiance volumes / light probes** (1998 →): Store incoming light at points in space so moving objects can pick up baked bounce light. Cost: low. Good: dynamic objects match the baked world. Watch out: leaks through thin walls, coarse.
- **Spherical-harmonic probes** (2001): Compress each probe's lighting into 9 spherical-harmonic coefficients that are cheap to evaluate per pixel. Cost: very low. Good: smooth, tiny storage. Watch out: only low-frequency light; no sharp bounces.
- **Screen-space GI (SSGI)** (2009 →): Treat the lit screen as the whole scene. Gather bounced light from nearby on-screen pixels or short depth-buffer rays, and add it to the lighting you already have. Cost: medium; usually run at half resolution and denoised. Good: fully dynamic with no bake, colored bounce from anything visible, any geometry. Watch out: only sees the screen, so the lighting changes when the camera turns or a bright surface leaves the frame; noisy.
- **Voxel cone tracing** (2011): Voxelize the scene into a mip-mapped 3D texture and trace a few wide cones through it per pixel. Cost: high memory and voxelization cost. Good: fully dynamic diffuse and glossy bounce. Watch out: light leaks, voxel resolution limits.
- **DDGI (ray-traced probes)** (2019, NVIDIA): A probe grid updated every frame with a few rays per probe, storing distance too so probes behind walls are ignored. Cost: medium. Good: dynamic, leak-resistant, scalable. Watch out: still low-frequency; needs probe placement care.
- **Surfel GI** (2021, EA SEED / Frostbite): Spawn small discs (surfels) on surfaces as they come into view. Each one keeps accumulating light from a few rays per frame, and pixels gather from nearby surfels. Cost: medium to high; hardware ray tracing with a set ray budget. Good: no pre-computation, no special UVs; handles skinned characters and large scenes. Watch out: indirect diffuse only in the shipped version; needs hardware ray tracing; lighting lags behind fast changes.
- **Lumen** (2022, Unreal Engine 5): A hybrid: screen traces first, then signed distance fields or hardware rays, with a surface cache and radiance caching. Cost: high, scalable. Good: dynamic GI and reflections without baking. Watch out: noise and lag after fast lighting changes; heavy on low-end hardware.
- **Radiance cache (world-space probes)** (2022 (GI-1.0 technical report)): Two caches. Probes on visible surfaces give screen-sized detail, and a world-space cache (a spatial hash of cells) stores incoming light for the rays they shoot. Lumen and AMD's GI-1.0 both build on screen-space radiance caching. Cost: medium; 3.5-4.2 ms at 1080p on a Radeon RX 6900 XT in the GI-1.0 paper. Good: responsive and leak-resistant, and the rays are shared across pixels and frames. Watch out: two caches, hashing and denoising to build and tune; needs a way to trace the scene, and lagging cache updates after lighting changes.
- **Path-traced GI** (2023 → (e.g. Cyberpunk 2077 RT Overdrive)): Trace full light paths per pixel with resampling (ReSTIR) and heavy denoising. Cost: very high. Good: closest to ground truth, unified lighting. Watch out: few samples per pixel leave noise, so real-time versions often need denoising and upscaling.

## In VR

Start with baked lightmaps and probes on standalone headsets. Share world-space probe updates across eyes. Measure view-dependent passes in stereo before enabling dynamic GI.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Dynamic Diffuse Global Illumination with Ray-Traced Irradiance Fields](https://jcgt.org/published/0008/02/01/) (Zander Majercik, Jean-Philippe Guertin, Derek Nowrouzezahrai, Morgan McGuire, 2019). DDGI: ray-traced probe grid with irradiance and distance in octahedral maps, visibility tests to stop leaks, and hysteresis to spread cost over frames. The basis of RTXGI.
- [Lumen: Real-time Global Illumination in Unreal Engine 5](https://advances.realtimerendering.com/s2022/SIGGRAPH2022-Advances-Lumen-Wright%20et%20al.pdf) (Daniel Wright et al., 2022). Compare the surface cache with the screen probes used in the final gather.
- [The irradiance volume](https://doi.org/10.1109/38.656788) (G. Greger, P. Shirley, P. M. Hubbard, D. P. Greenberg, 1998). The original idea behind light probes: precompute incoming light at points in a volume so moving objects can be lit by it.
- [An Efficient Representation for Irradiance Environment Maps](https://graphics.stanford.edu/papers/envmap/) (Ravi Ramamoorthi, Pat Hanrahan, 2001). Shows diffuse lighting can be stored with 9 spherical harmonic coefficients, which is what most engines store per probe.
- [Exploring Raytraced Future in Metro Exodus](https://developer.download.nvidia.com/video/gputechconf/gtc/2019/presentation/s9985-exploring-ray-traced-future-in-metro-exodus.pdf) (Oles Shyshkovtsov, Sergei Karmalsky, Benjamin Archard (4A Games) and Dmitry Zhdan (NVIDIA), 2019). A shipped one-bounce ray-traced GI: screen-space pre-trace, ray tracing and a two-pass denoiser.
- [Interactive Indirect Illumination Using Voxel Cone Tracing](https://doi.org/10.1111/j.1467-8659.2011.02063.x) (Cyril Crassin, Fabrice Neyret, Miguel Sainz, Simon Green, Elmar Eisemann, 2011). Voxel cone tracing, the approach behind Godot's VoxelGI and several pre-RT dynamic GI systems.
- [Introduction to global illumination](https://docs.godotengine.org/en/stable/tutorials/3d/global_illumination/introduction_to_global_illumination.html) (Godot Engine contributors, 2024). Side-by-side comparison of LightmapGI, VoxelGI, SDFGI and ReflectionProbe: quality, cost, and what each supports.
- [Shading in Valve's Source Engine](https://cdn.fastly.steamstatic.com/apps/valve/2006/SIGGRAPH06_Course_ShadingInValvesSourceEngine.pdf) (Jason L. Mitchell, Gary McTaggart, Chris Green, 2006). Radiosity normal mapping (baked light stored in three basis directions so normal maps still respond to it), the ambient cube for characters, HDR and color correction.
- [Michael Abrash's Graphics Programming Black Book, Special Edition](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-68.md) (Michael Abrash, 1997, Ch. 68: Quake's Lighting Model). Precomputed lightmaps combined with textures in a surface cache: the baked-lighting approach Half-Life later inherited.
- [RT: Overdrive in Cyberpunk 2077 Ultimate Edition - Pushing Path Tracing One Step Further](https://www.nvidia.com/en-us/on-demand/session/gdc24-gdc1002/) (NVIDIA, CD PROJEKT RED, 2024). A shipped real-time path tracer: ReSTIR GI, radiance caching and DLSS Ray Reconstruction in an open-world game.

Shipped games:

- **Half-Life 2 (2004)**: HL2 bakes radiosity lighting into three lightmaps, one per basis direction, so normal-mapped surfaces still react to the baked light. Moving characters get light from an 'ambient cube' (six colors) sampled from the baked lighting, so they match the room. [Shading in Valve's Source Engine](https://cdn.fastly.steamstatic.com/apps/valve/2006/SIGGRAPH06_Course_ShadingInValvesSourceEngine.pdf)
