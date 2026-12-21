# Quake and the cost of lighting a wall

Also called: Quake, surface caching, software rasterizer, lightmap cache, Michael Abrash, PVS.

A moving camera can reuse yesterday’s lighting. A moving lamp can spoil it. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/quake-surface-cache/

## Symptoms

- Static walls relight on every frame
- A moving light leaves a stale patch

## Use it when

Cache lit texture patches when many views reuse the same surface colors and the active set fits in memory.

## Not when

Avoid a CPU surface cache for GPU materials that already combine light and albedo cheaply, or for highly view-dependent effects.

## Targets and checks

Warm a stationary view and require zero further builds while the working set fits. Move a light away and check the old patch is restored. Compare all pixels against always rebuilding.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Filter candidate surfaces by a per-leaf visibility set. Cache lit patches per surface and mip level. Validate texture and lighting state including removal of a dynamic contribution. Compare per-frame rebuilds, cache hits and the output against always shading the same visible patches.

- **Unity:** Compare baked lightmaps with mixed lighting in the Profiler. Track allocations separately from shading cost.
- **Unreal:** Inspect lightmap density and profile a moving light separately from the baked contribution.
- **Godot:** Use LightmapGI for static illumination and measure the cost of an added moving light.

## In VR

Share view-independent lighting across eyes while preserving each eye’s visibility.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [d_surf.c](https://raw.githubusercontent.com/id-Software/Quake/master/WinQuake/d_surf.c) (id Software, D_CacheSurface). Inspect the mip slot, texture, light adjustments and dynamic-light flags that determine a hit.
- [Quake’s Lighting Model: Surface Caching](https://valvedev.info/archives/abrash/chap68.html) (Michael Abrash, Building and reusing surfaces). Explains light samples, texture-space shading and the cost of rebuilding.
- [Inside Quake: Visible-Surface Determination](https://valvedev.info/archives/abrash/chap64.html) (Michael Abrash, Potentially visible set). Explains preprocessing, bit vectors and rejecting entire regions before drawing.
- [Michael Abrash's Graphics Programming Black Book, Special Edition](https://github.com/jagregory/abrash-black-book) (Michael Abrash, 1997, Chapters 64 and 68). The collected explanations of visibility and caching from a member of the renderer team.
- [Quake](https://store.steampowered.com/app/2310/QUAKE?l=english) (id Software, Release date). Dates the original game to 1996.

Shipped games:

- **Quake**: Quake kept lit wall texels in surface space. The software renderer could turn the camera and resample the wall without combining each brick with its lighting all over again. [Quake’s Lighting Model: Surface Caching](https://valvedev.info/archives/abrash/chap68.html)
