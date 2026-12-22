# Temporal denoising with SVGF

Also called: SVGF, spatiotemporal variance-guided filtering, a-trous wavelet, edge-stopping function, luminance moments, temporal accumulation, A-SVGF, denoising.

Blur hard where the light is noisy, and leave it alone where it is settled. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/svgf-denoising/

## Symptoms

- denoised shadows are blurred into a soft smear
- the denoiser over-blurs or leaves noise depending on the area
- noise boils right after the camera reveals new surfaces
- shadows detach from moving objects
- denoising costs too many milliseconds

## Use it when

Use it, or a library built on the same idea, for signals traced at about one ray per pixel: diffuse bounce light, soft shadows, ambient occlusion, rough reflections. Keep a G-buffer that is free of noise, since every edge test reads it. Look elsewhere when the camera rays themselves are random, as with stochastic depth of field or transparency, or when a vendor denoiser already covers your platform.

## Not when

Do not write it when NRD or an engine denoiser covers the signal and platform. Do not use it for stochastic camera effects, which leave the G-buffer noisy. Do not tune the three sigmas per scene first: the paper used one setting for all its scenes, so look for wrong inputs before changing them.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Temporal alpha: stability against lag
- History rejection tests: ghosting against noise on revealed surfaces
- Luminance sigma: how much noise is smoothed against how much lighting detail survives
- Number of a-trous passes: how wide the cleanup reaches and what it costs
- Which pass feeds the history: stability against accumulated blur
- Sample quality (blue noise, light sampling, ReSTIR): less noise to remove in the first place
- Splitting signals: each gets a filter that suits its noise

## Targets and checks

Compare with a converged reference of the same frame. With a still camera and light, the error should fall over the first frames and history length should reach its cap. Move a light and count the frames until a pixel is within 10% of the reference. Pan past a thin foreground object and look at the revealed strip: history length there must read 1. Print the GPU time of temporal, variance and each a-trous pass at the target resolution. Runnable recipes: [visual](../../game-verify/visual.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Write an SVGF denoiser for one noisy signal (start with diffuse GI or soft shadows) from a noise-free G-buffer. Divide out albedo. Reproject with motion vectors and test depth, normal and mesh id per bilinear tap, retry in 3 x 3, else reset. Accumulate color and the first two luminance moments with alpha = max(0.2, 1/historyLength). Variance = m2 - m1^2; with fewer than 4 frames of history use a 7 x 7 spatial estimate weighted by depth and normal. Run 5 a-trous passes with a 5 x 5 kernel and step 1, 2, 4, 8, 16, with edge stops on depth (scaled by the screen-space depth gradient, sigma_z 1), normal (sigma_n 128) and luminance (sigma_l 4 times the square root of the 3 x 3 Gaussian-blurred variance). Filter variance with squared weights. Store the first pass output as color history. Add debug views for history length, variance and each pass.

- **Unity:** HDRP ray-traced effects expose their own denoise options; a custom SVGF is a compute pass chain in a Custom Pass with history textures you allocate per camera.
- **Unreal:** Lumen and the ray-traced passes ship with their own temporal and spatial filtering. Write SVGF only for a custom signal, as global shaders added through the render dependency graph, or use NVIDIA's NRD plugin.
- **Godot:** No ray-traced pipeline ships with a denoiser for your own signals; write the passes in compute through RenderingDevice or a CompositorEffect, keeping your own history textures.

## Traps

Filtering light already multiplied by albedo, which blurs textures. Keeping the history from the last filter level, which piles blur on blur. Reusing the color weights unsquared to filter the variance. Using one reprojection test for depth with a fixed tolerance, which rejects slopes and accepts gaps. Trusting the temporal variance in the first frames after a surface appears. Sharing one history for direct and indirect light, whose noise differs.

## In VR

Each eye needs its own history and the two results can differ, which the viewer sees as shimmer that does not fuse. Head motion reveals new surfaces constantly, so the low-history path matters more. Test in the headset, and prefer baked or probe light where it serves.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Spatiotemporal Variance-Guided Filtering (paper)](https://cg.ivd.kit.edu/publications/2017/svgf/svgf_preprint.pdf) (Christoph Schied, Anton Kaplanyan, Chris Wyman and others, 2017). The whole algorithm with its constants, timings and a frank limitations section.
- [Falcor SVGF pass: reprojection shader](https://raw.githubusercontent.com/NVIDIAGameWorks/Falcor/master/Source/RenderPasses/SVGFPass/SVGFReproject.ps.slang) (NVIDIA, 2023). The history tests, the retry with a wider search and the moment accumulation as working code.
- [Falcor SVGF pass: a-trous shader](https://raw.githubusercontent.com/NVIDIAGameWorks/Falcor/master/Source/RenderPasses/SVGFPass/SVGFAtrous.ps.slang) (NVIDIA, 2023). The edge-stopping weights and how variance rides in the alpha channel.
- [Edge-Avoiding À-Trous Wavelet Transform for fast Global Illumination Filtering](https://jo.dreggn.org/home/2010_atrous.pdf) (Holger Dammertz, Daniel Sewtz, Johannes Hanika, Hendrik P. A. Lensch, 2010). The spatial filter SVGF builds on.
- [Gradient Estimation for Real-time Adaptive Temporal Filtering](https://cg.ivd.kit.edu/publications/2018/adaptive_temporal_filtering/adaptive_temporal_filtering.pdf) (Christoph Schied, Christoph Peters, Carsten Dachsbacher, 2018). A-SVGF: drops stale history where the light changed, the fix for SVGF's lag.
- [NVIDIA Real-Time Denoisers (NRD)](https://raw.githubusercontent.com/NVIDIA-RTX/NRD/master/README.md) (NVIDIA, 2026). What a production denoiser asks for as input, with current timings.
- [Q2RTX](https://github.com/NVIDIA/Q2RTX) (NVIDIA, 2019). A complete game whose path tracer is denoised by a descendant of this filter.
