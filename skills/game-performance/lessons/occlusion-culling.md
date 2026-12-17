# Occlusion culling

Also called: Umbra, HZB, Hi-Z, hierarchical Z buffer, occlusion queries, hardware occlusion queries, software occlusion, GPU occlusion culling, OccluderInstance3D, Cull Distance Volume, occluders, hidden object culling.

Frustum culling removes what is outside the camera's view, but in a city or an interior most of what is inside the view is hidden behind closer walls. Occlusion culling finds those hidden objects and skips them. Baked systems (Umbra in Unity, precomputed visibility in Unreal) cut the level into cells and store what each cell can see. Runtime systems test object bounds against a depth buffer of the big occluders, often a low-resolution hierarchical Z built on the GPU or the previous frame's depth. The test itself costs time, so it pays off where large occluders hide many objects.

**Read first** [Hierarchical Z-Buffer Visibility](https://doi.org/10.1145/166117.166147) by Ned Greene, Michael Kass, Gavin Miller. The depth pyramid used by most GPU occlusion culling today.

## When to use it

In dense scenes with large occluders. Skip it in open fields, space scenes and top-down cameras, where little is hidden and the test only adds cost.

## When not to use it

Skip it in open fields, space scenes, top-down cameras and small levels: little is hidden, so the test only adds cost. Signals: with the system toggled, the draw count barely changes in your busiest views. Do not mark every small prop as an occluder, only big opaque walls, buildings and terrain. A baked system does not fit procedurally generated or fully dynamic levels (use runtime hierarchical-Z culling there), and it does nothing for a GPU pixel bottleneck or CPU script cost.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Enable occlusion culling where large opaque occluders hide many objects (cities, interiors, terrain ridges): mark big static walls, buildings and terrain as occluders, small props only as occludees, bake visibility for static levels or use GPU hierarchical-Z culling for dynamic ones, and confirm with the engine's culling visualization and draw-call counts that it removes more than it costs.

- **Unity:** Window → Rendering → Occlusion Culling (bake); Unity 6 GPU occlusion culling with the GPU Resident Drawer.
- **Unreal:** On by default (hardware queries / HZB; Nanite uses two-pass HZB). Cut query count with a Cull Distance Volume or per-primitive Min/Max Draw Distance on small props (non-Nanite only), plus level streaming and HLOD. `r.VisualizeOccludedPrimitives 1`, `FreezeRendering` to inspect.
- **Godot:** OccluderInstance3D + Bake Occluders, enabled in Project Settings (Embree-based software raster).

## Symptoms

- draw calls stay high in interiors and cities even though little is visible
- frame time does not drop when looking at a wall
- objects pop in when a door opens

## Mistakes to avoid

Marking every small prop as an occluder, which bloats the bake and the test. Expecting it to help in an open landscape. Forgetting to rebake after moving walls. Doors and moving occluders treated as static, so objects pop in when the door opens.

## Check that it worked

Pick three to five fixed camera spots inside the densest area and record draw calls and CPU or GPU frame time with occlusion on and off. It is worth keeping only if net frame time is lower, not just the draw count. Use the engine view (Unreal `r.VisualizeOccludedPrimitives 1` and FreezeRendering, Godot's occlusion buffer debug draw, Unity's occlusion visualization). Take a screenshot with it on and off from the same spot: a pixel difference means something visible was culled. Walk through and open a door to check nothing pops in.

## In VR

One occlusion result can serve both eyes if the test uses a combined frustum; on Quest prefer baked occlusion, since GPU readback latency is costly.

## Shipped games

- **DOOM (1993)**: DOOM walks a BSP tree built offline, so walls come out in front-to-back order. Each wall column it draws is marked as solid, so walls behind it are skipped with no depth buffer. Floors and ceilings are filled afterward from visplanes, and too many of them crashes the game (128 max). [Doom Engine source code review](https://fabiensanglard.net/doomIphone/doomClassicRenderer.php)
- **DOOM Eternal**: GPU triangle culling plus merging survivors into one indirect draw per pipeline state saved up to 5 ms, and only works because the engine keeps very few uber shader variants. [Rendering the Hellscape of Doom Eternal](https://advances.realtimerendering.com/s2020/RenderingDoomEternal.pdf)
- **Quake**: After many runtime approaches failed to keep frame time steady, Quake precomputed which BSP leaves can see each other (the PVS) and draws only those. [Quake's Visible-Surface Determination (Graphics Programming Black Book, Ch. 64)](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-64.md)

## Sources

- [Hierarchical Z-Buffer Visibility](https://doi.org/10.1145/166117.166147) (Ned Greene, Michael Kass, Gavin Miller, 1993). The depth pyramid used by most GPU occlusion culling today.
- [Visibility Culling using Hierarchical Occlusion Maps](https://doi.org/10.1145/258734.258781) (Hansong Zhang, Dinesh Manocha, Tom Hudson, Kenneth E. Hoff III, 1997). Occluder selection and occlusion maps, the basis of many runtime systems.
- [Occlusion culling](https://docs.unity3d.com/Manual/OcclusionCulling.html) (Unity, 2024). Umbra-based baked occlusion: occluder/occludee flags, bake settings and visualization.
- [Visibility and Occlusion Culling](https://dev.epicgames.com/documentation/en-us/unreal-engine/visibility-and-occlusion-culling-in-unreal-engine) (Epic Games, 2024). Hardware occlusion queries, HZB, precomputed visibility and the debug views.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Ch. 19 Acceleration Algorithms (occlusion culling)). Occlusion queries, HZB and portal systems.
- [Unreal Engine Game Optimization on a Budget](https://tomlooman.com/unreal-engine-optimization-talk/) (Tom Looman, 2022). Occlusion and distance culling in practice: reduce the number of primitives considered (level streaming, HLOD, distance culling), find wasteful queries on tiny or far objects in RenderDoc, and note that Nanite uses a two-pass HZB on the GPU instead of per-object queries.
- [Doom Engine source code review](https://fabiensanglard.net/doomIphone/doomClassicRenderer.php) (Fabien Sanglard, 2010). Step-by-step pictures of DOOM's renderer: walk the BSP front to back, clip wall segs against an occlusion array, then fill floors and ceilings from visplanes.
- [DOOM source: r_bsp.c — BSP walk and solidsegs](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/r_bsp.c) (id Software, 1997). R_RenderBSPNode walks the tree front to back; the solidsegs array records screen columns already covered so hidden walls are skipped.
- [Visibility preprocessing for interactive walkthroughs](https://doi.org/10.1145/127719.122725) (Seth J. Teller, Carlo H. Séquin, 1991). The cell-and-portal visibility precomputation that Quake's PVS builds on: work out offline which cells can ever see which.
- [Michael Abrash's Graphics Programming Black Book, Special Edition](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-64.md) (Michael Abrash, 1997, Ch. 64: Quake's Visible-Surface Determination). Why Quake moved from runtime clipping to a precomputed potentially visible set per BSP leaf, and the dead ends on the way there.
- [Quake Source Code Review: rendition](https://fabiensanglard.net/quakeSource/quakeSourceRendition.php) (Fabien Sanglard, 2009). Shows the PVS as a per-leaf bit vector, and why it is run-length compressed to fit 1996 PC memory.
- [PVS](https://developer.valvesoftware.com/wiki/PVS) (Valve, 2026). What the potentially visible set is in GoldSrc/Source maps and how the map compiler computes it; useful for level designers controlling what draws.
- [GPU Gems: Programming Techniques, Tips, and Tricks for Real-Time Graphics](https://developer.nvidia.com/gpugems/gpugems/contributors) (Randima Fernando (ed.), 2004, Ch. 29 Efficient Occlusion Culling). Hardware occlusion queries, how to avoid stalling on their results, and when they pay off.
- [GPU Gems 2: Programming Techniques for High-Performance Graphics and General-Purpose Computation](https://developer.nvidia.com/gpugems/gpugems2/copyright) (Matt Pharr (ed.), 2005, Ch. 6 Hardware Occlusion Queries Made Useful). Coherent hierarchical culling: reuse last frame's query results so the CPU never waits on the GPU.
- [Michael Abrash's Graphics Programming Black Book, Special Edition](https://github.com/jagregory/abrash-black-book) (Michael Abrash, 1997, Ch. 64 Quake's Visible-Surface Determination). The path from beam trees to the precomputed potentially visible set (PVS) that Quake shipped.
- [Practical, Dynamic Visibility for Games](https://blog.selfshadow.com/publications/practical-visibility/) (Stephen Hill, Daniel Collin, 2011). Two shipped dynamic occlusion systems (Splinter Cell: Conviction's GPU Hi-Z test and Battlefield: Bad Company's software rasterizer) with their trade-offs.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/occlusion-culling

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
