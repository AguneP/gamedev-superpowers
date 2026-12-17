# Foveated rendering

Also called: FFR, fixed foveated rendering, eye-tracked foveation, ETFR, dynamic foveation, VRS, variable rate shading, foveation, fragment density map, gaze-tracked rendering, Tier 2 VRS.

The eye sees sharply only in a few degrees around the point it looks at, and the lenses blur the edges of a headset's view anyway. Foveated rendering shades the center at full rate and the periphery at a lower one, so the GPU spends its time where it shows. Fixed foveation assumes you look straight ahead and is available on almost every standalone headset. Eye-tracked foveation (PSVR2, Quest Pro, Apple Vision Pro, Varjo) moves the sharp region with the gaze and can lower the periphery much further. Done too aggressively, the edges shimmer and look blocky when you glance sideways.

**Read first** [Foveated 3D Graphics](https://doi.org/10.1145/2366145.2366183) by Brian Guenter, Mark Finch, Steven Drucker, Desney Tan, John Snyder. The first rendering system that lowered resolution outside the gaze point and measured how far users let it go.

## When to use it

On every standalone headset (fixed foveation is cheap and nearly free in quality) and on eye-tracked headsets for large GPU savings. Less useful when the bottleneck is the CPU or the vertex stage: foveation only reduces pixel shading.

## When not to use it

Do not expect a gain when the frame is CPU-bound or vertex-bound: foveation only reduces pixel shading. Quick test: lower the render resolution; if GPU time does not fall clearly, foveation will not help either. Do not set it to the highest level without checking the edges inside the headset, and keep text and HUD out of the low-rate rings. Full-resolution post-processing can erase the saving. Use eye-tracked foveation only where the headset has eye tracking and the player allows it; otherwise use fixed.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Enable foveated rendering through the platform's API (variable rate shading, fragment density maps or the vendor's foveation levels), start at the medium level, use eye-tracked foveation where the headset has it, keep text and HUD out of the low-rate rings, and verify by capturing the shading-rate image and by glancing at the edges in the headset for shimmer.

- **Unity:** URP: XRDisplaySubsystem.foveatedRenderingLevel (0–1) and foveatedRenderingFlags = GazeAllowed for eye tracking; Meta and PS5 XR providers map it to their hardware path.
- **Unreal:** Variable Rate Shading (r.VRS.Enable) with the XR fixed/eye-tracked foveation image generator (xr.VRS.FoveationLevel, xr.VRS.GazeTrackedFoveation); MetaXR plugin exposes Quest foveation levels.
- **Godot:** OpenXR: Foveation Level and Dynamic Foveation in the XR settings (Vulkan mobile renderer, fragment density map).

## Symptoms

- GPU-bound in VR even though the scene is simple
- blocky or shimmering pixels at the edge of the headset view
- standalone headset too hot or dropping frames on fill-rate heavy scenes

## Mistakes to avoid

Turning it to the highest level and never looking at the periphery in the headset. Putting thin high-contrast detail (text, wires) in the periphery, where it shimmers. Expecting gains in a CPU-bound or vertex-bound frame. Forgetting that post-processing passes at full resolution can erase the saving.

## Check that it worked

On a fixed path in the headset, log GPU ms with foveation off, low, medium and high, and CPU ms too. Assert GPU time falls at each step and CPU time is unchanged, and pick the lowest level that meets the budget. Capture the shading-rate image to see the rings. Take a headset video while glancing sideways and check for shimmer or blockiness, and read text placed in the periphery.

## In VR

Quest: fixed foveation everywhere, eye-tracked on Quest Pro. PSVR2: eye-tracked foveation is the main GPU saving and is expected for most titles. PC VR: VRS-based foveation on NVIDIA and AMD; eye-tracked on Varjo and Pimax with eye tracking.

## Shipped games

- **The Lab / Aperture Robot Repair**: Fixed foveated rendering, radial density masking, adaptive quality and reprojection keep a VR app at 90 fps across a range of GPUs. [Advanced VR Rendering Performance](https://www.gdcvault.com/play/1023522/Advanced-VR-)

## Sources

- [Foveated 3D Graphics](https://doi.org/10.1145/2366145.2366183) (Brian Guenter, Mark Finch, Steven Drucker, Desney Tan, John Snyder, 2012). The first rendering system that lowered resolution outside the gaze point and measured how far users let it go.
- [Towards Foveated Rendering for Gaze-Tracked Virtual Reality](https://doi.org/10.1145/2980179.2980246) (Anjul Patney et al. (NVIDIA), 2016). Why naive foveation shimmers, and contrast-preserving filtering that hides the lower peripheral rate.
- [Foveated rendering](https://docs.unity3d.com/Manual/xr-foveated-rendering.html) (Unity, 2024). Unity's cross-platform foveation API (fixed and gaze-based) for URP on supported XR providers.
- [Fixed Foveated Rendering (FFR)](https://developers.meta.com/horizon/documentation/unity/os-fixed-foveated-rendering/) (Meta, 2024). Levels, costs and where the low-rate rings sit on Quest.
- [Variable Rate Shading: a scalpel in a world of sledgehammers](https://devblogs.microsoft.com/directx/variable-rate-shading-a-scalpel-in-a-world-of-sledgehammers/) (Jacques van Rhyn (Microsoft), 2019). The VRS tiers explained: per-draw, per-primitive and screen-space shading-rate images, the hardware feature behind fixed and eye-tracked foveation.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/foveated-rendering

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
