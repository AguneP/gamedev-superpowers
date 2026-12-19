# Quake and the cost of lighting a wall

Also called: Quake, surface caching, software rasterizer, lightmap cache, Michael Abrash, PVS.

A moving camera can reuse yesterday’s lighting. A moving lamp can spoil it. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/quake-surface-cache/

## Symptoms

- Static walls relight on every frame
- A moving light leaves a stale patch

## Use it when

Cache lit texture patches when many views reuse the same surface colors and the active set fits in memory.

## Do not use it when

Avoid a CPU surface cache for GPU materials that already combine light and albedo cheaply, or for highly view-dependent effects.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Filter candidate surfaces by a per-leaf visibility set. Cache lit patches per surface and mip level. Validate texture and lighting state including removal of a dynamic contribution. Compare per-frame rebuilds, cache hits and the output against always shading the same visible patches.

- **Unity:** Compare baked lightmaps with mixed lighting in the Profiler. Track allocations separately from shading cost.
- **Unreal:** Inspect lightmap density and profile a moving light separately from the baked contribution.
- **Godot:** Use LightmapGI for static illumination and measure the cost of an added moving light.

## Check that it worked

Warm a stationary view and require zero further builds while the working set fits. Move a light away and check the old patch is restored. Compare all pixels against always rebuilding.

## In VR

Share view-independent lighting across eyes while preserving each eye’s visibility.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [d_surf.c](https://raw.githubusercontent.com/id-Software/Quake/master/WinQuake/d_surf.c) (id Software, D_CacheSurface). Inspect the mip slot, texture, light adjustments and dynamic-light flags that determine a hit.
- [Quake’s Lighting Model: Surface Caching](https://valvedev.info/archives/abrash/chap68.html) (Michael Abrash, Building and reusing surfaces). Explains light samples, texture-space shading and the cost of rebuilding.
- [Inside Quake: Visible-Surface Determination](https://valvedev.info/archives/abrash/chap64.html) (Michael Abrash, Potentially visible set). Explains preprocessing, bit vectors and rejecting entire regions before drawing.
- [Michael Abrash's Graphics Programming Black Book, Special Edition](https://github.com/jagregory/abrash-black-book) (Michael Abrash, 1997, Chapters 64 and 68). The collected explanations of visibility and caching from a member of the renderer team.
- [Quake](https://store.steampowered.com/app/2310/QUAKE?l=english) (id Software, Release date). Dates the original game to 1996.

Shipped games:

- **Quake**: Quake kept lit wall texels in surface space. The software renderer could turn the camera and resample the wall without combining each brick with its lighting all over again. [Quake’s Lighting Model: Surface Caching](https://valvedev.info/archives/abrash/chap68.html)
