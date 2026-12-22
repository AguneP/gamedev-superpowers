# Contact-hardening shadows

Also called: PCF, PCSS, penumbra, blocker search.

Find the blocker before choosing a blur radius. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/soft-shadows/

## Symptoms

- shadows look equally blurry at every height
- contact shadows are too soft

## Not when

Use fixed PCF when contact width barely changes or the search dominates GPU cost.

## Targets and checks

Check that a search with no blockers returns fully lit. At contact the estimated width should approach zero. Away from contact, doubling source width should double the estimated width before clamping. Runnable recipes: [visual](../../game-verify/visual.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Search a bounded region in linear light distance, reject non-blockers, return lit when none remain and estimate penumbra width as sourceWidth × (receiver − blocker) / blocker. Convert to map texels using the projection. Filter comparisons.

- **Unity:** In HDRP inspect PCSS softness, Blocker Sample Count and Filter Sample Count on a supported light.
- **Unreal:** With Virtual Shadow Maps compare SMRT contact hardening as you change Source Radius on a point light or Source Angle on a directional light.
- **Godot:** Use light size and shadow filter controls on a supported renderer.

## Traps

Averaging raw depth first creates an imaginary blocker. A single average blocker distance also fails when a near pole overlaps a distant roof. Check thin blockers and bias at the largest radius.

## In VR

Keep sample patterns consistent between eyes and inspect moving grain.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Percentage-Closer Soft Shadows](https://download.nvidia.com/developer/SDK/Individual_Samples/MEDIA/docPix/docs/PCSS.pdf) (Randima Fernando). Derive penumbra width from similar triangles.
- [Integrating Realistic Soft Shadows Into Your Game Engine](https://developer.download.nvidia.com/assets/gamedev/docs/PCSS_Integration.pdf) (Kevin Myers, Randima Fernando and Louis Bavoil, 2008). Turn a blocker search into a variable filter radius.
- [Common Techniques to Improve Shadow Depth Maps](https://learn.microsoft.com/en-us/windows/win32/dxtecharts/common-techniques-to-improve-shadow-depth-maps) (Microsoft, 2020). Acne, peter-panning, slope-scaled bias, fitting the light frustum and filtering, with diagrams.

Shipped games:

- **Call of Duty: Black Ops Cold War**: Scale shadow quality automatically: true ray-traced shadows at the high end, falling back to dynamic-resolution shadow maps that support plausible contact hardening. [Shadows of Cold War: A Scalable Approach to Shadowing](https://research.activision.com/publications/2021/10/shadows-of-cold-war--a-scalable-approach-to-shadowing)
