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

Use virtualized geometry for dense static environment art: photogrammetry, sculpted rock and architecture, kitbashed cities, where artists want film-quality meshes without authoring LODs. Keep classic LODs or impostors for skinned characters, heavy deformation, and foliage with lots of alpha testing, which the system handles less well.

## Not when

Avoid it for skinned or heavily deforming meshes, masked foliage and translucent surfaces, and for low-poly stylized games where triangle count is not the bottleneck. On hardware without fast compute and 64-bit atomics it may not run at all.

## Targets and checks

View clusters colored by LOD level and fly toward a large mesh: detail should increase smoothly with no visible pop. Check for cracks by rendering on a bright background. Log triangles drawn per frame; it should track screen resolution, not scene triangle count. Compare GPU time and disk size against a three-LOD version of the same scene. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

For static, opaque, high-poly meshes, build a cluster hierarchy offline: partition triangles into clusters of up to 128 triangles (meshoptimizer meshopt_buildMeshlets or METIS-style graph partitioning), group 8-32 adjacent clusters, simplify each group to half its triangles with group-boundary vertices locked (meshopt_simplify with meshopt_SimplifyLockBorder), split into new clusters, and repeat to a single root. Store per cluster a bounding sphere and a monotonic error (max of its own simplification error and its children's) and the same for its parent group. At runtime in compute: traverse with a persistent-thread queue, cull clusters by frustum and two-phase Hi-Z, and select a cluster when its projected error is at most 1 pixel and its parent's is above 1 pixel. Rasterize large triangles with the hardware rasterizer and small ones in a compute rasterizer into a 64-bit visibility buffer (depth, cluster id, triangle id), then shade in a deferred material pass. Stream cluster pages on demand.

- **Unity:** No built-in virtualized geometry in Unity 6. The GPU Resident Drawer and LOD Groups cover instancing and classic LOD; a Nanite-style system would need a custom SRP pass with meshoptimizer-built clusters and compute culling.
- **Unreal:** Enable Nanite per static mesh (or on import). Check with the Nanite visualization modes (Triangles, Clusters, Overdraw). `r.Nanite.MaxPixelsPerEdge` trades detail for speed. Use Nanite foliage carefully: masked materials cost more; recent 5.x versions add experimental Nanite skinned meshes.
- **Godot:** No virtualized geometry in Godot 4.4. Godot generates automatic mesh LODs on import (meshoptimizer-based) and supports visibility ranges for HLOD, which cover part of the same need.

## Traps

Simplifying each cluster alone without locking shared edges, which opens cracks between clusters at different levels. Errors that are not monotonic up the hierarchy, so a child and its parent can both be selected (overdraw) or neither (holes). Using it for masked foliage, where alpha testing defeats the visibility buffer and costs more than LOD meshes. Forgetting that disk size grows: a hierarchy plus full-detail source can be several times the size of a mesh with three LODs.

## In VR

Virtualized geometry works in VR but its fixed per-pixel overhead (visibility buffer, material pass) doubles with two eyes at high resolution. Measure against classic LODs on standalone headsets, where it is usually not available.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Nanite: A Deep Dive](https://advances.realtimerendering.com/s2021/Karis_Nanite_SIGGRAPH_Advances_2021_final.pdf) (Brian Karis, Rune Stubbe, Graham Wihlidal (Epic Games), 2021). The full design: 128-triangle clusters, the group-simplify-split DAG with locked boundaries, error-based cut, two-pass occlusion culling, software rasterization of small triangles, the visibility buffer and streaming.
- [Nanite Virtualized Geometry in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/nanite-virtualized-geometry-in-unreal-engine) (Epic Games, 2025). What Nanite supports and what it does not, its visualization modes, fallback meshes and performance advice.
- [meshoptimizer](https://github.com/zeux/meshoptimizer) (Arseny Kapoulkine, 2025). Open-source cluster building, border-locked simplification and cluster LOD tools, the building blocks for a Nanite-style hierarchy in any engine.
- [Virtual Geometry in Bevy 0.14](https://jms55.github.io/posts/2024-06-09-virtual-geometry-bevy-0-14/) (JMS55, 2024). A from-scratch reimplementation in an open-source engine, explaining each step and what went wrong along the way.
- [GPU-Driven Rendering Pipelines](https://advances.realtimerendering.com/s2015/aaltonenhaar_siggraph2015_combined_final_footer_220dpi.pdf) (Ulrich Haar, Sebastian Aaltonen (Ubisoft), 2015). The earlier cluster-based GPU-driven pipeline (64-triangle clusters culled in compute) that Nanite builds on.
