# Lightmaps (baked lighting)

Also called: light baking, Lightmass, GPU Lightmass, Progressive Lightmapper, LightmapGI, lightmap UV, lightmap resolution, static lighting, Bakery, lightmapping, radiosity bake, Generate Lightmap UVs.

A lightmap is a texture that stores the lighting on static surfaces, computed offline and sampled at runtime with a second UV set. Because it is baked, it can include expensive effects such as soft shadows and several bounces of indirect light, and the runtime cost is one texture fetch. Quake (1996) stored low-resolution lightmaps per surface and combined them with textures in a surface cache; Source's VRAD compiler bounces light with radiosity, and Half-Life 2 baked three lightmaps per surface, one per basis direction, so normal maps still react to baked light (radiosity normal mapping), and lit moving characters from an ambient cube sampled from the bake. Modern engines bake with path tracers (Unity Progressive Lightmapper, Unreal Lightmass and GPU Lightmass, Godot LightmapGI). The hard parts are UVs and limits: every face needs its own non-overlapping space in the lightmap UVs with padding between charts, texel density must be even, and nothing that moves can change the bake.

**Read first** [Shading in Valve's Source Engine](https://cdn.fastly.steamstatic.com/apps/valve/2006/SIGGRAPH06_Course_ShadingInValvesSourceEngine.pdf) by Jason L. Mitchell, Gary McTaggart, Chris Green. Radiosity normal mapping: baked light stored for three basis directions so normal maps still respond to it; plus the ambient cube that lights moving characters from the bake.

## When to use it

Static or mostly static scenes where lighting quality matters and runtime GI is too expensive: mobile, standalone VR, stylised and architectural scenes, and most games before realtime GI. Avoid for time-of-day cycles, destructible or user-built levels, and huge open worlds where lightmap memory and bake time explode.

## When not to use it

Don't bake lightmaps for scenes with a time-of-day cycle, destructible or player-built levels, mostly moving geometry, or huge open worlds where memory and bake time explode; use realtime GI, probes or a few dynamic lights. In a small stylised game with simple lighting, unlit or vertex-lit materials may look the same with no UV2 work. If you only target desktop and console and the engine has realtime GI, try that before committing to a bake workflow. Never ship a bake without checked lightmap UVs.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Bake indirect lighting for static geometry: generate a second UV set per mesh (non-overlapping, charts padded by at least 2 texels at the target resolution, texel density matched within 2x across the scene), pack into atlases, path-trace each texel with N bounces and denoise. At runtime sample the lightmap with UV2 for static objects and add realtime direct light only where needed. Light dynamic objects from baked light probes. Provide a texel-density checker view and a seam/overlap validator, and fail the build on overlapping lightmap UVs.

- **Unity:** Mark objects Contribute GI, enable Generate Lightmap UVs on import (or author UV2), set lights to Baked or Mixed and bake with the Progressive Lightmapper on CPU or GPU. Add Light Probes (or APV in URP/HDRP) for dynamic objects.
- **Unreal:** Static and Stationary lights bake with Lightmass or GPU Lightmass; lightmap UVs go in a separate UV channel, generated on import by default. Set Lightmap Resolution per mesh and check the Lightmap Density view mode.
- **Godot:** Add a LightmapGI node, set meshes to static bake mode with UV2 (generate it on import), and bake on the GPU. Lightmaps also store probes for dynamic objects.

## Symptoms

- dark lines or light leaks along mesh seams and corners
- blocky or blurry shadows that vary from wall to wall
- moving characters look too bright or too dark against the level
- shadows remain where a moved object used to be
- bake times of hours for a small edit

## Mistakes to avoid

Reusing the texture UVs (with mirrored or overlapping charts) as lightmap UVs, so two faces share one texel. Too little padding, so dark texels bleed across seams once mipmapped or filtered. Uneven texel density, giving sharp shadows on one wall and blurry blobs on the next. Baking a scene, then moving a prop, and shipping stale shadows. Forgetting light probes, so dynamic characters look pasted onto a lit level. Lightmap atlases that blow the memory budget on mobile.

## Check that it worked

Use the engine's checkers: Unity Scene view Global Illumination modes (UV Overlap, Texel Validity, UV Charts), Unreal's Lightmap Density view mode. Check texel density is within 2x across the scene, charts have at least 2 texels of padding, and no lightmap UVs overlap; fail the build otherwise. Log total atlas memory against your budget, and record bake time. Screenshot with lightmaps on and off to find seams, black patches and light leaks, and stand a dynamic character in baked shadow and in baked sun to check the probes match.

## In VR

Baked lighting is the main reason standalone VR scenes look good: on Quest-class GPUs one lightmap fetch replaces realtime shadows and GI. Watch atlas memory and use compressed formats. Lightmap resolution is more visible in VR because players walk up to walls, so spend texels where they can get close. PC VR and PSVR2 have more headroom but the same trade-offs apply.

## Sources

- [Graphics Programming Black Book, Ch. 68: Quake's Lighting Model](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-68.md) (Michael Abrash, 1997). Precomputed lightmaps combined with textures in a surface cache: the baked-lighting approach Half-Life later inherited.
- [Shading in Valve's Source Engine](https://cdn.fastly.steamstatic.com/apps/valve/2006/SIGGRAPH06_Course_ShadingInValvesSourceEngine.pdf) (Jason L. Mitchell, Gary McTaggart, Chris Green, 2006). Radiosity normal mapping: baked light stored for three basis directions so normal maps still respond to it; plus the ambient cube that lights moving characters from the bake.
- [VRAD](https://developer.valvesoftware.com/wiki/VRAD) (Valve, 2026). Source's lighting compiler: bounces light through the compiled BSP with radiosity and writes lightmaps, ambient samples and per-vertex prop lighting.
- [Generate lightmap UVs](https://docs.unity3d.com/6000.0/Documentation/Manual/LightingGiUvs-GeneratingLightmappingUVs.html) (Unity Technologies, 2024). Rules for a good lightmap UV set (inside 0-1, no overlaps, enough margin, even texel density) and Unity's automatic generation settings.
- [Understanding Lightmapping in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/understanding-lightmapping-in-unreal-engine) (Epic Games, 2025). Why every face needs unique, padded lightmap UV space and how Unreal generates lightmap UVs on import.
- [GPU Lightmass Global Illumination in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/gpu-lightmass-global-illumination-in-unreal-engine) (Epic Games, 2025). Unreal's GPU path-traced lightmap baker, the faster replacement for CPU Lightmass.
- [Using Lightmap global illumination](https://docs.godotengine.org/en/stable/tutorials/3d/global_illumination/using_lightmap_gi.html) (Godot Engine contributors, 2024). Godot's LightmapGI: GPU baking, the UV2 slot it reserves, and how it compares with VoxelGI and SDFGI.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/lightmaps

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
