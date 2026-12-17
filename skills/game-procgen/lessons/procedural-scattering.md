# Procedural scattering and biomes

Also called: PCG framework, Poisson disk sampling, blue noise scatter, procedural foliage, biome generation, ecotope, Whittaker diagram, vegetation scatter, density map, foliage painter, mass place trees.

To fill a landscape you do not place objects, you write rules. First decide where something may grow: a density from 0 to 1 at every spot, multiplied together from masks such as slope, height, distance to a road and a painted map. Then turn density into points. Random points clump and leave bald patches; blue-noise or Poisson-disk points keep a minimum spacing and look natural, and Bridson's algorithm makes them in linear time with a grid and about 30 tries per point. Then let a biome decide what grows: temperature and moisture (the Whittaker diagram) pick a row in a table, and low-frequency noise makes groves and clearings. Place big layers first and let each smaller layer avoid what is already there. Guerrilla's Horizon Zero Dawn does this on the GPU around the player every frame: more than 500 asset types, over 100,000 objects and about 250 microseconds of GPU time. The property that matters most is stability: the same position must give the same result in any visit order, so seed from the world cell, never from a running random stream.

**Read first** [GPU-Based Procedural Placement in Horizon Zero Dawn](https://www.guerrilla-games.com/read/gpu-based-procedural-placement-in-horizon-zero-dawn) by Jaap van Muijden (Guerrilla). How a shipped open world places all its nature: artist-painted world data, ecotopes, density maps, a dither pattern with thresholds to discretize density into objects, and layered dithering to avoid collisions. The deck gives the numbers (500+ assets, 100,000+ objects, about 250 microseconds, about 4 MB per km2).

## When to use it

Use it when the world is too big to place by hand: forests, rock fields, debris, undergrowth, city litter. It is art-directable through masks and fits streaming, because each tile is generated from the seed alone. Do not use it for anything the player must find or rely on: quest items, cover, landmarks and arena layouts should be hand-placed or pinned, with the scatter avoiding them through a mask. For a small level, hand placement is faster and better. Do not use plain random scatter even for a quick pass: it clumps and overlaps, and a jittered grid or a blue-noise table costs almost nothing extra.

## When not to use it

Do not scatter anything the player must find or rely on; pin it by hand and subtract it from the masks. Do not build a biome graph for a small, fixed level. If you only need variety on a handful of props, hand-place with a few random yaw and scale values. And do not use the engine's unseeded random function anywhere in the pipeline, because the world will differ for each player and each streaming order.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Scatter per tile (64 m), with layers in order: trees, bushes, rocks, grass. For each layer, take world-anchored blue-noise points with spacing r (trees 4 m, bushes 1.5 m, rocks 2 m, grass 0.3 m) over the tile plus a margin of r, each point carrying a fixed rank in 0-1. Density(p) = smoothstep(slope) * smoothstep(height) * biome(temperature, moisture) * (1 - roadMask) * lowFreqNoise. Keep a point if density(p) > rank. Reject it if it is within r_a + r_b of a kept point from a bigger layer. Yaw, scale and variant come from hash(worldSeed, layerId, pointId). Output one instance buffer per tile and layer. Debug view: points colored by layer, a density heat map, and counts per tile.

- **Unity:** Unity 6 has no PCG framework in the core editor. The Terrain tools cover the baseline: Paint Trees with Mass Place Trees and Tree Density, detail painting with a Noise Seed and Noise Spread, and Terrain Settings for Tree Distance, Billboard Start, Fade Length and Max Mesh Trees (SpeedTree trees use the LOD group instead). For custom scatter, generate Poisson or blue-noise points in Burst jobs with Unity.Mathematics.Random seeded from a hash of the tile, then draw with Graphics.RenderMeshInstanced per tile, or add GameObjects and let the GPU Resident Drawer (URP, Forward+) instance them.
- **Unreal:** Use the Procedural Content Generation Framework plugin (enable it, plus the Geometry Script Interop plugin to sample static meshes): a PCG Graph on a PCG Component or PCG Volume. A typical chain is Surface Sampler on the Landscape, density from landscape layers or textures, filtering and self-pruning (remove overlapping points using bounds), Transform Points for yaw and scale, then Static Mesh Spawner. The component's Seed changes the result. Turn on Is Partitioned, and use Hierarchical Generation with a large grid for trees and a small one for grass; Runtime Generation builds around the player. The PCG Biome Core and Sample plugins are experimental, so check your engine version before shipping with them.
- **Godot:** No built-in scatter. Generate points in GDScript, C# or a compute shader with RandomNumberGenerator (seed set to a hash of the tile) and write them into a MultiMesh: instance_count, then set_instance_transform per point, or fill the buffer array in one call. Use one MultiMeshInstance3D per tile and layer so tiles are culled and streamed as a unit, and GeometryInstance3D visibility_range_end for distance. For trees you need collision, instance a StaticBody3D only inside a physics ring around the player.

## Symptoms

- my forest looks random and clumpy
- trees overlap each other or sit on roads
- the world changes when i come back from another direction
- i need to fill a huge map without placing every tree by hand
- biomes have hard straight edges

## Mistakes to avoid

Using uniform random points, which clump and leave holes; use Poisson-disk, jittered grid or a blue-noise table. Drawing from a running random stream, so the forest depends on the order the player streamed tiles in; seed from the world cell, the layer and the point id. Generating each tile on its own without a margin, so seams show double density or gaps; use world-anchored points and run the margin region too. Cutting biomes with hard thresholds, so the forest ends on a straight line; use smooth ranges and blend zones. Letting trees land on roads and rocks sit inside trees because no layer excluded another. Changing the layer order or adding a layer in a patch, which re-rolls every instance; version the generator and give each layer its own seed.

## Check that it worked

Generate tile A then tile B, then B then A, and diff the instance lists: they must be identical, and a 2 x 2 block generated at once must match four separate tiles, seams included. Check the minimum distance between any two points of the same layer with a grid: it must be at least r within 1 percent. Raise the density of a layer from 0.2 to 1.0 in steps: the count must rise and no existing point may move. Time one tile on the target hardware and keep it under 2 ms off the main thread.

## Variants

Ways to turn a density map into points, from the cheapest to the most structured.

- **Dart throwing** (1986): Pick random points and reject any that fall within r of an existing one. Cost: Slow as the domain fills, because most darts miss.. Good: Simple, and gives true Poisson-disk statistics.. Watch out: Gets very slow near saturation and is awkward to make tile-safe..
- **Grid and active list (Bridson)** (2007): Keep a grid of cells of size r over the dimension; grow from an active list by trying k = 30 points in the annulus r to 2r. Cost: O(n) time and memory.. Good: Fast, simple, works in any dimension.. Watch out: Inherently sequential and order-dependent, so tile borders need care..
- **Threshold-ranked blue noise** (2017): Pre-generate a tileable pattern in which each point has a threshold; keep the point where density exceeds it, scaled to the object's footprint. Cost: A texture lookup and a compare per point; runs fully parallel on the GPU.. Good: Density changes only add points; deterministic and stable at tile borders.. Watch out: Needs a good pattern per footprint and layered tests to avoid collisions between sizes..
- **Rule graph (PCG)** (2023): A node graph of samplers, attribute filters, pruning and spawners, partitioned into a grid and generated at runtime. Cost: Depends on the graph and the partition sizes.. Good: Artists can edit rules and see results live; hierarchical grids for different object sizes.. Watch out: A large framework to learn, parts still experimental..

## In VR

Stereo rendering doubles instanced draw work, so keep per-tile instance counts lower than on a flat screen. Fade-in and pop-in of scattered objects are very noticeable with depth cues: dither or fade over a few metres, and keep a hysteresis so objects at the radius do not flicker.

## Sources

- [GPU-Based Procedural Placement in Horizon Zero Dawn](https://www.guerrilla-games.com/read/gpu-based-procedural-placement-in-horizon-zero-dawn) (Jaap van Muijden (Guerrilla), 2017). How a shipped open world places all its nature: artist-painted world data, ecotopes, density maps, a dither pattern with thresholds to discretize density into objects, and layered dithering to avoid collisions. The deck gives the numbers (500+ assets, 100,000+ objects, about 250 microseconds, about 4 MB per km2).
- [Fast Poisson Disk Sampling in Arbitrary Dimensions](https://www.cs.ubc.ca/~rbridson/docs/bridson-siggraph07-poissondisk.pdf) (Robert Bridson, 2007). Two pages, the whole algorithm: a background grid with cells of r over the dimension, an active list, and k = 30 candidates in the annulus between r and 2r. It is O(n) and works in any dimension.
- [Making maps with noise functions](https://www.redblobgames.com/maps/terrain-from-noise/) (Amit Patel (Red Blob Games), 2015). Elevation and moisture noise turned into biomes with a lookup table, the banding problem of using elevation alone, and why the Whittaker triangle can be stretched into a square for a table or a GPU texture.
- [Biome](https://en.wikipedia.org/wiki/Biome) (Wikipedia contributors, 2026). Background on the Whittaker biome classification (temperature and precipitation) that the lookup tables approximate.
- [Procedural World Generation of 'Far Cry 5'](https://www.gdcvault.com/play/1025557/Procedural-World-Generation-of-Far) (Etienne Carrier (Ubisoft), 2018). Ubisoft's procedural tools for 100 square km: biomes, terrain texturing, freshwater networks and cliff rocks, with tools that fill space automatically and allow fine tuning. I could only verify the public abstract, not the slides.
- [Procedural Content Generation Overview for Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/procedural-content-generation-overview-for-unreal-engine) (Epic Games, 2026). The PCG framework's vocabulary: points with density, bounds and seed, the graph, the Surface Sampler, Transform Points and Static Mesh Spawner nodes, and the PCG component's Seed and Is Partitioned settings.
- [Using PCG Generation Modes in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/using-pcg-generation-modes-in-unreal-engine) (Epic Games, 2026). Partitioned, Hierarchical and Runtime Generation: a large grid for trees and boulders, a small grid for grass and stones, and how it ties into World Partition.
- [Add trees to the terrain](https://docs.unity3d.com/6000.0/Documentation/Manual/terrain-Trees.html) (Unity Technologies, 2026). Paint Trees and Mass Place Trees, Tree Density and spacing, and how trees are billboarded beyond a distance; the built-in baseline before you write your own scatter.
- [Optimization using MultiMeshes](https://docs.godotengine.org/en/stable/tutorials/performance/using_multimesh.html) (Godot Engine contributors, 2026). How to draw thousands of scattered instances with one node in Godot, including the transform and custom data buffers your scatter writes.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/procedural-scattering

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
