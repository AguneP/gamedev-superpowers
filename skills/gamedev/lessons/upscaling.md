# Upscaling: spatial and temporal

Also called: DLSS, FSR, XeSS, TSR, TAAU, FSR 2, FSR 3, NIS, STP, temporal upscaling, super resolution, Temporal Super Resolution.

Render small, show big, keep the detail. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/upscaling/

## Symptoms

- image blurry after lowering resolution
- ghosting or smearing behind moving objects or particles
- thin lines and fences break up when upscaled
- textures look blurrier with upscaling on
- trails after a camera cut

## Use it when

Whenever you render below output resolution. Temporal upscaling is the default on PC and console; use spatial upscaling where temporal is too expensive or its ghosting is unacceptable, which includes most VR.

## Not when

Do not add an upscaler if you already render at native resolution within budget, if the game is pixel art or 2D, or if the CPU is the bottleneck. Do not choose a temporal upscaler when most of your content lacks motion vectors (vertex-animated meshes, many alpha-blended effects, scrolling textures) until you have fixed that: use spatial upscaling or accept the ghosting. In VR prefer spatial or the platform's option. Avoid stacking upscalers. Follow the integration's AA requirements. STP uses TAA preprocessing and spatial filters may need an anti-aliased input.

## Targets and checks

Compare GPU ms at native resolution and at about 0.67 scale with the upscaler on: measure the net saving including reconstruction. Take native and upscaled screenshots of the same frame and compare crops of thin wires, text and foliage. Test ghosting by strafing past an animated character, particles and a scrolling texture while capturing frames, looking for trails behind them. After a camera cut, assert the first frame shows no blend of the old view. Print the mip bias and compare it with the active SDK recommendation including automatic bias. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

For temporal reconstruction, feed the upscaler the low-resolution color, depth, per-pixel motion vectors for everything that moves (skinned meshes, particles, scrolling UVs), the sub-pixel jitter (Halton sequence) and a reactive mask for transparent effects; use the SDK's mip bias and motion vector convention, accounting for automatic engine bias; upscale before post-processing that should run at output resolution and before the UI; reset history on camera cuts; and offer quality presets (Quality ≈ 67 %, Balanced ≈ 58 %, Performance 50 %) on PC.

- **Unity:** URP asset > Quality. Unity 6.7: Upscaler Priority, a list that runs the first upscaler the device supports (Bilinear, FSR 1, STP, and with vendor packages FSR 3 and 4, DLSS, MetalFX, PSSR). Older Unity 6 versions: Upscaling Filter (Bilinear, FSR 1, STP). HDRP: Dynamic Resolution in the HDRP asset, plus the camera's settings. Motion vectors must be on for animated objects.
- **Unreal:** TSR is the default (r.AntiAliasingMethod 4) with r.ScreenPercentage; DLSS, FSR and XeSS via vendor plugins. For TSR inspect Output Depth and Velocity on translucent materials. Use reactive masks where supported by the selected plugin.
- **Godot:** Scaling 3D Mode: Bilinear, FSR 1.0 (spatial) or FSR 2.2 (temporal); mip bias applied automatically.

## Traps

Missing motion vectors on animated objects, particles or scrolling textures, which then smear. No jitter, so the history has nothing new to add. No mip bias, so textures stay blurry. Forgetting to reset history on cuts. Over-sharpening, which brings back aliasing. Running the upscaler after the UI or after film grain.

## Variants

Every upscaler renders fewer native pixels to save GPU time, then reconstructs output resolution using spatial edges, prior frames, or trained neural networks.

- **Bilinear / Bicubic** (Baseline): Interpolate neighboring rendered pixels mathematically from a single frame. Cost: nearly free. Good: zero latency, zero ghosting, works everywhere. Watch out: soft edges and shimmery sub-pixel detail.
- **Spatial edge-directed (FSR 1, NIS)** (2021): Detect local edge orientation in the current frame and sharpen along contours. Cost: one-frame filter and sharpening cost at output resolution. Good: no motion vectors needed, crisp UI-adjacent fallback, works on any GPU. Watch out: cannot invent missing sub-pixel detail; thin wires still alias.
- **Temporal analytic (TAAU, TSR, FSR 2/3)** (2018 →): Jitter camera sub-pixels each frame and accumulate history using motion vectors and neighborhood clamping. Cost: history storage, reprojection and reconstruction at the chosen output size. Good: recovers near-native detail from 50–67% render scale across all GPU vendors. Watch out: disocclusion ghosting and shimmer if motion vectors or reactive masks are missing.
- **AI temporal (DLSS, XeSS)** (2020 →): Feed jittered color, depth and motion vectors into a trained neural network running on matrix hardware. Cost: medium (hardware accelerated). Good: can recover thin details at low input resolution with accurate motion. Watch out: vendor hardware ties (or slower DP4a fallback); still needs clean engine motion vectors.

## In VR

Temporal upscalers are rarely used in VR: constant head motion makes ghosting obvious and the history fights reprojection. VR titles usually combine a modest render scale with MSAA, foveated rendering and, at most, a spatial upscale or the compositor's own sharpening.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [DLSS 2.0: Image Reconstruction for Real-Time Rendering with Deep Learning](https://www.nvidia.com/en-us/on-demand/session/gtcsj20-s22698/) (Edward Liu (NVIDIA), 2020). How temporal reconstruction recovers detail from jittered low-resolution frames, and what inputs it needs.
- [AMD FidelityFX Super Resolution](https://gpuopen.com/fidelityfx-superresolution/) (AMD, 2024). FSR 1 spatial upsampling and sharpening, including requirements for the input image.
- [High Quality Temporal Supersampling](https://advances.realtimerendering.com/s2014/epic/TemporalAA.pptx) (Brian Karis (Epic Games), 2014). The temporal accumulation every upscaler builds on: jitter, history reprojection and neighborhood clamping against ghosting.
- [Temporal Super Resolution in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/temporal-super-resolution-in-unreal-engine) (Epic Games). TSR settings and screen percentage in Unreal.
- [Introduction to Spatial-Temporal Post-processing](https://docs.unity3d.com/Manual/urp/stp/stp-upscaler.html) (Unity, 2024). Unity 6's STP upscaler: requirements, how to enable it, and its debug views.
- [Exploring DLSS 2.0 in Unreal Engine](https://tomlooman.com/unreal-engine-dlss-performance/) (Tom Looman, 2021). Side-by-side quality and GPU-time measurements of DLSS against Unreal's TAA at several internal resolutions, with the render-pass cost of DLSS itself. Dated (DLSS 2.0, UE4) but a good model of how to evaluate an upscaler.
- [FidelityFX Super Resolution 2 (FSR2) technique guide](https://gpuopen.com/manuals/fidelityfx_sdk/techniques/super-resolution-temporal/) (AMD GPUOpen, 2026). What a modern temporal upscaler requires from your engine: Halton (2,3) jitter with a phase count tied to the upscale ratio, motion vectors at render resolution, a reactive mask for particles and alpha-blended objects, and a reset flag for camera jump cuts.
