# Building a BVH with surface area costs

Also called: SAH, binned BVH, bounding volume hierarchy, BVH refit.

Trade build time for fewer ray tests. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/bvh-construction/

## Symptoms

- rays visit both children too often
- BVH misses long thin triangles

## Do not use it when

Prefer a fast rebuild if the object disappears before enough rays amortize the search.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Bin centroids per axis, accumulate counts and full primitive bounds from both ends, then minimize Ctrav + Cisect × (AL NL + AR NR) / Aparent. Compare against the leaf cost and reject empty partitions.

- **Unity:** Benchmark a CPU or compute BVH separately from the opaque hardware builder.
- **Unreal:** Separate mesh build and trace timings in ray tracing diagnostics.
- **Godot:** Prototype a flat node array with AABB bounds in a compute buffer.

## Traps

Centroids choose bins, but surface areas must bound whole primitives. Coincident centroids need a leaf or a forced fallback for a hard leaf cap. For deforming geometry, compare refit cost plus tracing time with periodic rebuilds.

## Check that it worked

Replay the same rays through both trees and brute force. Compare nearest hits, build time and total node and primitive tests.

## In VR

Reuse geometry acceleration across both eye views.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [On fast Construction of SAH-based Bounding Volume Hierarchies](https://publications.sci.utah.edu/publications/wald07/fastbuild.pdf) (Ingo Wald, 2007). Compare binning with testing every possible split plane.
- [Bounding Volume Hierarchies](https://pbr-book.org/4ed/Primitives_and_Intersection_Acceleration/Bounding_Volume_Hierarchies) (Pharr, Jakob and Humphreys). Follow the scan over buckets and the decision to emit a leaf.
- [Maximizing Parallelism in the Construction of BVHs, Octrees, and k-d Trees](https://doi.org/10.2312/EGGH/HPG12/033-037) (Tero Karras, 2012). Fast parallel BVH builds on the GPU, the kind of build behind per-frame acceleration structure updates.
