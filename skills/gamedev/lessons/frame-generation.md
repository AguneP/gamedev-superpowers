# Frame generation

Also called: frame generation, DLSS 3, DLSS Frame Generation, FSR 3, frame interpolation, Reflex, Anti-Lag, optical flow.

Invent a frame between two real ones: smoother motion, not faster response. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/frame-generation/

## Symptoms

- the frame counter is high but the game feels laggy
- HUD text smears or ghosts with frame generation on
- one blurry frame after every camera cut
- uneven frame pacing with frame generation
- artifacts around fast-moving objects at low frame rates

## Use it when

Use it to make motion smoother on high-refresh displays when the game already runs at a good base rate, in single-player games where smoothness matters more than the last few milliseconds of latency. Avoid it in competitive games and from low base frame rates.

## Not when

Do not use it in competitive multiplayer, rhythm or fighting games where latency matters most, from base rates under about 60 fps, or as a way to meet a frame-rate target on paper. Do not interpolate across camera cuts or menus.

## Targets and checks

Compare input-to-photon latency using a high-speed camera or compatible hardware with generation off and on at matched settings. Test latency modes only in supported combinations. Label software marker intervals separately. Record frame pacing: presented frames should arrive at even intervals. Check HUD elements in a screen recording at 1/4 speed for smearing. Cut the camera and confirm no blended frame appears. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Integrate frame generation through the vendor SDK (FSR 3 frame generation via the FidelityFX SDK, DLSS Frame Generation via Streamline, XeSS Frame Generation) after upscaling. Provide per frame: color before UI, depth, motion vectors in the SDK's required convention and resolution, the camera matrices and a flag on camera cuts to reset. Render UI to a separate texture or use the SDK's UI callback so HUD elements are not interpolated. Follow the SDK latency requirements and use supported latency controls. Pace presentation so generated and rendered frames alternate at even intervals. Expose it as a player option, off by default when the base frame rate is under about 60 fps, and show base and output frame rates separately in the performance overlay. Measure input-to-photon latency with and without it.

- **Unity:** The upscaler settings of URP and HDRP (DLSS, FSR, STP) only upscale. Frame generation needs a vendor plugin or a native integration that owns presentation. Keep UI on a separate camera or overlay so it can be excluded.
- **Unreal:** Install the NVIDIA DLSS (Streamline) or AMD FSR plugins; enable Frame Generation and Reflex or Anti-Lag in the plugin settings. UI drawn by Slate/UMG is composited after generation when the plugin's UI hint is set up.
- **Godot:** Godot's FSR 2 option is for upscaling. Check native integration support for frame presentation before offering frame generation.

## Traps

Generating frames from the composited image including the HUD, so UI text smears and ghosts. Forgetting to reset on camera cuts, so one frame blends two shots. Turning it on from a low base rate to hit a 60 fps target and calling the game 60 fps. Not enabling the latency mode. Reporting only the output frame rate in benchmarks.

## In VR

Desktop frame generation is not used in VR; VR runtimes have their own reprojection (asynchronous timewarp and spacewarp), which synthesizes frames from head pose and motion vectors with tight latency rules.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [AMD FidelityFX Super Resolution 3 (FSR 3)](https://gpuopen.com/fidelityfx-super-resolution-3/) (AMD GPUOpen, 2023). The open-source frame interpolation: inputs it needs, UI handling, frame pacing and its integration guidance.
- [Introducing NVIDIA DLSS 3](https://www.nvidia.com/en-us/geforce/news/dlss3-ai-powered-neural-graphics-innovations/) (NVIDIA, 2022). How DLSS Frame Generation combines motion vectors with the optical flow accelerator, and why Reflex is part of the package.
- [Reflex SDK](https://developer.nvidia.com/performance-rendering-tools/reflex) (NVIDIA, 2025). The latency side: removing the render queue so the CPU starts each frame just in time, and measuring input-to-photon latency.
- [FidelityFX SDK](https://github.com/GPUOpen-LibrariesAndSDKs/FidelityFX-SDK) (AMD GPUOpen, 2025). The source of FSR 3 frame interpolation and optical flow, so you can read exactly how the in-between frame is built.
- [NVIDIA DLSS](https://developer.nvidia.com/rtx/dlss) (NVIDIA, 2025). The developer entry point for DLSS Super Resolution and Frame Generation through Streamline, with integration guides.
- [ExtraNet: Real-time Extrapolated Rendering for Low-latency Temporal Supersampling](https://sites.cs.ucsb.edu/~lingqi/publications/paper_extranet.pdf) (Jie Guo, Xihao Fu, Liqiang Lin, Hengjun Ma, Yanwen Guo, Shiqiu Liu, Ling-Qi Yan, 2021). The other route: predict the next frame from past ones so no rendered frame is held back, and see why moving shadows and newly uncovered areas make that hard.
- [Temporal Upscaling: Past, Present, and Future](https://gpuopen.com/gdc-presentations/2023/GDC-2023-Temporal-Upscaling.pdf) (Stephan Hodes (AMD), 2023, From slide 30). AMD's early look at FSR 3: where interpolation sits in the frame, and why non-linear motion, post-processing and UI are its hard parts.
