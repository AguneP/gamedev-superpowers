# BSP trees

Also called: BSP, binary space partitioning, BSP tree, Doom renderer, Quake BSP, painter's algorithm, front-to-back order, convex leaves, CSG brushes, geometry brushes, visibility sorting without depth buffer.

A binary space partitioning (BSP) tree cuts space with a plane, then cuts each half again, until every leaf is a simple convex region. Built offline from a level's walls, it answers 'which side of this wall is the camera on?' at every node, and visiting the near side first gives an exact front-to-back order for any viewpoint, with no sorting at runtime. DOOM (1993) used this with no depth buffer: it walked the tree front to back, marked screen columns as solid once a wall covered them (solidsegs), and skipped whole subtrees whose bounding box was already hidden. Quake added a precomputed visibility set per leaf and used separate BSP hulls for collision against brushes; Source and Unreal kept brush-based BSP for level geometry. The cost is that the tree is static: building it splits polygons, rebuilding is slow, and moving objects have to live outside it. As GPUs got depth buffers and levels became mostly meshes, engines moved to bounding volume hierarchies (BVHs) and grids, which handle moving and arbitrary geometry and can be rebuilt every frame.

**Read first** [On visible surface generation by a priori tree structures](https://doi.org/10.1145/965105.807481) by Henry Fuchs, Zvi M. Kedem, Bruce F. Naylor. The original BSP-tree paper: split space by planes once, offline, so any viewpoint gets a correct back-to-front (or front-to-back) order cheaply.

## When to use it

Static, mostly planar indoor levels where you need exact visibility order or cheap point-in-region queries: software renderers, retro or tiny-memory targets, CSG level editors, and as the step before computing a PVS. Not for open worlds, dynamic geometry or dense meshes; use a BVH, octree or grid there.

## When not to use it

Don't write a BSP for a game on a modern engine. Unity, Unreal and Godot already cull and collide with BVHs and occlusion systems, and moving objects cannot live in a BSP. Consider it only for a software renderer, a retro-style engine, a CSG level tool, or as a step toward a PVS. It doesn't suit open worlds, dense meshes or procedural, destructible geometry. If you only need to know which room a point is in, a grid or a list of convex rooms is simpler.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Build a 2D BSP tree from a set of wall segments offline: pick a splitter (score = splits*8 + |front-back|), split any segment that straddles it, recurse until each leaf is convex. Store per node the plane and a bounding box per child. At runtime, traverse from the camera: visit the near child first, test the far child's box against the view frustum and a 1D 'covered columns' array, and stop once every screen column is covered. Use the same tree for point-in-leaf queries and segment-vs-world collision. Keep moving objects in a separate BVH or grid. Show a debug view of leaf ids and traversal order.

- **Unity:** No BSP in the renderer or physics. For brush-style blockouts use ProBuilder, then rely on baked occlusion culling and the physics engine's own acceleration structures. A BSP is only worth writing yourself for a custom software renderer or level tool.
- **Unreal:** Geometry (BSP) brushes still exist for blocking out levels with additive and subtractive CSG. Convert them to Static Meshes before shipping; meshes get proper LODs, lightmap UVs, Nanite and better culling.
- **Godot:** CSG nodes (CSGBox3D, CSGCombiner3D and friends) cover brush-style blockouts; bake them to a mesh for final levels. Visibility uses frustum and occlusion culling, not a BSP.

## Symptoms

- level compile takes minutes and the polygon count doubles after building
- thin cracks or 'hall of mirrors' smearing where walls meet
- moving doors or platforms need special-case code to draw and collide
- the camera sees through walls at certain angles (leaks)
- editing one wall forces a full rebuild of the level

## Mistakes to avoid

Choosing splitters only for balance, which explodes the polygon count through splits. Trying to put moving objects into the tree instead of a separate structure. Building the tree on the fly at load time for big levels and stalling. Using float epsilons inconsistently in classify, so slivers end up on both sides or neither, giving cracks and leaks. Assuming a BSP removes overdraw for free on a GPU, where an early depth pre-pass or occlusion culling is the real fix.

## Check that it worked

Build the tree on a test level and print node count, leaf count, depth and the segment count before and after splitting. A ratio above about 1.5 to 2 means the splitter choice is poor. Assert every leaf is convex, and that point-in-leaf results match a brute-force test for 10,000 random points. From 100 random camera positions, compare the tree's front-to-back order with a sort by distance on non-overlapping walls. Look at the debug view of leaf IDs and traversal order for cracks along split lines.

## In VR

A BSP itself is cheap, but its main gift, exact back-to-front order, matters less with a depth buffer. In VR the useful parts are leaf queries (which room is each hand or head in) and the visibility data built from the tree. Keep any runtime traversal stable between the two eyes, or objects can pop in one eye only. This holds on Quest, PC VR and PSVR2.

## Sources

- [On visible surface generation by a priori tree structures](https://doi.org/10.1145/965105.807481) (Henry Fuchs, Zvi M. Kedem, Bruce F. Naylor, 1980). The original BSP-tree paper: split space by planes once, offline, so any viewpoint gets a correct back-to-front (or front-to-back) order cheaply.
- [Graphics Programming Black Book, Ch. 59: The Idea of BSP Trees](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-59.md) (Michael Abrash, 1997). Plain-language explanation of BSP trees and how walking them gives a visibility order, by the Quake renderer's co-author.
- [Graphics Programming Black Book, Ch. 60: Compiling BSP Trees](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-60.md) (Michael Abrash, 1997). How a tree is built offline: choosing splitting planes and the trade-off between tree balance and number of splits.
- [DOOM source: r_bsp.c — BSP walk and solidsegs](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/r_bsp.c) (id Software, 1997). R_RenderBSPNode walks the tree front to back, R_CheckBBox skips whole subtrees whose bounding box is hidden, and the solidsegs array records screen columns already covered.
- [Doom Engine source code review](https://fabiensanglard.net/doomIphone/doomClassicRenderer.php) (Fabien Sanglard, 2010). Step-by-step pictures of DOOM's renderer: walk the BSP front to back, clip wall segs against an occlusion array, then fill floors and ceilings from visplanes.
- [Thinking Parallel, Part III: Tree Construction on the GPU](https://developer.nvidia.com/blog/thinking-parallel-part-iii-tree-construction-gpu/) (Tero Karras, 2012). How a BVH can be rebuilt from scratch every frame in parallel on the GPU, which is why dynamic scenes moved to BVHs instead of BSP trees.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/bsp-trees

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
