# Variable rate shading

Also called: VRS, variable rate shading, coarse pixel shading, shading rate image, foveated rendering, contrast adaptive shading, Tier 2 VRS.

Run the pixel shader once per 2 x 2 or 4 x 4 pixels where nobody will notice. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/variable-rate-shading/

## Symptoms

- pixel shading cost dominates the GPU frame
- 4K output is too expensive
- lowering resolution blurs edges too much
- large calm areas of the screen cost as much as detailed ones
- VR frame misses the budget at full resolution

## Use it when

Use VRS when a game is bound by pixel shading cost: heavy deferred lighting, complex materials, 4K output, or VR. It works best on scenes with large calm or blurred areas. Expect little from it if shaders are cheap or if the frame is bound by bandwidth, geometry or the CPU.

## Not when

Skip VRS when pixel shading is cheap, on hardware without Tier 2 for content-adaptive use, and on 2D, pixel-art or text-heavy games. Never coarsen UI or post-processing passes.

## Targets and checks

Show the rate overlay and check calm areas are coarse while edges, text and detailed materials stay at 1x1. Compare screenshots with VRS on and off at 100 percent zoom; differences should be invisible at normal viewing. Measure GPU time of the geometry and lighting passes on and off in the same view; report saved percentage alongside the share of tiles at each rate. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Add Tier 2 VRS with a screen-space shading rate image. Each frame, run a compute pass over last frame's tone-mapped luminance (reprojected if the camera moved) per hardware tile (query the tile size: 8, 16 or 32): compute the maximum luminance difference between horizontal and vertical neighbor pairs; pick 1x1 above a threshold, 2x2 (or 2x1/1x2 by dominant gradient direction) in between, 4x4 below a lower threshold if supported. Force 1x1 on UI, text, the reticle and high-frequency materials; optionally coarsen tiles with high motion or strong depth-of-field blur. Bind the rate image for the opaque and translucent geometry passes only, not post-processing. Expose thresholds and a debug overlay tinting tiles by rate; log the fraction of pixel-shader invocations saved and the GPU time of the affected passes.

- **Unity:** Unity 6.1 adds variable rate shading for custom render passes on supported DX12, Vulkan and console platforms; check support at runtime before using it. For VR use the XR foveated rendering setting, which drives VRS or the platform's foveation.
- **Unreal:** VRS is controlled by `r.VRS.Enable` on supported hardware; the engine can build a contrast-adaptive rate image from the previous frame, and XR fixed or eye-tracked foveation uses the same path.
- **Godot:** Viewport > VRS Mode: Texture (you supply a rate image) or XR (foveation); Forward+ and Mobile renderers with Vulkan on supported GPUs. Project Settings > Rendering > VRS sets the default.

## Traps

Coarsening text, UI and thin high-contrast detail, which then looks blocky. Applying VRS to post-processing passes, where it blurs the final image. Choosing rates from the current frame instead of last frame's, which is impossible without a second pass. Ignoring that savings scale with pixel shader cost: measuring only total frame time on a CPU-bound scene and declaring that VRS does nothing. Not providing a fallback on hardware without Tier 2.

## In VR

VRS is a main tool for foveated rendering: full rate in the center or where the eye tracker says the user looks, coarse rates in the periphery that the lens already blurs. Keep the transition gradual and test for visible blocks in the periphery during head motion.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Variable Rate Shading (DirectX-Specs)](https://microsoft.github.io/DirectX-Specs/d3d/VariableRateShading.html) (Microsoft, 2019). The specification: Tier 1 per-draw rates, Tier 2 per-primitive and screen-space rate images, tile sizes, combiners and which rates are optional.
- [Turing Variable Rate Shading in VRWorks](https://developer.nvidia.com/blog/turing-variable-rate-shading-vrworks/) (NVIDIA, 2018). The hardware that introduced it, with content-adaptive, motion-adaptive and foveated rate selection.
- [AMD FidelityFX Variable Shading](https://gpuopen.com/fidelityfx-variable-shading/) (AMD GPUOpen, 2020). Open-source rate-image generation from last frame's luminance and motion vectors, ready to drop in.
- [Moving Gears to Tier 2 Variable Rate Shading](https://devblogs.microsoft.com/directx/gears-vrs-tier2/) (Microsoft and The Coalition, 2020). A shipped game's experience: how The Coalition built the rate image, what they excluded and what it saved.
- [Advanced API Performance: Variable Rate Shading](https://developer.nvidia.com/blog/advanced-api-performance-variable-rate-shading/) (NVIDIA, 2022). Short performance rules: when VRS pays off, what it does not save, and how to combine it with other techniques.
- [Variable rate shading](https://docs.godotengine.org/en/stable/tutorials/3d/variable_rate_shading.html) (Godot Engine, 2025). Godot's texture-based VRS mode, how to author a rate texture and its XR foveation use.

Shipped games:

- **Gears 5**: An edge filter on the previous frame finds flat areas and shades those more coarsely. The team measured up to 14% better GPU performance with no visible loss, and making the map of coarse areas took under 0.1 ms. [Moving Gears to Tier 2 Variable Rate Shading](https://devblogs.microsoft.com/directx/gears-vrs-tier2/)
