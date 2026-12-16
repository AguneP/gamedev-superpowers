# Level of detail

A rock with 1,280 triangles looks great at your feet. A hundred meters away it covers ten pixels, and the GPU still works through every triangle. Keep two or three simpler versions and swap them as the rock gets smaller on screen. In the demo the rocks go from 1,280 to 80 to 20 triangles, and with the wireframe turned off the change is hard to spot.

## When to use it

Use it for trees, rocks, buildings, characters and anything that appears both near and far. Reduce more than triangles: use fewer bones, cheaper materials and slower animation updates. A small room or a fixed camera rarely needs it. Unreal's Nanite does this automatically for supported meshes.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Make two to four versions, each with a half to a quarter of the triangles before it. Choose by the share of the screen the object covers, not by distance alone, so zoom and field of view are included. Switch back at a slightly larger size than you switch down, about 10%, to stop flicker. Fade between versions where the swap is visible.

- **Unity:** LODGroup (switches by screen relative height), Fade Mode Cross Fade + LOD Cross Fade in URP; Mesh LOD (Unity 6.2+) for auto-generated LODs.
- **Unreal:** Static Mesh LOD Screen Size and auto LOD generation; Nanite for most static geometry; HLOD for distant clusters. For skeletal meshes: Update Rate Optimization (bEnableUpdateRateOptimizations), VisibilityBasedAnimTickOption, and the Animation Budget Allocator.
- **Godot:** Automatic mesh LOD on import (lod_bias), visibility ranges (HLOD) with fade.

## Symptoms

- too many triangles in the distance
- visible popping between LODs
- LODs flicker at a threshold distance

## Mistakes to avoid

Switching on one exact value, so the model flickers when the camera breathes. Simplifying until the outline changes, which the eye notices before anything else. Keeping the full set of bones on a character ten pixels tall. Making the first step too late, so the expensive version is used almost everywhere. Using a different version for the shadow than for the object, which leaves dark patches on its surface.

## In VR

Pick LODs by per-eye screen size, and use dithered cross-fade: popping is much more noticeable in a headset. Large LOD bias for distant objects is cheap because VR resolution falls off at the periphery with foveation.

## Shipped games

- **Marvel's Spider-Man**: Fitting a dense Manhattan on disc and streaming it at web-swinging speed required rethinking asset counts, streaming and lighting. ['Marvel's Spider-Man': A Technical Postmortem](https://gdcvault.com/play/1026496)
- **Horizon Zero Dawn**: Artist-authored placement rules evaluated on the GPU around the player generate dense, deterministic vegetation and props from streamed 2D maps. [GPU-Based Run-Time Procedural Placement in 'Horizon: Zero Dawn'](https://www.gdcvault.com/play/1024120/GPU-Based-Run-Time-Procedural)
- **DOOM Eternal**: GPU triangle culling plus merging survivors into one indirect draw per pipeline state saved up to 5 ms, and only works because the engine keeps very few uber shader variants. [Rendering the Hellscape of Doom Eternal](https://advances.realtimerendering.com/s2020/RenderingDoomEternal.pdf)

## Sources

- [Level of Detail for 3D Graphics](https://www.sciencedirect.com/book/9781558608382/level-of-detail-for-3d-graphics) (Luebke, Reddy, Cohen, Varshney, Watson, Huebner, 2002, Part II Application (selection, transitions, hysteresis) and Part III Advanced issues (perceptual metrics)). The full reference on choosing screen-space error metrics, hysteresis and blending.
- [Surface Simplification Using Quadric Error Metrics](https://doi.org/10.1145/258734.258849) (Michael Garland, Paul S. Heckbert, 1997). The edge-collapse simplifier used by most LOD generators (meshoptimizer, Simplygon-style tools).
- [Progressive Meshes](https://doi.org/10.1145/237170.237216) (Hugues Hoppe, 1996). Continuous LOD via reversible edge collapses and geomorphing between levels.
- [Nanite: A Deep Dive](https://advances.realtimerendering.com/s2021/Karis_Nanite_SIGGRAPH_Advances_2021_final.pdf) (Brian Karis, Rune Stubbe, Graham Wihlidal (Epic Games), 2021). How cluster-based, screen-space-error LOD removes discrete LOD switching entirely.
- [meshoptimizer](https://github.com/zeux/meshoptimizer) (Arseny Kapoulkine, 2025). Fast production-quality simplifier and vertex cache optimizer for generating LODs.
- [Unreal Engine Game Optimization on a Budget](https://tomlooman.com/unreal-engine-optimization-talk/) (Tom Looman, 2022). The animation section covers LOD for skeletal meshes, the part static-mesh LOD guides skip: Update Rate Optimization (URO) for distant characters, VisibilityBasedAnimTickOption, OnlyTickPoseWhenRendered, and the Animation Compression Library.
- [GPU Gems 2: Programming Techniques for High-Performance Graphics and General-Purpose Computation](https://developer.nvidia.com/gpugems/gpugems2/copyright) (Matt Pharr (ed.), 2005, Ch. 2 Terrain Rendering Using GPU-Based Geometry Clipmaps). Nested rings of terrain detail around the camera, updated incrementally, as used for large height-map terrain.
- [Introduction to Turing Mesh Shaders](https://developer.nvidia.com/blog/introduction-turing-mesh-shaders/) (Christoph Kubisch (NVIDIA), 2018). Meshlets and task/mesh shaders: per-cluster culling and LOD selection on the GPU, the model Nanite-style renderers build on.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/level-of-detail
