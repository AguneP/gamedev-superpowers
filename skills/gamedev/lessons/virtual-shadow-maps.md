# Virtual shadow maps

Also called: virtual shadow map, page table, physical page pool, clipmap, page cache, invalidation, Shadow Map Ray Tracing, coarse pages.

Render only the shadow pages the screen asks for, and keep them until something moves. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/virtual-shadow-maps/

## Symptoms

- shadows cost much more when trees or grass move
- shadows go blocky, missing or corrupt in heavy views with many lights
- parts of an animated mesh have missing shadows
- shadow depth time spikes on camera cuts and fast turns
- distant non-Nanite foliage dominates the shadow pass

## Use it when

Use it when the engine ships it, as Unreal Engine 5 does, and your scene has dense geometry that cascades blur or break at a distance. Epic designed it to pair with Nanite and says a project without Nanite is likely not a good fit. Keep cascades on mobile, standalone VR and simple scenes: they cost about the same every frame and need no page bookkeeping. Ray traced shadows are a different trade, with their own cost for animated geometry. Writing your own means a page table, request feedback, a physical pool, invalidation and filtering across page borders, so budget it as a system and not as a shader.

## Not when

Don't write a virtual shadow map system when the engine ships one or cascades meet the target. Don't enable it for a project without Nanite, on mobile, or for a small scene. Don't raise the page pool to hide an invalidation problem. Don't copy Fortnite's decision to turn caching off for the sun without measuring your own scene with it on.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Invalidation: what moves, deforms or has loose bounds decides how many cached pages redraw.
- Geometry path: Nanite or ordinary meshes changes the cost of filling a page by a large factor.
- Page count: resolution bias, screen resolution, light extents and the number of shadow casting lights.
- Projection: rays and samples per ray, and the light source radius or angle, set the soft shadow cost independently of caching.
- Content: shadow proxies, distance field shadows for distant ordinary meshes, contact shadows instead of casting for grass.

## Shipping bar

What a shipped version does that a first working version leaves out: Fortnite converted the vast majority of geometry to Nanite, kept shadow proxy meshes of about 60k triangles for trees, removed alpha testing, gave the water a depth prepass so it marks pages, filtered small objects out of coarse pages, left grass to contact shadows, and dropped sun caching and about half the resolution target to hold 60 fps.

Signs of the first-try version, to look for in a render or a run:
- Shadow time that triples when the wind starts
- Low resolution or absent shadows on water and other surfaces that do not write depth
- Large ordinary meshes such as terrain covering many pages

From [Virtual Shadow Maps in Fortnite Battle Royale Chapter 4](https://www.unrealengine.com/tech-blog/virtual-shadow-maps-in-fortnite-battle-royale-chapter-4).

## Targets and checks

Record Shadow Depths and Shadow Projection GPU time and the Allocated, Cached and Invalidated page counts for a still camera, a walking camera, a camera cut and the windiest view. Allocated pages must stay below the physical pool size. With separate static caching, invalidated static pages should be near zero. Compare the final shadows with a reference at the near, middle and far range, and check animated meshes for missing shadow parts. Runnable recipes: [visual](../../game-verify/visual.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

In an engine that has virtual shadow maps, enable them and tune; do not write your own. In Unreal: set Shadow Map Method to Virtual Shadow Maps, turn Nanite on for every supported mesh, then open the Cached Page and Shadow Casters visualizations and r.Shadow.Virtual.Stats 1 on the worst view. Reduce invalidations first: tight bounds, WPO Disable Distance or Shadow Cache Invalidation Behavior on animated things far away, static meshes left static. Then reduce pages: resolution LOD bias, light extents, number of shadow casting lights. Read Shadow Depths and Shadow Projection separately, since they answer to different levers. If you are building one yourself, ask first whether cascades plus caching of static casters already meets the target; then build page marking from the depth buffer, a page table, a fixed physical pool with an overflow counter, per-caster invalidation and a coarse fallback.

- **Unity:** URP and HDRP use conventional shadow maps with up to four directional cascades. HDRP adds shadow caching for punctual and area lights and for directional lights, which is the lever to reach for there.
- **Unreal:** Virtual Shadow Maps are the default for new UE5 projects (r.Shadow.Virtual.Enable for older ones). Pages are 128x128 in a 16k virtual map, directional lights use clipmaps, soft shadows come from Shadow Map Ray Tracing, and r.Shadow.Virtual.MaxPhysicalPages sizes the pool.
- **Godot:** DirectionalLight3D uses orthogonal or parallel split shadow maps with 2 or 4 splits. Tune directional_shadow_max_distance and the split distances.

## Traps

Judging the cost on a still scene: the pages are cached there, and the bill arrives with wind, crowds and moving lights. Leaving bounds inflated, or too small: inflated bounds invalidate pages that did not change, and small ones give missing shadows. Animating distant foliage with World Position Offset, which forces its pages to redraw although the leaves move by less than a texel. Running out of pool pages and reading it as a filtering bug. Expecting a light bias setting made for ordinary shadow maps to change anything: in Unreal the per-light Shadow Bias does not affect virtual shadow maps. Profiling with the visualization modes on.

## In VR

Page requests come from what both eyes see, and small head motion keeps asking for new pages at disocclusions. Unreal lists PS5, Xbox Series and recent desktop GPUs as targets, so do not plan on it for standalone headsets. On PC VR measure page counts and shadow time in the headset before adopting it.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Virtual Shadow Maps in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/virtual-shadow-maps-in-unreal-engine) (Epic Games). Pages, clipmaps, caching and invalidation, ray traced filtering, statistics and limits.
- [Virtual Shadow Maps in Fortnite Battle Royale Chapter 4](https://www.unrealengine.com/tech-blog/virtual-shadow-maps-in-fortnite-battle-royale-chapter-4) (Andrew Lauritzen and Ola Olsson (Epic Games), 2023). What a shipping game had to change, including giving up sun shadow caching at 60 fps.
- [Sparse Virtual Shadow Maps](https://ktstephano.github.io/rendering/stratusgfx/svsm) (J Stephano, 2023). Page tables, page faults, clipmaps and caching built from scratch for a small engine.
- [Efficient Virtual Shadow Maps for Many Lights](https://www.cse.chalmers.se/~uffe/ClusteredWithShadows.pdf) (Ola Olsson, Erik Sintorn, Viktor Kämpe, Markus Billeter, Ulf Assarsson, 2014). Virtual cube shadow maps for hundreds of lights inside a bounded memory budget.
- [Fitted Virtual Shadow Maps](https://www.cg.tuwien.ac.at/research/publications/2007/GIEGL-2007-FVS/) (Markus Giegl, Michael Wimmer, 2007). An earlier form of the idea: sample the view to find where shadow resolution is needed, then render tiles there.
- [DirectionalLight3D](https://docs.godotengine.org/en/stable/classes/class_directionallight3d.html) (Godot Engine contributors, 2026). The cascade settings to tune where there are no virtual shadow maps.
- [Render pipeline feature comparison](https://docs.unity3d.com/6000.0/Documentation/Manual/render-pipelines-feature-comparison.html) (Unity Technologies, 2026). What URP and HDRP offer for cascades and shadow caching.

Shipped games:

- **Fortnite Battle Royale**: Virtual Shadow Maps replaced the whole mix with one path, paired with Nanite. Epic converted most geometry to Nanite, and kept shadow proxy meshes for trees, which still typically have over 60,000 triangles. [Virtual Shadow Maps in Fortnite Battle Royale Chapter 4](https://www.unrealengine.com/tech-blog/virtual-shadow-maps-in-fortnite-battle-royale-chapter-4)
