# Poisson disk sampling

Also called: Poisson disk sampling, Bridson's algorithm, blue noise, Poisson disc, dart throwing, minimum distance scatter, jittered grid.

Scatter points that are random but never too close to each other. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/poisson-disk-sampling/

## Symptoms

- trees spawn inside each other
- random scatter looks clumpy with bare patches
- pickups overlap or appear in a pile
- my scatter gets slow with many objects
- forests look like a grid

## Use it when

Use it to scatter trees, rocks, grass clumps, pickups, enemy spawn points and stars, and for sample patterns in rendering (shadow filtering, AO kernels). Use a variable radius driven by a density texture for forests that thin out at their edges. Use a jittered grid instead when you need a fixed count and speed matters more than a perfect spacing; use plain random for things that should clump, like fallen leaves.

## Not when

Do not use it when the count must be exact and spacing is only nice to have (use a jittered grid), or when objects should clump. For millions of grass blades, use a tiled precomputed blue-noise pattern rather than running the sampler at runtime.

## Targets and checks

After generation, count pairs closer than r with a brute-force check on a test map (target: 0). Measure candidates tried per accepted point (about 37 for k = 30) and total time for your area. Check coverage: away from the border, no spot should be farther than about 1.3 r from a point. Check the count: about 0.65 × area / r². Runnable recipes: [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Implement Bridson 2007: grid cell size r/sqrt(2), one point per cell; active list seeded with one random point; per step pick a random active point, generate k=30 candidates uniformly in the annulus [r, 2r], accept the first whose 5x5 neighboring cells hold no point closer than r, otherwise retire the active point. Seed the RNG. Support a variable radius from a density map: check against max(r_a, r_b), size the cells from the smallest r and widen the search to cover the largest. Debug view: accepted points, active points highlighted, count of pairs closer than r (must be 0), and candidates tried per accepted point.

- **Unity:** No built-in sampler; write Bridson in C# (or a Burst job for large areas). Terrain trees can be placed from your points with TerrainData.SetTreeInstances. Store the seed with the scene so the layout is stable.
- **Unreal:** The PCG Framework's Self Pruning node removes overlapping points by radius after a Surface Sampler, which gives a similar result; Procedural Foliage simulates growth with collision radii. For exact Bridson, write a PCG custom node or C++.
- **Godot:** No built-in sampler; write it in GDScript or C# and feed the points to a MultiMeshInstance3D. Seed a RandomNumberGenerator.

## Traps

Checking every existing point for every candidate, which turns a linear algorithm into a quadratic one; use the grid. Making grid cells larger than r/√2, so two points can share a cell and the one-slot grid silently drops one. Sampling candidates uniformly in the square around the point instead of the annulus between r and 2r. Expecting an exact count: if you need exactly 200 trees, pick r = √(0.65 × area / count), then trim or adjust. Restarting with an unseeded RNG so the forest changes every load.

## In VR

Spacing matters more in VR because players walk between objects at their own scale: set r from the player's capsule so every gap between trunks is walkable, or deliberately smaller where you want a wall of trees.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Fast Poisson disk sampling in arbitrary dimensions](https://www.cs.ubc.ca/~rbridson/docs/bridson-siggraph07-poissondisk.pdf) (Robert Bridson, 2007). The one-page algorithm: background grid, active list, k tries in the annulus. Linear time in any dimension.
- [Stochastic sampling in computer graphics](https://doi.org/10.1145/7529.8927) (Robert L. Cook, 1986). Why Poisson disk patterns turn aliasing into noise, with the link to the spacing of cells in the primate retina.
- [Visualizing Algorithms](https://bost.ocks.org/mike/algorithms/) (Mike Bostock, 2014). An animated Bridson sampler next to uniform random and best-candidate sampling, with the active list drawn.
- [Making maps with noise functions](https://www.redblobgames.com/maps/terrain-from-noise/) (Amit Patel, 2015). The tree placement section compares noise-based and blue-noise placement on a map.

Shipped games:

- **The Witness**: Muratori sampled around points already placed instead: try candidates between one and two radii away, and retire a point after many failures. The pattern looks much the same and takes far fewer samples. [The Color of Noise](https://caseymuratori.com/blog_0010)
