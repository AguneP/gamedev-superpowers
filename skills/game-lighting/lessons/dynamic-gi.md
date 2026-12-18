# Dynamic bounce light with DDGI and Lumen

Also called: DDGI, RTXGI, Lumen, irradiance fields, probe hysteresis.

Track what a probe can see as a room changes. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/dynamic-gi/

## Symptoms

- indirect light leaks through a wall
- bounce light changes too slowly

## Do not use it when

Use baked lightmaps when geometry and lighting never change.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Track directional mean distance and second moment per probe. Weight interpolation by estimated visibility, normalize surviving weights and invalidate history on large changes. Record the probe update budget and lag.

- **Unity:** Compare probe volume coverage with an HDRP real-time GI reference.
- **Unreal:** Inspect Lumen Surface Cache coverage and isolate screen traces.
- **Godot:** Inspect VoxelGI or SDFGI coverage before implementing a custom probe grid.

## Check that it worked

Close a door and plot leak intensity and frames to settle. Check probes inside geometry before raising ray count.

## In VR

Share the world cache and budget view-dependent traces for both eyes.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Dynamic Diffuse Global Illumination with Ray-Traced Irradiance Fields](https://jcgt.org/published/0008/02/01/) (Zander Majercik, Jean-Philippe Guertin, Derek Nowrouzezahrai, Morgan McGuire, 2019). DDGI: ray-traced probe grid with irradiance and distance in octahedral maps, visibility tests to stop leaks, and hysteresis to spread cost over frames. The basis of RTXGI.
- [RTXGI-DDGI](https://github.com/NVIDIAGameWorks/RTXGI-DDGI) (NVIDIA). Inspect probe update shaders and visibility weighting.
- [Lumen: Real-time Global Illumination in Unreal Engine 5](https://advances.realtimerendering.com/s2022/SIGGRAPH2022-Advances-Lumen-Wright%20et%20al.pdf) (Daniel Wright et al., 2022). Compare the surface cache with the screen probes used in the final gather.
- [Lumen Technical Details](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-technical-details-in-unreal-engine) (Epic Games). Find uncovered surfaces and compare tracing modes.
