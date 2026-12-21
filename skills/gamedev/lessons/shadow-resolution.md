# Cascades and virtual shadow maps

Also called: CSM, PSSM, virtual shadow maps, shadow clipmaps, texel snapping.

Spend shadow texels where the player can see them. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/shadow-resolution/

## Symptoms

- sun shadows swim when the camera pans
- shadow page cache keeps invalidating

## Not when

Use one map for a small fixed arena if the smallest required shadow already resolves.

## Targets and checks

Measure near texel size, seam movement under a slow pan and caster work with wind on and off. Runnable recipes: [visual](../../game-verify/visual.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Fit stable light-space bounds to each split, snap the origin to a texel and blend across split boundaries. Compare caster draws with virtual page requests and invalidations on an equivalent camera route.

- **Unity:** Compare URP cascade splits and shadow distance.
- **Unreal:** Use Virtual Shadow Map cache visualization and inspect moving casters.
- **Godot:** Tune DirectionalLight3D split distances and blend splits.

## In VR

Fit shared cascades to both eye frusta to prevent unilateral cutoffs.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Parallel-Split Shadow Maps on Programmable GPUs](https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-10-parallel-split-shadow-maps-programmable-gpus) (NVIDIA). Compare uniform and logarithmic split distributions.
- [Cascaded Shadow Maps](https://learn.microsoft.com/en-us/windows/win32/dxtecharts/cascaded-shadow-maps) (Microsoft, 2020). Splitting the view into cascades, fitting and stabilising them.
- [Virtual Shadow Maps](https://dev.epicgames.com/documentation/en-us/unreal-engine/virtual-shadow-maps-in-unreal-engine) (Epic Games). Inspect clipmaps, page requests and cache invalidation.
