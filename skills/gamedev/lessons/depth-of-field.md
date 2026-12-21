# Depth of field and bokeh

Also called: DOF, bokeh, circle of confusion, CoC, f-stop, aperture, focus distance, cinematic DOF, scatter-as-gather, thin lens.

Blur by distance from the focus plane, without letting the background bleed over the foreground. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/depth-of-field/

## Symptoms

- sharp character has a blurry halo around it
- out-of-focus foreground has a hard cut-out edge
- focus pumps or flickers when the camera moves
- bokeh highlights are dull grey instead of bright discs
- depth of field costs several milliseconds

## Use it when

Use it in cutscenes, photo modes, dialogue close-ups, aiming down sights and menus over the game world, to lead the eye to the subject. Use it lightly or not at all in moment-to-moment gameplay, where the player must read the whole screen, and never in VR.

## Not when

Skip it in fast gameplay where the player must read every enemy, and in competitive modes. Do not use it to hide low-detail backgrounds; players turn it off and see them anyway. Always give players an off switch.

## Targets and checks

Place a sharp object in front of a blurred wall and check that no halo appears around its silhouette; place a blurred object in front of a sharp one and check its edge is soft, not cut out. Print the CoC at the focus distance (must be 0) and at infinity (A * f / (zf - f) in pixels). Pan the focus probe across an edge and check the focus distance eases over 0.1-0.3 s. Time the pass at 1080p; a half-resolution gather with 48 taps should be under 1 ms on console-class hardware. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Implement depth of field as a post pass on linear HDR color plus linear view depth. Compute a signed circle of confusion per pixel with the thin lens: CoC = A * f * (z - zf) / (z * (zf - f)), A = f / N, converted to pixels with sensor width (36 mm) and render width; clamp to a max radius (for example 16 px at 1080p). Downsample color and CoC to half resolution. Gather with a golden-angle disc of 32-64 taps; for each tap weight by smoothstep(r - 0.5, r + 0.5, tapCoC) so only taps whose own circle reaches this pixel contribute, and clamp a background tap's CoC to the center pixel's CoC so background cannot bleed over a sharper foreground. Blend near and far fields separately, upsample, and composite with the full-resolution sharp image by CoC. Drive focus from a depth probe at a screen point, smoothed over 0.1-0.3 s. Expose f-stop, focal length, focus distance and max radius. Run it before bloom and tone mapping.

- **Unity:** URP: Depth of Field override, Mode Gaussian (cheap, start and end distances) or Bokeh (Focus Distance, Focal Length, Aperture, Blade Count). HDRP: Depth of Field with Physical Camera focus mode, which reads aperture and focal length from the Camera, and a quality setting for near and far sample counts. Drive Focus Distance from a raycast in script for autofocus.
- **Unreal:** Post Process Volume > Lens > Depth of Field: Cinematic method uses the CineCamera's Focal Length, Aperture (f-stop) and Focus Distance. `r.DOF.Kernel.MaxForegroundRadius` and `MaxBackgroundRadius` cap the blur; Show > Visualize > Depth of Field shows near (green) and far (blue) layers.
- **Godot:** CameraAttributesPractical: DOF Blur Far/Near with distances and transitions, or CameraAttributesPhysical, which derives it from focal length, aperture and focus distance. Project Settings > Rendering > Camera > Depth Of Field sets bokeh shape (box, hexagon, circle) and quality.

## Traps

Blurring each pixel by its own CoC only, which leaves halos around sharp foreground and cut-out edges on blurry foreground. Computing CoC from non-linear depth. Running it after tone mapping, so bokeh highlights stay dull grey discs instead of bright circles. Snapping focus instantly when the probe crosses an edge, so the image pumps. A max radius so large that the half-resolution pass shows its texels.

## In VR

Do not use depth of field in VR: the eyes focus on their own and a blur that disagrees with where the player looks causes discomfort. Use it only on flat menus or photo captures.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Next Generation Post Processing in Call of Duty: Advanced Warfare](https://www.iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare) (Jorge Jimenez (Activision), 2014). Scatter-as-gather depth of field: per-tap CoC comparison, separate near and far fields, half-resolution gather with a fixed tap pattern, and why it beats sprite-based bokeh on console.
- [Practical Post-Process Depth of Field, GPU Gems 3 chapter 28](https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-28-practical-post-process-depth-field) (Earl Hammon Jr. (Infinity Ward), 2007). The Call of Duty 4 technique: CoC from depth, downsampled blur, and the trick of blurring the near-field CoC so foreground blur spreads over sharp pixels behind it.
- [Depth of Field: A Survey of Techniques, GPU Gems chapter 23](https://developer.nvidia.com/gpugems/gpugems/part-iv-image-processing/chapter-23-depth-field-survey-techniques) (Joe Demers (NVIDIA), 2004). The thin-lens circle of confusion formula and a survey of ray-traced, accumulation, layered and post-process methods with their artifacts.
- [How To Fake Bokeh (And Make It Look Pretty Good)](https://therealmjp.github.io/posts/bokeh/) (Matt Pettineo, 2011). Sprite-scattered bokeh with code: how bright pixels become aperture-shaped discs and what it costs.
- [Depth of Field in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/depth-of-field-in-unreal-engine) (Epic Games, 2025). Cinematic DOF with physical camera values (aperture, focal length, focus distance) and its foreground and background layers.
- [Depth of Field Volume Override reference for URP](https://docs.unity3d.com/Packages/com.unity.render-pipelines.universal@17.0/manual/post-processing-depth-of-field.html) (Unity Technologies, 2025). Gaussian and Bokeh modes, and how URP's Bokeh mode takes focal length and aperture.

Shipped games:

- **Call of Duty: Advanced Warfare**: Each effect got its own small slice of the frame. On Xbox One, bloom cost 0.35 ms, motion blur 0.52 ms while running, and depth of field 1.27 ms in a portrait shot. Bloom used a 13-tap downsample and a 9-tap upsample, one mip level at a time, so it stopped pulsing. [Next Generation Post Processing in Call of Duty: Advanced Warfare](https://www.iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare)
