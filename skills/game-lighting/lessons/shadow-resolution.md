# Cascades and virtual shadow maps

Also called: CSM, PSSM, virtual shadow maps, shadow clipmaps, texel snapping.

Spend shadow texels where the player can see them. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/shadow-resolution/

## Symptoms

- sun shadows swim when the camera pans
- shadow page cache keeps invalidating

## Do not use it when

Use one map for a small fixed arena if the smallest required shadow already resolves.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Fit stable light-space bounds to each split, snap the origin to a texel and blend across split boundaries. Compare caster draws with virtual page requests and invalidations on an equivalent camera route.

- **Unity:** Compare URP cascade splits and shadow distance.
- **Unreal:** Use Virtual Shadow Map cache visualization and inspect moving casters.
- **Godot:** Tune DirectionalLight3D split distances and blend splits.

## Check that it worked

Measure near texel size, seam movement under a slow pan and caster work with wind on and off.

## In VR

Fit shared cascades to both eye frusta to prevent unilateral cutoffs.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Parallel-Split Shadow Maps on Programmable GPUs](https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-10-parallel-split-shadow-maps-programmable-gpus) (NVIDIA). Compare uniform and logarithmic split distributions.
- [Cascaded Shadow Maps](https://learn.microsoft.com/en-us/windows/win32/dxtecharts/cascaded-shadow-maps) (Microsoft, 2020). Splitting the view into cascades, fitting and stabilising them.
- [Virtual Shadow Maps](https://dev.epicgames.com/documentation/en-us/unreal-engine/virtual-shadow-maps-in-unreal-engine) (Epic Games). Inspect clipmaps, page requests and cache invalidation.
