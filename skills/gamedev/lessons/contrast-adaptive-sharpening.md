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

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Anti-aliasing settings: a sharper history filter or a lower blend removes blur at its source.
- Render scale: below it, detail is missing and no filter brings it back.
- Texture mip bias: a small negative bias returns texture detail after TAA.
- Upscaler: FSR, DLSS and STP may sharpen already, and twice is too much.
- Sharpness: halos and noise against softness.
- Color space: linear input, encoded output.
- Order: after the curve, before grain and interface.

## Targets and checks

Render a hard step edge from 0.2 to 0.8, blur it with a Gaussian of 1 pixel, and run the pass at sharpness 1 beside a fixed-strength kernel with amp = 1: assert the adaptive output overshoots the local minimum and maximum by less than the fixed one. Assert that a flat patch of any value comes back unchanged, and that every output is within 0 and 1. For a neighbourhood with minimum 0.2 and maximum 0.8, assert amp = 0.5. Check that sharpness 0 gives peak -0.125 and sharpness 1 gives -0.2. Compare a frame with the pass bypassed and enabled: the standard deviation of a fine-texture patch, such as thin low-contrast stripes, should rise by about 1.1 to 1.5 times at sharpness 0 and 1.3 to 2.7 times at sharpness 1, most for the finest stripes, with no new rims around bright shapes. Time the pass at the target resolution and keep it a small part of the frame budget. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Add a sharpening pass as the last image-space step before the UI is drawn, on tone-mapped linear colour (0 to 1) after temporal anti-aliasing. If the image is already sRGB-encoded, decode it before the pass and encode the result. Add film grain after it. Per output pixel read the centre e and its four neighbours b, d, f, h. Compute mn = min and mx = max over those five values per channel, amp = sqrt(clamp(min(mn, 1 - mx) / mx, 0, 1)), peak = -1 / lerp(8, 5, sharpness), w = amp * peak, and output clamp((w * (b + d + f + h) + e) / (1 + 4 * w), 0, 1). Expose sharpness as a 0 to 1 setting, default about 0.5, and a bypass toggle. Add a debug view that shows amp as a greyscale image so busy edges read dark and flat or faint areas read bright, and a split screen of the pass on and off.

- **Unity:** URP: on the Camera choose Temporal Anti-aliasing and set Contrast Adaptive Sharpening; it is ignored when FSR or STP upscaling is on, because those sharpen themselves. HDRP: with TAA on the Camera, set Sharpening Mode to Contrast Adaptive Sharpening. Port the shader only if you need it without TAA.
- **Unreal:** Try the built-in one first: Sharpen in the Post Process Volume, or `r.Tonemapper.Sharpen` (0 off, 1 full strength, not on mobile). It is not CAS. AMD publishes CAS as a patch for registered Unreal developers (see the GPUOpen page).
- **Godot:** With FSR scaling, Rendering > Scaling 3D > FSR Sharpness already sharpens (0 is sharpest, 2 is softest). For CAS, a CompositorEffect is the hook for a custom pass: its callback runs on the rendering thread at a stage you choose, and the latest stage, after transparent geometry, still comes before Godot's built-in post-processing. Colour at that point is scene colour, not final display colour, so either run the sharpening in a later canvas pass or convert before measuring distance to white.

## Traps

Sharpening before temporal anti-aliasing, so the history blends the sharpening into mush and flickers. Sharpening the HDR image before tone mapping, where the distance-to-white measure has no meaning, then wondering why bright areas ring. Forgetting to divide by one plus four times the weight, so flat areas change brightness. Feeding it sRGB-encoded values, which the filter does not handle well. Adding film grain before it, so the grain gets sharpened too. Pushing the slider to the maximum to hide a blur that comes from a too-low render scale, and ending up with crawling noise instead. Applying a fixed filter strength and then lowering it until the halos vanish, which also removes the detail you wanted back.

## In VR

Sharpening each eye separately is fine. Keep the strength low and test with head motion, not a still frame: crawling noise from sharpening is easy to notice in a headset.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [AMD FidelityFX Contrast Adaptive Sharpening (CAS)](https://gpuopen.com/fidelityfx-cas/) (AMD GPUOpen, 2023). What the technique is for: per-pixel adaptive sharpening that targets an even level across the image, built to restore detail after temporal anti-aliasing, with optional scaling in the same pass.
- [FidelityFX CAS source (ffx_cas.h)](https://github.com/GPUOpen-Effects/FidelityFX-CAS/blob/master/ffx-cas/ffx_cas.h) (AMD GPUOpen). The reference shader: the 3 x 3 window, the soft minimum and maximum, the amplitude with its square root, the sharpness-to-weight mapping from -1/8 to -1/5 and the normalised kernel sum.
- [CompositorEffect](https://docs.godotengine.org/en/stable/classes/class_compositoreffect.html) (Godot Engine contributors, 2025). The hook for custom full-screen passes in Godot, with the stages at which the callback can run.
