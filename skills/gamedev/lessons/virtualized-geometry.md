# Virtualized geometry (Nanite)

Also called: Nanite, virtual geometry, cluster LOD, cluster DAG, visibility buffer, software rasterization, micropolygon.

A hierarchy of triangle clusters, cut every frame so each pixel gets about one triangle. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/virtualized-geometry/

## Symptoms

- LOD switches pop visibly
- huge meshes need hand-made LODs
- cracks between parts of a mesh at different detail
- triangle count limits the art
- tiny triangles make the GPU slow

## Use it when

Use virtualized geometry for dense environment art: photogrammetry, sculpted rock and architecture, kitbashed cities, where artists want film-quality meshes without authoring LODs. Measure before you use it for grass and leaves, where the holes defeat its culling. Keep classic LODs or impostors for simple scenes, for hardware that cannot run it, and for anything your engine's version does not support, such as see-through materials.

## Not when

Avoid it for translucent surfaces, meshes with morph targets, VR, and low-poly stylized games where triangle count is not the bottleneck: use automatic LODs with instancing there. For grass and leaves compare it with LOD meshes and impostors first. A custom compute rasterizer needs 64-bit atomics, so keep a hardware path for GPUs without them.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- screen-space error threshold: triangles drawn against visible faceting
- cluster size and hierarchy: how finely detail follows distance
- streaming pool and disk format: pop-in against memory
- software against hardware rasterization: cost of tiny triangles
- material count: cost of the shading passes
- what it cannot hold, such as deforming or translucent meshes: the second path

## Shipping bar

What a shipped version does that a first working version leaves out: Meshes are cut into clusters with a level hierarchy chosen per cluster without cracks, culled and rasterized entirely on the GPU into a buffer of depth and IDs, with a software rasterizer for tiny triangles and streaming of the data on demand, so the triangle count stays about constant however complex the scene is.

Signs of the first-try version, to look for in a render or a run:
- Triangle count or frame time grows with scene detail
- Cracks between neighboring patches
- Detail pops when turning quickly
- Thin or deforming things fall apart or are missing

Measured cost: In the Unreal Engine 5 demos on console, at about 1400p upsampled to 4K: about 2.5 ms to cull and rasterize and about 2 ms for materials.

From [Nanite: A Deep Dive](https://advances.realtimerendering.com/s2021/Karis_Nanite_SIGGRAPH_Advances_2021_final.pdf).

## Targets and checks

View clusters colored by LOD level and fly toward a large mesh: detail should increase smoothly with no visible pop. Check for cracks by rendering on a bright background. Log triangles drawn per frame; it should track screen resolution, not scene triangle count. Zoom in and out on one mesh and count selected clusters that overlap: every patch of the surface must be covered exactly once. Compare GPU time and disk size against a three-LOD version of the same scene. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

For opaque, high-poly meshes, build a cluster hierarchy offline. Use meshoptimizer's demo/clusterlod.h, or do the steps yourself: split triangles into clusters of up to 128 (meshopt_buildMeshletsFlex); group 8-32 adjacent clusters (meshopt_partitionClusters); merge each group and simplify it to half its triangles with the group's border vertices locked (meshopt_simplifyWithAttributes with a vertex lock, or meshopt_SimplifyLockBorder); split the result into new clusters; regroup and repeat until nothing simplifies further. Store for each group one bounding sphere and one error. The error must be at least the largest error of its children, and the sphere must contain their spheres. Every cluster keeps the values of the group it came from and of the group it was simplified into, and all clusters of a group must share exactly the same values, or cracks appear. At runtime in compute: traverse the hierarchy, cull by frustum and two-phase Hi-Z, and select a cluster when its projected error is at most 1 pixel and its parent's is above 1 pixel. Start by drawing everything with the hardware rasterizer; add a compute rasterizer for clusters with edges under 32 pixels once profiling shows that small triangles are the limit. Write a 64-bit visibility buffer (depth, cluster id, triangle id), then shade in a deferred material pass. Stream cluster pages on demand and always keep the root loaded.

- **Unity:** No built-in virtualized geometry in Unity 6 (checked in 6.7). The GPU Resident Drawer, LOD Groups and the automatic Mesh LOD (6.2 and later) cover instancing and classic LOD; a Nanite-style system would need a custom SRP pass with meshoptimizer-built clusters and compute culling.
- **Unreal:** Enable Nanite on static meshes, skeletal meshes and geometry collections in their editors, or in bulk in the Content Browser (right-click > Nanite > Enable). It needs DirectX 12 with Shader Model 6. Opaque and masked materials work, and masked ones cost more. Not supported in 5.9: translucent materials, mesh decals, morph targets, forward rendering, MSAA, stereo rendering and lighting channels. Check with the Nanite visualization modes (Triangles, Clusters, Overdraw). `r.Nanite.MaxPixelsPerEdge` (default 1) trades detail for speed. Nanite Foliage (assemblies, voxels, skinning) is still experimental.
- **Godot:** No virtualized geometry in Godot (checked in 4.8). Godot generates automatic mesh LODs on import (meshoptimizer-based) and supports visibility ranges for HLOD, which cover part of the same need.

## Traps

Simplifying each cluster alone without locking shared edges, which opens cracks between clusters at different levels. Errors that are not monotonic up the hierarchy, so a child and its parent can both be selected (overdraw) or neither (holes). Building trees from flat leaf cards with cutout materials: little is hidden behind them, so the same pixels are drawn many times. Forgetting disk space: Epic's 2021 demo needed about 11 MB for every million source triangles, so film-quality meshes add up.

## In VR

Do not plan a VR game around Nanite: Epic lists stereo rendering and the forward renderer among the features it does not support. Use authored or automatic LODs, HLOD and instancing. In a custom system, select clusters by the eye with the larger projected error, and measure the fixed cost of the visibility buffer and material pass at headset resolution before committing.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Nanite: A Deep Dive](https://advances.realtimerendering.com/s2021/Karis_Nanite_SIGGRAPH_Advances_2021_final.pdf) (Brian Karis, Rune Stubbe, Graham Wihlidal (Epic Games), 2021). The full design: 128-triangle clusters, the group-simplify-split DAG with locked boundaries, error-based cut, two-pass occlusion culling, software rasterization of small triangles, the visibility buffer and streaming.
- [Nanite Virtualized Geometry in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/nanite-virtualized-geometry-in-unreal-engine) (Epic Games, 2025). What Nanite supports and what it does not, its visualization modes, fallback meshes and performance advice.
- [meshoptimizer](https://github.com/zeux/meshoptimizer) (Arseny Kapoulkine, 2025). Open-source cluster building, grouping and border-locked simplification, plus clusterlod.h, a single-header builder for a Nanite-style hierarchy.
- [Virtual Geometry in Bevy 0.14](https://jms55.github.io/posts/2024-06-09-virtual-geometry-bevy-0-14/) (JMS55, 2024). A from-scratch reimplementation in an open-source engine, explaining each step and what went wrong along the way.
- [GPU-Driven Rendering Pipelines](https://advances.realtimerendering.com/s2015/aaltonenhaar_siggraph2015_combined_final_footer_220dpi.pdf) (Ulrich Haar, Sebastian Aaltonen (Ubisoft), 2015). The earlier cluster-based GPU-driven pipeline (64-triangle clusters culled in compute) that Nanite builds on.
