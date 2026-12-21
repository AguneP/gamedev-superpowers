# Sharpening after TAA

Also called: contrast adaptive sharpening, CAS, FidelityFX CAS, sharpen filter, unsharp mask, TAA blur, oversharpening, halo, ringing, sharpening pass.

Win back the detail that anti-aliasing blurred, without halos. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/contrast-adaptive-sharpening/

## Symptoms

- the image looks soft after turning on temporal anti-aliasing
- sharpening makes bright and dark rims around edges
- fine textures, wires and text look smeared
- the picture looks crunchy or oversharpened
- turning up sharpness makes noise and shimmer worse

## Use it when

Use it when temporal anti-aliasing or upscaling leaves the image softer than you want and a plain sharpen filter produces bright and dark rims around high-contrast edges. It suits games with fine textures, foliage, wires and small text, and it is cheap: one pass over the final image. Skip it when the image is already crisp, when the source is noisy or heavily compressed, since sharpening raises noise along with detail, and when the softness is ghosting or blur from motion, which sharpening makes more visible rather than fixing. Offer a strength slider, because taste and display size differ.

## Not when

Do not use it to hide ghosting, blur from motion or a render scale that is too low: sharpening makes those more visible. Do not run it before the anti-aliasing resolve or on HDR values before tone mapping. Skip it for noisy or heavily compressed images, where it raises the noise along with the detail. Leave the UI out of it, and let the player turn it down.

## Targets and checks

Render a hard step edge from 0.2 to 0.8, blur it with a Gaussian of 1 pixel, and run the pass at sharpness 1 beside a fixed-strength kernel with amp = 1: assert the adaptive output overshoots the local minimum and maximum by less than the fixed one. Assert that a flat patch of any value comes back unchanged, and that every output is within 0 and 1. For a neighbourhood with minimum 0.2 and maximum 0.8, assert amp = 0.5. Check that sharpness 0 gives peak -0.125 and sharpness 1 gives -0.2. Compare a frame with the pass bypassed and enabled: the standard deviation of a fine-texture patch, such as thin low-contrast stripes, should rise by roughly 1.3 to 2.3 times from sharpness 0 to 1, with no new rims around bright shapes. Time the pass at the target resolution and keep it a small part of the frame budget. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Add a sharpening pass as the last image-space step before the UI is drawn, on the display-referred colour (0 to 1) after temporal anti-aliasing and tone mapping. Per output pixel read the centre e and its four neighbours b, d, f, h. Compute mn = min and mx = max over those five values per channel, amp = sqrt(clamp(min(mn, 1 - mx) / mx, 0, 1)), peak = -1 / lerp(8, 5, sharpness), w = amp * peak, and output clamp((w * (b + d + f + h) + e) / (1 + 4 * w), 0, 1). Expose sharpness as a 0 to 1 setting, default about 0.5, and a bypass toggle. Add a debug view that shows amp as a greyscale image so busy edges read dark and flat or faint areas read bright, and a split screen of the pass on and off.

- **Unity:** Add the pass as a full-screen render pass that runs after temporal anti-aliasing and tone mapping and before the UI overlay. No built-in contrast adaptive sharpening pass is cited here, so port the shader above and check its position in the frame with a frame capture.
- **Unreal:** AMD publishes FidelityFX CAS as a feature patch for registered Unreal Engine developers (see the GPUOpen page). Without the patch, add a post-process step that runs after the engine's temporal anti-aliasing and tone mapper, and keep the interface out of it.
- **Godot:** A CompositorEffect is the hook for a custom pass: its callback runs on the rendering thread at a stage you choose, and the latest stage, after transparent geometry, still comes before Godot's built-in post-processing. Colour at that point is scene colour, not final display colour, so either run the sharpening in a later canvas pass or convert before measuring distance to white.

## Traps

Sharpening before temporal anti-aliasing, so the history blends the sharpening into mush and flickers. Sharpening the HDR image before tone mapping, where the distance-to-white measure has no meaning, then wondering why bright areas ring. Forgetting to divide by one plus four times the weight, so flat areas change brightness. Running it after the interface is drawn, which puts halos around text. Pushing the slider to the maximum to hide a blur that comes from a too-low render scale, and ending up with crawling noise instead. Applying a fixed filter strength and then lowering it until the halos vanish, which also removes the detail you wanted back.

## In VR

Sharpening each eye separately is fine. Keep the strength low and test with head motion, not a still frame: crawling noise from sharpening is easy to notice in a headset.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [AMD FidelityFX Contrast Adaptive Sharpening (CAS)](https://gpuopen.com/fidelityfx-cas/) (AMD GPUOpen, 2023). What the technique is for: per-pixel adaptive sharpening that targets an even level across the image, built to restore detail after temporal anti-aliasing, with optional scaling in the same pass.
- [FidelityFX CAS source (ffx_cas.h)](https://github.com/GPUOpen-Effects/FidelityFX-CAS/blob/master/ffx-cas/ffx_cas.h) (AMD GPUOpen). The reference shader: the 3 x 3 window, the soft minimum and maximum, the amplitude with its square root, the sharpness-to-weight mapping from -1/8 to -1/5 and the normalised kernel sum.
- [CompositorEffect](https://docs.godotengine.org/en/stable/classes/class_compositoreffect.html) (Godot Engine contributors, Godot 4). The hook for custom full-screen passes in Godot, with the stages at which the callback can run.
