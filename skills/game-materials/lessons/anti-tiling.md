# Hiding texture tiling

Also called: texture tiling, tile breakup, tiling breakup, detiling, de-tiling, anti-tile, stochastic texturing, stochastic sampling, procedural stochastic texturing, hex tiling, hextile, texture bombing, histogram-preserving blending, macro variation, macro texture, detail texture, texture repetition, no-tile texture, randomized texture tiling.

A tiling texture is cheap because it is small, and that is also why you can see it: the same patch of gravel every four meters becomes a grid of bright and dark blobs from a distance, and the eye finds a grid at once. Start with the cheap fixes. Add a low-contrast macro texture or noise at ten to fifty times the size so brightness drifts across tiles, and add a detail texture for close range. If repetition still shows, change how the texture is sampled. Texture bombing (Glanville, GPU Gems 2004) drops randomly placed copies into grid cells. Inigo Quilez gives three recipes: a random offset and mirror per tile blended at the borders (4 fetches), nine voronoi-weighted copies (9), or two offset copies mixed by low-frequency noise (2). A plain cross-fade of random patches washes out contrast, because averaging two unrelated samples shrinks variance; Heitz and Neyret (2018) fixed this with a histogram-preserving blend. Mikkelsen's hex tiling (2022) blends three hex tiles, samples the original texture and keeps contrast with a variance-preserving weight. Costs add up: Unity measured its hex terrain shader at about four times the cost of its basic one.

**Read first** [Texture repetition](https://iquilezles.org/articles/texturerepetition/) by Inigo Quilez. Three runnable ways to hide tiling with their costs (4, 9 and 2 texture fetches), the mip and gradient trap, and live Shadertoy links. The best place to start.

## When to use it

Use it on big surfaces seen from far away or at a grazing angle: terrain, roads, floors, big walls, rock faces. Pick the cheapest fix that works, in this order: a larger texture or a lower tile rate, a macro variation overlay plus a detail texture, layers painted at different tile rates with props and decals on top, a 2-sample offset or rotation blend, then hex or histogram-preserving sampling. Do not use hex or stochastic sampling on structured textures such as bricks, planks, floor tiles, wood grain or text: it breaks straight lines into broken crazy paving. Use unique textures, trim sheets or decals there. On mobile, skip the multi-sample techniques and rely on macro variation and decals.

## When not to use it

Do not start with hex or histogram-preserving sampling. A bigger tile size, one macro-variation overlay, layers at different tile rates and some props or decals remove most visible repetition for a fraction of the cost, and Unity's own guide lists these first. Skip stochastic sampling on structured textures (bricks, planks, tiles, text) where it breaks straight lines, and on mobile where 3 samples per layer is too much. If a texture is a unique hand-made asset, use a bigger texture or trim sheet instead.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Write sampleNoTile(tex, uv) and use it in the ground and wall shaders behind a quality switch. Mode 0 is a plain sample. Mode 1 samples twice with offsets chosen by a low-frequency noise (Quilez technique 3, 2 fetches). Mode 2 is hex tiling, 3 fetches: per hex cell, hash to a random offset (and a rotation of up to 180 degrees); weights from the hex barycentric coordinates raised to a contrast power (start 0.6), then a variance-preserving blend toward the texture's mean color. Always sample with textureGrad using derivatives of the original uv so mipmaps stay continuous. Rotate normal-map vectors back by the same angle. Debug views: tint each hex cell, and a flat checker test texture.

- **Unity:** Unity 6 has no stochastic sampling in the standard Lit shaders. The Shader Graph Terrain Shaders sample (Shader Graph 17.3, Unity 6.3) has three tile break-up layer types: Rotation (2 samples per texture, the second rotated 90 degrees and blended by a mask), Procedural (2 samples, procedural mask) and Hex (3 samples with random offset, rotation and scale per hex). Per layer in CNM packing Hex takes 9 samples, Rotation 7, Procedural 6 and Simple 3; in the cheaper CSNOH packing 6, 5, 4 and 2. The Unity Labs procedural-stochastic-texturing package adds a Sample Procedural Texture 2D node (histogram-preserving) but is an archived fork built on Shader Graph 6.7, so expect to port it.
- **Unreal:** I found no built-in stochastic or anti-tiling node in the UE 5.9 material expression docs. Common routes: multiply a large-scale macro texture or noise into Base Color, use Mohsen Tabasi's free MIT-licensed Hextile HLSL shader for Unreal (an implementation of Mikkelsen's paper), or write the sampling in a Custom node with explicit gradients. For terrain, interrupt repetition with decals and with road or spline meshes written into a Runtime Virtual Texture.
- **Godot:** No built-in anti-tiling in StandardMaterial3D. In a spatial shader use textureGrad() (available in Godot 4) with derivatives of the original uv and port the Quilez or hex code almost line for line. The Terrain3D plugin offers Terrain3DMaterial.macro_variation_enabled (two noise patterns at different scales and colors), dual_scaling_enabled (one texture gets a second scale by camera distance), and per-texture detiling_rotation and detiling_shift on Terrain3DTextureAsset. Godot's own decal docs also recommend Decal nodes to break up repetition.

## Symptoms

- i can see the texture repeating on the ground from far away
- the terrain shows a grid of bright and dark blobs
- large floors or walls look like wallpaper
- the texture is seamless but the repetition still shows
- randomizing uv offsets made visible lines appear at the tile borders

## Mistakes to avoid

Sampling the shifted copies with automatic derivatives: the random offsets break the uv continuity, the GPU picks the wrong mip level at tile borders and you get thin bright lines; use textureGrad with derivatives of the original uv. Cross-fading random patches linearly, which ghosts and loses contrast at every border. Rotating a normal map without rotating the normals back, so lighting tilts per tile; Mikkelsen also notes the average normal of the map must sit close to straight up, or the tilt shows. Using different random offsets for albedo, normal and roughness so the layers disagree. Hashing large world coordinates in 32-bit floats, which loses precision far from the origin (Mikkelsen provides a variant for this) and aliases at distance. Hex tiling a brick wall.

## Check that it worked

First render a flat numbered or checker test texture on the surface to see tile borders and rotation directly, and confirm there is no thin line at any border (compare neighboring pixels across a border; a mip bug shows as a 1-pixel bright line). Then take a screenshot of open ground at the farthest visible distance with the technique on and off, and compute the autocorrelation of the luminance: the peak at the tile period should drop by at least half (a starting threshold, not a law). Record GPU time: expect the sample count to rise by the number of extra fetches, 2x or 3x.

## Variants

Ways to hide tiling, cheapest and oldest first. Fetch counts are per texture map and per layer.

- **Macro variation and detail textures** (classic): Multiply a low-contrast large-scale texture or noise into the base color, and add a high-frequency detail texture up close. Cost: 1 extra fetch for the macro layer and 1 for the detail layer.. Good: Cheap, art-directable, works in every engine.. Watch out: Hides large-scale repetition but not a distinctive feature repeating on the base texture..
- **Texture bombing** (2004): Divide uv space into cells and place a small image at a random spot in each cell, compositing neighbors. Cost: 4 to 9 cell lookups per pixel.. Good: Scatter of discrete features (flowers, stains, pebbles) with no visible grid.. Watch out: Needs images with transparent edges; not for continuous textures..
- **Random tile offset and blend variants** (2015): Quilez's three recipes: a random offset or mirror per tile blended across borders, nine voronoi-weighted copies, or two offset copies mixed by low-frequency noise. Cost: 4, 9 or 2 fetches.. Good: Short code, no preprocessing, works on any tiling texture.. Watch out: Linear blends soften contrast; derivative handling needs care..
- **Histogram-preserving by-example noise** (2018): Blend 3 random patches per triangle of a grid after converting the texture to Gaussian values, then convert back, so contrast and color distribution are preserved. Cost: 3 fetches of the texture plus lookups of the precomputed transform textures.. Good: Best fidelity for stochastic textures (moss, sand, bark), about 20 times faster than earlier methods.. Watch out: Needs a precomputation step and engine integration; the original solver is slow..
- **Practical stochastic textures** (2019): Replaces the 3D transform by three 1D transforms, adds a prefiltered lookup table for mip levels and supports compressed formats. Cost: Same sampling as above, much cheaper precomputation.. Good: Practical for production; shipped as a Unity Shader Graph node prototype.. Watch out: Still needs the precomputed transform textures and a custom node..
- **Histogram-preserving blending for randomized tiling** (2019): Brent Burley's formulation per color channel with exponentiated blend weights that reduce ghosting and avoid lengthy precomputation. Cost: Random tiling with a few fetches plus per-channel math.. Good: Preserves contrast and structured detail better than a linear blend.. Watch out: More math per pixel than a simple blend..
- **Practical hex tiling** (2022): Three hex tiles per pixel with random offset and rotation, blended with a variance-preserving weight that works on the original texture. Cost: 3 fetches per map. In Unity's sample the hex terrain shader costs 3 to 4 times its basic shader.. Good: No precomputation; random rotation is especially good for normal maps.. Watch out: Crazy-paving look on regular patterns; some color quality trade-off compared with the histogram method..

## In VR

Break-up shaders add 2 to 3 times the texture fetches in both eyes, and the ground you stand on is the most scrutinized surface. Spend the budget on the nearest ground and use macro variation farther out. Test head motion for shimmer: wrong gradients make the tile borders crawl.

## Sources

- [Texture repetition](https://iquilezles.org/articles/texturerepetition/) (Inigo Quilez, 2015). Three runnable ways to hide tiling with their costs (4, 9 and 2 texture fetches), the mip and gradient trap, and live Shadertoy links. The best place to start.
- [High-Performance By-Example Noise using a Histogram-Preserving Blending Operator](https://eheitzresearch.wordpress.com/722-2/) (Eric Heitz and Fabrice Neyret, 2018). Shows why linear blending of random patches loses contrast and how a histogram-preserving blend fixes it, on a triangle grid with 3 patches per pixel. Claims more than 20 times faster than earlier by-example noise.
- [Procedural Stochastic Textures by Tiling and Blending](https://eheitzresearch.wordpress.com/738-2/) (Thomas Deliot and Eric Heitz, 2019). The practical version: three 1D histogram transforms instead of a slow 3D solver, a lookup table that fixes color drift in mip levels, and a note on compressed formats.
- [Practical Real-Time Hex-Tiling](https://www.jcgt.org/published/0011/03/05/paper.pdf) (Morten S. Mikkelsen, 2022). Hex tiling that samples the original texture with no precomputation, with a simple blend that is a good fit for normal maps, and the trade-off for color textures.
- [hextile-demo](https://github.com/mmikk/hextile-demo) (Morten S. Mikkelsen, 2022). MIT-licensed reference code (hextiling.h) and a variant for large worlds that keeps fractional precision far from the origin, plus the warning about normal maps that do not tile as height maps.
- [Chapter 20. Texture Bombing](https://developer.nvidia.com/gpugems/gpugems/part-iii-materials/chapter-20-texture-bombing) (R. Steven Glanville, 2004). The classic: a grid of cells, each with a random placement of a small image, and how to limit the work to 9 or even 4 cell lookups per pixel.
- [Terrain Shaders sample: Problems and Solutions](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Shader-Graph-Sample-Terrain-Solutions.html) (Unity Technologies, 2026). Rotation, procedural and hex break-up with sample counts, plus the cheap non-shader fixes: bigger scale, different tile rate per layer, and props that interrupt empty ground.
- [Terrain Shaders sample: Performance Comparison](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Shader-Graph-Sample-Terrain-Performance.html) (Unity Technologies, 2026). Relative GPU cost of the same terrain with simple, rotation, procedural and hex break-up (hex is about 3 to 4 times the cost of the basic shader).
- [Terrain3DMaterial](https://terrain3d.readthedocs.io/en/latest/api/class_terrain3dmaterial.html) (Terrain3D contributors, 2026). Godot's ready-made options: macro variation noise, dual scaling by camera distance, and the per-texture detiling settings on the texture asset.
- [Free tool: Hextile for Houdini and Unreal Engine](https://www.cgchannel.com/2023/02/free-tool-hextile-for-houdini-and-unreal-engine/) (Jim Thacker, CG Channel, 2023). Where to get a free HLSL implementation of Mikkelsen's hex tiling for Unreal, and the honest note that regular patterns such as brick get a crazy-paving look.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/anti-tiling

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
