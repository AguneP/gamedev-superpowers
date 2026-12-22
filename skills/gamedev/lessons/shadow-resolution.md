# Cascades and virtual shadow maps

Also called: CSM, PSSM, virtual shadow maps, shadow clipmaps, texel snapping.

Spend shadow texels where the player can see them. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/shadow-resolution/

## Symptoms

- sun shadows swim when the camera pans
- shadow page cache keeps invalidating

## Not when

Use one map for a small fixed arena if the smallest required shadow already resolves.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Resolution where the pixels are: cascade splits or page-based maps.
- Filtering and source radius: hides texel edges and sets how penumbrae soften.
- Bias: trades acne against detached shadows.
- What casts: proxies, alpha-tested foliage and vertex animation drive the cost.
- Caching static casters: cheap until the casters or the sun move.
- Screen-space contact shadows: small detail that the map cannot hold, such as grass.

## Shipping bar

What a shipped version does that a first working version leaves out: Fortnite Chapter 4 replaced cascades, distance-field shadows, a far cascade and a per-character map with one virtual shadow map from the camera to the horizon. To hold 60 fps it dropped sun shadow caching, halved the resolution target, removed alpha test from foliage, gave trees shadow-proxy meshes of 60 thousand triangles or more, and left grass to screen-space contact shadows.

Signs of the first-try version, to look for in a render or a run:
- Visible bands where shadow sharpness or technique changes with distance
- Distant shadows that are blurry blocks or vanish before the horizon
- Grass and small props float with no contact shadow

From [Virtual Shadow Maps in Fortnite Battle Royale Chapter 4](https://www.unrealengine.com/tech-blog/virtual-shadow-maps-in-fortnite-battle-royale-chapter-4).

## Targets and checks

Track a stationary fence shadow in world space during a slow pan. Check for crawl between texel steps, jumps across split boundaries and missing shadows from off-camera posts. Log near texel pitch and caster draws. With virtual maps compare Cached Page visualization and GPU time with wind on and off. Runnable recipes: [visual](../../game-verify/visual.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Split positive camera depth between the near plane and shadow distance. Blend uniform and logarithmic split positions. Fit each slice in light space with stable extent, include off-camera casters that can reach it and snap the center to the texel pitch. Overlap neighboring slices and blend their shadow results across the overlap. For virtual maps compare requested, cached and invalidated pages along the same route.

- **Unity:** In the URP Asset under Shadows compare Max Distance, Cascade Count and the split controls.
- **Unreal:** Use Virtual Shadow Map cache visualization and inspect moving casters.
- **Godot:** Tune DirectionalLight3D split distances and blend splits.

## In VR

Fit shared cascades to both eye frusta to prevent unilateral cutoffs.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Parallel-Split Shadow Maps on Programmable GPUs](https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-10-parallel-split-shadow-maps-programmable-gpus) (NVIDIA). Compare uniform and logarithmic split distributions.
- [Cascaded Shadow Maps](https://learn.microsoft.com/en-us/windows/win32/dxtecharts/cascaded-shadow-maps) (Microsoft, 2020). Splitting the view into cascades, fitting and stabilising them.
- [Virtual Shadow Maps in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/virtual-shadow-maps-in-unreal-engine) (Epic Games). Inspect clipmaps, page requests and cache invalidation.
- [Sample Distribution Shadow Maps](https://www.advances.realtimerendering.com/s2010/Lauritzen-SDSM(SIGGRAPH%202010%20Advanced%20RealTime%20Rendering%20Course).pdf) (Andrew Lauritzen, 2010). Places cascade splits and tightens each cascade's bounds from the pixels the camera actually sees that frame, in place of hand-tuned split distances.
- [Virtual Shadow Maps in Fortnite Battle Royale Chapter 4](https://www.unrealengine.com/tech-blog/virtual-shadow-maps-in-fortnite-battle-royale-chapter-4) (Andrew Lauritzen and Ola Olsson (Epic Games), 2023). What it took to ship one shadow path from the player's feet to the horizon at 60 fps: resolution cuts, caching given up, shadow proxies and grass.

Shipped games:

- **Fortnite Battle Royale**: Virtual Shadow Maps replaced the whole mix with one path, paired with Nanite. Epic converted most geometry to Nanite, and kept shadow proxy meshes for trees, which still typically have over 60,000 triangles. [Virtual Shadow Maps in Fortnite Battle Royale Chapter 4](https://www.unrealengine.com/tech-blog/virtual-shadow-maps-in-fortnite-battle-royale-chapter-4)
