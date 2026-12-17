# Upscaling: spatial and temporal

Also called: DLSS, FSR, XeSS, TSR, TAAU, FSR 2, FSR 3, NIS, STP, temporal upscaling, super resolution, Temporal Super Resolution.

Once the scene is rendered below output resolution, something has to fill in the missing pixels. A bilinear stretch just blends neighbors, so the image goes soft and thin details break up. Spatial upscalers (FSR 1, NIS) work from that one frame: they find edges, stretch along them rather than across, and sharpen, which is cheap and looks crisper but cannot invent detail that was never sampled. Temporal upscalers (DLSS, FSR 2 and 3, XeSS, Unreal's TSR, Unity's STP, PS5 Pro's PSSR) move the camera by a different sub-pixel offset every frame and accumulate the samples into a full-resolution history, moved along by motion vectors, so over a few frames a still image recovers close to native detail. Their weak points are ghosting and smearing wherever motion vectors are missing or wrong.

**Read first** [DLSS 2.0: Image Reconstruction for Real-Time Rendering with Deep Learning](https://www.nvidia.com/en-us/on-demand/session/gtcsj20-s22698/) by Edward Liu (NVIDIA). How temporal reconstruction recovers detail from jittered low-resolution frames, and what inputs it needs.

## When to use it

Whenever you render below output resolution. Temporal upscaling is the default on PC and console; use spatial upscaling where temporal is too expensive or its ghosting is unacceptable, which includes most VR.

## When not to use it

Do not add an upscaler if you already render at native resolution within budget, if the game is pixel art or 2D, or if the CPU is the bottleneck. Do not choose a temporal upscaler when most of your content lacks motion vectors (vertex-animated meshes, many alpha-blended effects, scrolling textures) until you have fixed that: use spatial upscaling or accept the ghosting. In VR prefer spatial or the platform's option. Never stack two upscalers or run one together with separate TAA.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Feed the upscaler the low-resolution color, depth, per-pixel motion vectors for everything that moves (skinned meshes, particles, scrolling UVs), the sub-pixel jitter (Halton sequence) and a reactive mask for transparent effects; apply a negative mip bias of log2(renderScale); upscale before post-processing that should run at output resolution and before the UI; reset history on camera cuts; and offer quality presets (Quality ≈ 67 %, Balanced ≈ 58 %, Performance 50 %) on PC.

- **Unity:** URP asset → Quality → Upscaling Filter (Bilinear, FSR 1 spatial, STP temporal); HDRP adds DLSS/FSR 2 per camera. Motion vectors must be on for animated objects.
- **Unreal:** TSR is the default (r.AntiAliasingMethod 4) with r.ScreenPercentage; DLSS, FSR and XeSS via vendor plugins. Translucency needs 'Output Velocity' or a reactive mask.
- **Godot:** Scaling 3D Mode: Bilinear, FSR 1.0 (spatial) or FSR 2.2 (temporal); mip bias applied automatically.

## Symptoms

- image blurry after lowering resolution
- ghosting or smearing behind moving objects or particles
- thin lines and fences break up when upscaled
- textures look blurrier with upscaling on
- trails after a camera cut

## Mistakes to avoid

Missing motion vectors on animated objects, particles or scrolling textures, which then smear. No jitter, so the history has nothing new to add. No mip bias, so textures stay blurry. Forgetting to reset history on cuts. Over-sharpening, which brings back aliasing. Running the upscaler after the UI or after film grain.

## Check that it worked

Compare GPU ms at native resolution and at about 0.67 scale with the upscaler on: expect a large drop. Take native and upscaled screenshots of the same frame and compare crops of thin wires, text and foliage. Test ghosting by strafing past an animated character, particles and a scrolling texture while capturing frames, looking for trails behind them. After a camera cut, assert the first frame shows no blend of the old view. Print the mip bias and check it equals log2(renderScale), about -0.58 at 0.67.

## Variants

Every upscaler renders fewer native pixels to save GPU time, then reconstructs output resolution using spatial edges, prior frames, or trained neural networks.

- **Bilinear / Bicubic** (Baseline): Interpolate neighboring rendered pixels mathematically from a single frame. Cost: nearly free. Good: zero latency, zero ghosting, works everywhere. Watch out: soft edges and shimmery sub-pixel detail.
- **Spatial edge-directed (FSR 1, NIS)** (2021): Detect local edge orientation in the current frame and sharpen along contours. Cost: very low (~0.3 ms). Good: no motion vectors needed, crisp UI-adjacent fallback, works on any GPU. Watch out: cannot invent missing sub-pixel detail; thin wires still alias.
- **Temporal analytic (TAAU, TSR, FSR 2/3)** (2018 →): Jitter camera sub-pixels each frame and accumulate history using motion vectors and neighborhood clamping. Cost: medium (~1 ms). Good: recovers near-native detail from 50–67% render scale across all GPU vendors. Watch out: disocclusion ghosting and shimmer if motion vectors or reactive masks are missing.
- **AI temporal (DLSS, XeSS)** (2020 →): Feed jittered color, depth and motion vectors into a trained neural network running on matrix hardware. Cost: medium (hardware accelerated). Good: best thin-wire reconstruction and lowest ghosting at aggressive ratios. Watch out: vendor hardware ties (or slower DP4a fallback); still needs clean engine motion vectors.

## In VR

Temporal upscalers are rarely used in VR: constant head motion makes ghosting obvious and the history fights reprojection. VR titles usually combine a modest render scale with MSAA, foveated rendering and, at most, a spatial upscale or the compositor's own sharpening.

## Sources

- [DLSS 2.0: Image Reconstruction for Real-Time Rendering with Deep Learning](https://www.nvidia.com/en-us/on-demand/session/gtcsj20-s22698/) (Edward Liu (NVIDIA), 2020). How temporal reconstruction recovers detail from jittered low-resolution frames, and what inputs it needs.
- [AMD FidelityFX Super Resolution](https://gpuopen.com/fidelityfx-superresolution/) (AMD, 2024). Open-source spatial (FSR 1: edge-adaptive upsample plus RCAS sharpening) and temporal (FSR 2/3) upscalers, with integration guides covering jitter, mip bias and reactive masks.
- [High Quality Temporal Supersampling](https://advances.realtimerendering.com/s2014/index.html) (Brian Karis (Epic Games), 2014). The temporal accumulation every upscaler builds on: jitter, history reprojection and neighborhood clamping against ghosting.
- [Temporal Super Resolution](https://dev.epicgames.com/documentation/en-us/unreal-engine/temporal-super-resolution-in-unreal-engine) (Epic Games, 2024). TSR settings and screen percentage in Unreal.
- [Introduction to Spatial-Temporal Post-processing](https://docs.unity3d.com/Manual/urp/stp/stp-upscaler.html) (Unity, 2024). Unity 6's STP upscaler: requirements, how to enable it, and its debug views.
- [Exploring DLSS 2.0 in Unreal Engine](https://tomlooman.com/unreal-engine-dlss-performance/) (Tom Looman, 2021). Side-by-side quality and GPU-time measurements of DLSS against Unreal's TAA at several internal resolutions, with the render-pass cost of DLSS itself. Dated (DLSS 2.0, UE4) but a good model of how to evaluate an upscaler.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/upscaling

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
