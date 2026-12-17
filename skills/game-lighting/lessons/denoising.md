# Ray tracing denoisers

Also called: denoiser, NRD, NVIDIA Real-Time Denoisers, SVGF, ReBLUR, OptiX denoiser, OIDN, Open Image Denoise, DLSS Ray Reconstruction, ray reconstruction, temporal accumulation, noisy ray tracing.

At 1 sample per pixel, ray-traced shadows, reflections and GI are speckled noise. A real-time denoiser turns them into a clean image in 1-3 ms by reusing samples across time and space. Temporal accumulation reprojects each pixel into last frame using motion vectors and blends, often keeping 90-95% of history, which gives the equivalent of 10-30 samples. When history is invalid (disocclusion: a surface that was hidden last frame, or lighting that changed), the pixel has no history and must lean on a spatial filter. SVGF estimates per-pixel variance from history and blurs more where variance is high, using an edge-aware à-trous wavelet filter guided by depth, normal and luminance. NVIDIA NRD packages production denoisers: ReBLUR and ReLAX for diffuse and specular signals and SIGMA for shadows. DLSS Ray Reconstruction replaces the hand-tuned denoiser and upscaler with one neural network. The trade-off is always the same: more history gives less noise but more ghosting and lag; less history gives faster response but more flicker.

**Read first** [Spatiotemporal variance-guided filtering: real-time reconstruction for path-traced global illumination](https://doi.org/10.1145/3105762.3105770) by Christoph Schied, Anton Kaplanyan, Chris Wyman, Anjul Patney, Chakravarty R. Alla Chaitanya, John Burgess, Shiqiu Liu, Carsten Dachsbacher, Aaron Lefohn, Marco Salvi. SVGF: temporal accumulation, variance estimation and an edge-aware à-trous filter. The template most game denoisers still follow.

## When to use it

Any time you trace fewer than a few rays per pixel: RT shadows, AO, reflections, GI, path tracing. Use vendor libraries (NRD, DLSS RR, FidelityFX) when available; write your own only for simple signals like shadows or AO.

## When not to use it

Don't denoise images that already have plenty of samples (offline renders, baked lighting), and don't hand-write a denoiser when the engine or a vendor library (NRD, DLSS Ray Reconstruction, OIDN) is available; write your own only for simple signals such as shadows or AO. In VR, temporal denoising causes ghosting and eye differences, so prefer low-noise sources. Don't run TAA or an upscaler on the noisy image before the denoiser.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Denoise ray-traced diffuse GI per frame: demodulate albedo, reproject history with motion vectors, reject history where depth or normal differ beyond thresholds, accumulate with alpha = max(1/historyLength, 0.05) and track history length per pixel; estimate variance from temporal luminance moments (spatially for pixels with fewer than 4 frames of history); run 5 à-trous iterations with depth, normal and variance-scaled luminance edge-stopping; clamp history to the neighborhood color box to limit ghosting; remodulate albedo. Feed separate signals (diffuse, specular, shadow) to separate denoisers.

- **Unity:** HDRP has built-in denoisers on each ray-traced effect (and temporal accumulation for path tracing); the NVIDIA DLSS package exposes Ray Reconstruction in recent HDRP versions on supported GPUs.
- **Unreal:** Lumen and ray-traced effects have built-in denoisers; the NVIDIA DLSS plugin adds Ray Reconstruction, and the NRD/RTXDI branches and plugins expose NVIDIA's denoisers.
- **Godot:** No ray-traced denoiser is needed for its built-in GI; SDFGI and VoxelGI use temporal and spatial filtering internally, and TAA/FSR2 handle general temporal noise.

## Symptoms

- ghost trails behind moving characters in reflections or GI
- a light switches off but the room fades to dark over a second
- noisy halos appear around objects as they move (disocclusion)
- blotchy, crawling patterns on flat walls
- textures look smeared on surfaces with ray-traced lighting

## Mistakes to avoid

Denoising lighting multiplied by albedo, so textures get blurred. Missing or wrong motion vectors on animated, skinned or particle geometry, which causes ghost trails. One history length for everything, so moving lights leave glowing trails. Running TAA or the upscaler on noisy input before the denoiser. Feeding the denoiser jittered or inconsistent random numbers between frames, which shows up as crawling blotches.

## Check that it worked

Render a 1-sample frame, the same frame denoised, and a 1024-sample reference. The denoised image's error against the reference (RMSE or SSIM) should be well below the noisy image's, for example under a quarter. Move a light at constant speed and count the frames until a pixel's brightness is within 10% of its target, to measure lag and trails. Check texture detail is unchanged (compare sharpness in a textured area before and after) and that the pass costs 1-3 ms.

## Variants

A ray tracer gives about one noisy sample per pixel. The denoisers differ in what they trust to fill the gap: neighbors, the previous frame, or a trained network.

- **Spatial bilateral / à-trous** (2010): Blur the noisy lighting with a filter that stops at edges in depth, normal and color. The à-trous trick doubles the spacing between taps on each pass, so a few passes cover a wide area cheaply. Cost: low to medium; about five full-screen passes. Good: stateless: no motion vectors, no history, so no ghosting. Watch out: blurs detail and contact shadows; blotchy at one sample per pixel; blurs textures if the albedo is not separated.
- **SVGF** (2017): Accumulate over time with motion vectors, estimate per-pixel variance from the history, then run à-trous passes that blur more where variance is high. Cost: medium; a temporal pass plus about five spatial passes. Good: clean diffuse light and soft shadows from about one sample per pixel, and the filter adapts to the noise level. Watch out: ghosting and lag when lights or objects move; blurs sharp specular; blotchy right after disocclusion.
- **A-SVGF** (2018): Estimate temporal gradients by re-shading a few pixels with the previous frame's random numbers. Where lighting has changed, shorten the history. Cost: medium; SVGF plus a gradient estimation pass. Good: much less lag and ghosting when lights move, while static areas stay stable. Watch out: the renderer must cooperate by controlling its random numbers and re-shading samples; more complex than SVGF.
- **ReLAX / ReBLUR (NVIDIA NRD)** (2020s, NVIDIA): Production denoisers. ReLAX is à-trous based and was designed for RTXDI signals, ReBLUR is a recurrent blur, and SIGMA handles shadows. They take normals, roughness, motion and hit distance, and denoise each signal on its own. Cost: medium; several passes per signal. Good: ready to drop in, with variants for diffuse, specular, occlusion and shadow signals. Watch out: each signal needs its own packed inputs and tuning; fine detail can smear under motion.
- **Neural denoisers (OIDN)** (2010s →): A trained network filters the noisy image, guided by albedo and normal buffers. It handles anything from one sample per pixel to nearly converged. Intel's Open Image Denoise is the common library. Cost: high; a full network per frame, with a fast quality mode for previews. Good: the cleanest result from very few samples, with no hand-tuned filters and no vendor lock. Watch out: usually too heavy for a game frame; it filters a single frame, so temporal stability is up to you.
- **DLSS Ray Reconstruction** (2023, NVIDIA): One neural network replaces the hand-tuned denoisers and does the upscaling in the same step, trained on more data than DLSS 3. Cost: tensor-core time on RTX GPUs. Good: NVIDIA reports higher-quality ray-traced lighting than hand-tuned denoisers, with one component to integrate. Watch out: NVIDIA RTX only and a closed network you cannot tune; it still needs clean motion vectors, depth, normals and the noisy inputs.

## In VR

Temporal denoisers are dangerous in VR: head motion causes constant disocclusion, ghosting is very visible, and differences between the two eyes' denoised results break stereo. If you trace anything in VR, denoise both eyes consistently, keep history short and prefer signals that are already low-noise (baked or probe-based).

## Sources

- [Spatiotemporal variance-guided filtering: real-time reconstruction for path-traced global illumination](https://doi.org/10.1145/3105762.3105770) (Christoph Schied, Anton Kaplanyan, Chris Wyman, Anjul Patney, Chakravarty R. Alla Chaitanya, John Burgess, Shiqiu Liu, Carsten Dachsbacher, Aaron Lefohn, Marco Salvi, 2017). SVGF: temporal accumulation, variance estimation and an edge-aware à-trous filter. The template most game denoisers still follow.
- [Gradient Estimation for Real-time Adaptive Temporal Filtering](https://doi.org/10.1145/3233301) (Christoph Schied, Christoph Peters, Carsten Dachsbacher, 2018). A-SVGF: detects where lighting changed and drops history there, fixing the lag and ghosting of plain temporal accumulation.
- [NVIDIA Real-time Denoising (NRD) library](https://github.com/NVIDIA-RTX/NRD) (NVIDIA, 2024). Production denoisers: REBLUR (recurrent blur), RELAX (à-trous, designed for RTXDI) and SIGMA (shadows), with integration notes on inputs and motion vectors.
- [Generate Groundbreaking Ray-Traced Images with Next-Generation NVIDIA DLSS](https://developer.nvidia.com/blog/?p=69920) (NVIDIA, 2023). DLSS 3.5 Ray Reconstruction: a single network replacing hand-tuned denoisers, and what inputs it needs.
- [Q2VKPT](http://brechpunkt.de/q2vkpt/) (Christoph Schied, 2019). A fully path-traced Quake II using A-SVGF-style denoising; the code base that became Quake II RTX. Good for seeing a full denoiser in a real game.
- [Q2RTX](https://github.com/NVIDIA/Q2RTX) (NVIDIA, 2019). NVIDIA's Quake II RTX source: path tracing plus denoising in a complete, playable game.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/denoising

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
