# Lightmaps (baked lighting)

Also called: light baking, Lightmass, GPU Lightmass, Progressive Lightmapper, LightmapGI, lightmap UV, lightmap resolution, static lighting, Bakery, lightmapping, radiosity bake, Generate Lightmap UVs.

Pay for bounce light once at build time, read it back as a texture forever. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/lightmaps/

## Symptoms

- dark lines or light leaks along mesh seams and corners
- blocky or blurry shadows that vary from wall to wall
- moving characters look too bright or too dark against the level
- shadows remain where a moved object used to be
- bake times of hours for a small edit

## Use it when

Static or mostly static scenes where lighting quality matters and runtime GI is too expensive: mobile, standalone VR, stylised and architectural scenes, and most games before realtime GI. Avoid for time-of-day cycles, destructible or user-built levels, and huge open worlds where lightmap memory and bake time explode.

## Not when

Don't bake lightmaps for scenes with a time-of-day cycle, destructible or player-built levels, mostly moving geometry, or huge open worlds where memory and bake time explode; use realtime GI, probes or a few dynamic lights. In a small stylised game with simple lighting, unlit or vertex-lit materials may look the same with no UV2 work. If you only target desktop and console and the engine has realtime GI, try that before committing to a bake workflow. Never ship a bake without checked lightmap UVs.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- texel density: shadow sharpness against memory and bake time
- UV charts and padding: seams and bleeding
- samples and denoising in the bake: noise and lost detail
- directional encoding: whether normal maps respond
- probes for moving objects: whether they match the level
- compression format: banding and blocks
- invalid texel handling: leaks and dark spots

## Shipping bar

What a shipped version does that a first working version leaves out: The bake stores light for a few fixed directions instead of one color, so normal maps respond to baked lighting, and moving characters read a grid of directional ambient samples from the same bake so they sit in the same light as the level.

Signs of the first-try version, to look for in a render or a run:
- Normal maps vanish in indirectly lit areas
- Characters glow or go flat against baked rooms
- Seams along chart edges
- Light leaks from texels inside geometry

From [Shading in Valve's Source Engine](https://cdn.fastly.steamstatic.com/apps/valve/2006/SIGGRAPH06_Course_ShadingInValvesSourceEngine.pdf).

## Targets and checks

Use the engine's checkers: Unity Scene view Global Illumination modes (UV Overlap, Texel Validity, UV Charts), Unreal's Lightmap Density view mode. Fail overlapping charts or insufficient margins at the packed resolution. Check the compressed atlas for bleed at the coarsest sampled mip and compare density against each asset’s target. Log total atlas memory against your budget, and record bake time. Screenshot with lightmaps on and off to find seams, black patches and light leaks, and stand a dynamic character in baked shadow and in baked sun to check the probes match. Runnable recipes: [visual](../../game-verify/visual.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Bake indirect lighting for static geometry: generate a second UV set per mesh (non-overlapping, padding sized for filtering, mip levels and compression at the final atlas resolution, density chosen for the closest gameplay view), pack into atlases, path-trace each texel with N bounces and denoise. At runtime apply each instance’s atlas scale and offset to UV2. Add direct light only for contributions excluded from the bake. Light dynamic objects from baked light probes. Provide a texel-density checker view and a seam/overlap validator, and fail the build on overlapping lightmap UVs.

- **Unity:** Mark objects Contribute GI, enable Generate Lightmap UVs on import (or author UV2), set lights to Baked or Mixed and bake with the Progressive Lightmapper on CPU or GPU. Add Light Probes (or APV in URP/HDRP) for dynamic objects.
- **Unreal:** Static and Stationary lights bake with Lightmass or GPU Lightmass; lightmap UVs go in a separate UV channel, generated on import by default. Set Lightmap Resolution per mesh and check the Lightmap Density view mode.
- **Godot:** Add a LightmapGI node, set Meshes > Light Baking to Static Lightmaps on import to generate UV2, and bake on the GPU. Lightmaps also store probes for dynamic objects.

## Traps

Reusing the texture UVs (with mirrored or overlapping charts) as lightmap UVs, so two faces share one texel. Too little padding, so dark texels bleed across seams once mipmapped or filtered. Uneven texel density, giving sharp shadows on one wall and blurry blobs on the next. Baking a scene, then moving a prop, and shipping stale shadows. Forgetting light probes, so dynamic characters look pasted onto a lit level. Lightmap atlases that blow the memory budget on mobile.

## In VR

Baked lighting is the main reason standalone VR scenes look good: on Quest-class GPUs one lightmap fetch replaces realtime shadows and GI. Watch atlas memory and use compressed formats. Lightmap resolution is more visible in VR because players walk up to walls, so spend texels where they can get close. PC VR and PSVR2 have more headroom but the same trade-offs apply.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Graphics Programming Black Book, Ch. 68: Quake's Lighting Model](https://raw.githubusercontent.com/jagregory/abrash-black-book/master/src/chapter-68.md) (Michael Abrash, 1997). Precomputed lightmaps combined with textures in a surface cache: the baked-lighting approach Half-Life later inherited.
- [Dynamic Diffuse Global Illumination with Ray-Traced Irradiance Fields](https://jcgt.org/published/0008/02/01/) (Zander Majercik, Jean-Philippe Guertin, Derek Nowrouzezahrai, Morgan McGuire, 2019). DDGI: ray-traced probe grid with irradiance and distance in octahedral maps, visibility tests to stop leaks, and hysteresis to spread cost over frames. The basis of RTXGI.
- [Shading in Valve's Source Engine](https://cdn.fastly.steamstatic.com/apps/valve/2006/SIGGRAPH06_Course_ShadingInValvesSourceEngine.pdf) (Jason L. Mitchell, Gary McTaggart, Chris Green, 2006). Radiosity normal mapping: baked light stored for three basis directions so normal maps still respond to it; plus the ambient cube that lights moving characters from the bake.
- [VRAD](https://developer.valvesoftware.com/wiki/VRAD) (Valve, 2026). Source's lighting compiler: bounces light through the compiled BSP with radiosity and writes lightmaps, ambient samples and per-vertex prop lighting.
- [Generate lightmap UVs](https://docs.unity3d.com/6000.0/Documentation/Manual/LightingGiUvs-GeneratingLightmappingUVs.html) (Unity Technologies, 2024). Rules for a good lightmap UV set (inside 0-1, no overlaps, enough margin, even texel density) and Unity's automatic generation settings.
- [Understanding Lightmapping in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/understanding-lightmapping-in-unreal-engine) (Epic Games, 2025). Why every face needs unique, padded lightmap UV space and how Unreal generates lightmap UVs on import.
- [GPU Lightmass Global Illumination in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/gpu-lightmass-global-illumination-in-unreal-engine) (Epic Games, 2025). Unreal's GPU path-traced lightmap baker, the faster replacement for CPU Lightmass.
- [Using Lightmap global illumination](https://docs.godotengine.org/en/stable/tutorials/3d/global_illumination/using_lightmap_gi.html) (Godot Engine contributors, 2024). Godot's LightmapGI: GPU baking, the UV2 slot it reserves, and how it compares with VoxelGI and SDFGI.

Shipped games:

- **The Witness**: Encode them as ETC2 with RGBM, lower the resolution, pack tighter and bake per-vertex light by least squares for small meshes used many times, such as pebbles. At the most expensive location lightmap memory fell from 234 MB to 60 MB, and in the package from 1781 MB to 304 MB. [Lightmap Optimizations for iOS](https://www.ludicon.com/castano/blog/2017/10/lightmap-optimizations-ios/)
