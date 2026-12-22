# Voronoi diagrams and Worley noise

Also called: Voronoi diagram, Worley noise, cellular noise, F1, F2, Voronoi regions, Delaunay triangulation.

Split space by the nearest point, for regions, cracks and cells. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/voronoi-and-worley/

## Symptoms

- my cracks and cells look blurry
- voronoi regions are cut along straight lines
- the voronoi shader is too slow with many points
- cobblestone texture does not tile
- map regions look too regular or too random

## Use it when

Use Voronoi regions for map provinces, biome layouts, shattered glass and destruction fracture patterns, and spheres of influence. Use Worley F1 for bubbles, foam and cloud billows, and F2 − F1 for cracks, cobblestones, leather and cell walls. For exact geometric borders (to build meshes or graphs) compute the real diagram with Fortune's algorithm or a Delaunay triangulation instead of per-pixel lookups.

## Not when

Do not compute per-pixel Voronoi when you need region adjacency, area or polygon outlines (for a strategy map); build the real diagram once. Do not use it for organic shapes without borders, where fBm looks better.

## Targets and checks

Compare the 3×3 result against brute force over all sites on a 256 × 256 test image (target: identical ids at jitter 0.9 or less, at most 1 or 2 different pixels at jitter 1). Count distance tests per sample. Tile the texture 2 × 2 and look for seams at the edges. Runnable recipes: [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Implement jittered-grid Worley noise: one site per integer cell at cell + jitter * hash2(cell, seed), jitter in [0,1] (0.9 or less if borders must be exact; search 5x5 for a larger jitter). For a sample point, check the 3x3 neighboring cells (3x3x3 in 3D), track the two smallest distances F1 and F2 and the id of the nearest cell. Output region id (Voronoi), F1, and F2-F1 for borders. Make it tile by wrapping cell coordinates modulo the period. Debug view: regions colored by id, the chosen output, the two nearest sites for the pointer, and distance tests per pixel.

- **Unity:** Shader Graph has a Voronoi node (F1 with cell id, jittered grid). Unity.Mathematics has noise.cellular (F1 and F2) for C# and Burst. For mesh fracture use a Delaunay or Voronoi library on the CPU.
- **Unreal:** The material Noise node has a Voronoi function, and the Vector Noise node's Voronoi function returns the position of the closest site (use it as the cell id) and the distance; Chaos Fracture uses Voronoi patterns to break meshes in the editor.
- **Godot:** FastNoiseLite's Cellular type returns distance, distance2 and their combinations (Distance2Sub is F2 − F1) and cell value; use it in NoiseTexture2D or sample it from code.

## Traps

Brute-forcing every site per pixel in a shader, which is fine for 10 sites and a slideshow at 1,000. Searching only the pixel's own cell, so regions get cut along grid lines. Searching only 3×3 when jitter can exceed one cell, so the nearest site is missed; keep jitter ≤ 1. Taking F2 − F1 without a tiny threshold or smoothing, so borders alias into stair steps. Expecting it to tile without wrapping the cell hash by the period.

## In VR

Fine Worley cracks on surfaces next to the player shimmer in a headset; filter or fade them with distance and prefer normal-mapped cracks to thin unfiltered lines.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [A cellular texture basis function](https://doi.org/10.1145/237170.237267) (Steven Worley, 1996). The F1, F2 and Fn distance functions, how to test few cells per sample, and the textures you can build from them. Worley draws a random number of points per cell to avoid a visible grid.
- [Voronoi diagrams: a survey of a fundamental geometric data structure](https://doi.org/10.1145/116873.116880) (Franz Aurenhammer, 1991). The standard survey: properties, construction algorithms and uses across science.
- [Voronoi - distances](https://iquilezles.org/articles/voronoilines/) (Inigo Quilez). How to get exact border distances (not just F2 − F1) for clean, even-width cell walls in a shader.
- [Making maps with noise functions](https://www.redblobgames.com/maps/terrain-from-noise/) (Amit Patel, 2015). Shows where Voronoi regions fit next to noise when building game maps.

Shipped games:

- **Realm of the Mad God**: Patel built maps from about 1,000 Voronoi polygons instead of a million tiles, ran Lloyd relaxation twice to even out the random points, and set elevation from the distance to the coast. The game uses elevation and moisture to place monsters and vegetation. [Polygonal Map Generation for Games](https://theory.stanford.edu/~amitp/game-programming/polygon-map-generation/)
