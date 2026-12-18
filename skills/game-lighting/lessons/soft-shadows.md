# Contact-hardening shadows

Also called: PCF, PCSS, penumbra, blocker search.

Find the blocker before choosing a blur radius. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/soft-shadows/

## Symptoms

- shadows look equally blurry at every height
- contact shadows are too soft

## Do not use it when

Use fixed PCF when contact width barely changes or the search dominates GPU cost.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Search a bounded region in linear light distance, reject non-blockers, return lit when none remain and estimate penumbra width as sourceWidth × (receiver − blocker) / blocker. Convert to map texels using the projection. Filter comparisons.

- **Unity:** Inspect HDRP area shadow filtering and PCSS settings where supported.
- **Unreal:** Compare contact hardening under source radius changes and profile shadow filtering.
- **Godot:** Use light size and shadow filter controls on a supported renderer.

## Traps

Averaging raw depth first creates an imaginary blocker. A single average blocker distance also fails when a near pole overlaps a distant roof. Check thin blockers and bias at the largest radius.

## Check that it worked

Check zero gap, no blockers and a twofold change in source width at fixed depths.

## In VR

Keep sample patterns consistent between eyes and inspect moving grain.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Percentage-Closer Soft Shadows](https://download.nvidia.com/developer/SDK/Individual_Samples/MEDIA/docPix/docs/PCSS.pdf) (Randima Fernando). Derive penumbra width from similar triangles.
- [Integrating Realistic Soft Shadows Into Your Game Engine](https://developer.download.nvidia.com/assets/gamedev/docs/PCSS_Integration.pdf) (Kevin Myers, Randima Fernando and Louis Bavoil, 2008). Turn a blocker search into a variable filter radius.
- [Common Techniques to Improve Shadow Depth Maps](https://learn.microsoft.com/en-us/windows/win32/dxtecharts/common-techniques-to-improve-shadow-depth-maps) (Microsoft, 2020). Acne, peter-panning, slope-scaled bias, fitting the light frustum and filtering, with diagrams.
