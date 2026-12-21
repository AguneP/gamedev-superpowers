# CPU-bound or GPU-bound: where did my frame go

Also called: CPU-bound, GPU-bound, bottleneck, stat unit, game thread, render thread, frame timing, input latency, pipelining.

Three workers pass each frame along, and the slowest one sets the frame rate. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/cpu-vs-gpu-bound/

## Symptoms

- lowering graphics settings does not raise the frame rate
- the game is slow but the GPU usage is low
- removing gameplay systems does not help the frame rate
- the game feels sluggish even at a good frame rate
- frame rate drops in crowded scenes only

## Use it when

Use it first, every time a game misses its frame budget, and again after each optimisation, because fixing one stage often hands the bottleneck to another. Use the latency view when a game feels sluggish even though the frame rate looks fine.

## Not when

Do not use this classification alone for hitches: a single 80 ms spike is usually a shader compile, a garbage collection or a loading stall, not a bound stage. Profile spikes with a timeline capture of the exact frame.

## Targets and checks

Log game, render and GPU times for 300 frames with VSync off and report their medians and 99th percentiles. Halve render resolution and check the frame-time change: over 25 percent faster means GPU-bound. Freeze gameplay (pause AI, physics, animation) and check the change: faster means game-thread bound. After an optimisation, re-run both tests to see where the bottleneck moved. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Before optimizing, classify the frame. Record per-frame CPU game-thread time, render-thread time and GPU time (Unreal `stat unit`, Unity FrameTimingManager cpuMainThreadFrameTime / cpuRenderThreadFrameTime / gpuFrameTime, Godot Performance monitors plus RenderingServer.get_frame_setup_time_cpu and viewport_get_measured_render_time_gpu) for at least 300 frames in the slow scene, with VSync off. The bound stage is the one whose time is closest to the frame time. Confirm with two tests: drop render resolution to 50 percent (GPU-bound frames speed up), and pause gameplay systems or freeze the camera (CPU-bound frames speed up). Then profile only the bound stage: a CPU profiler (Tracy, Unreal Insights, Unity Profiler) for CPU-bound, a GPU capture (PIX, RenderDoc, Nsight, RGP) for GPU-bound. Report frame time, each stage's time and the input-to-display latency.

- **Unity:** Enable Frame Timing Stats in Player Settings, then read FrameTimingManager in a development build; the Profiler's CPU Usage module shows the main and render threads, and the GPU module (where supported) shows GPU time. `Gfx.WaitForPresentOnGfxThread` means GPU-bound; `Gfx.WaitForCommands` on the render thread means the main thread is late.
- **Unreal:** `stat unit` (Frame, Game, Draw, GPU, RHIT) and `stat unitgraph`; `r.ScreenPercentage 50` as the resolution test. Unreal Insights shows the game, render and RHI threads on one timeline with GPU timing; `ProfileGPU` breaks GPU time down by pass.
- **Godot:** Debugger > Monitors shows frame time and process times; Debugger > Visual Profiler splits CPU and GPU time per rendering step. Scale the 3D viewport with Rendering > Scaling 3D > Scale as the resolution test.

## Traps

Optimising whatever looks expensive in a profiler without checking which stage is late. Measuring with VSync on, where every stage looks idle because all of them wait for the display. Reading the GPU time as the time the GPU was busy when it includes waiting for the CPU. Profiling in the editor instead of a build. Forgetting that the bottleneck moves: lowering resolution on a GPU-bound game can leave it CPU-bound at a frame rate only slightly higher.

## In VR

VR runtimes report CPU and GPU frame times separately (SteamVR frame timing, the Meta Performance HUD); missing the budget on either triggers reprojection. GPU-bound is the common case in VR because of the high resolution; use fixed or eye-tracked foveation before cutting content.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [The Peak-Performance-Percentage Analysis Method for Optimizing Any GPU Workload](https://developer.nvidia.com/blog/the-peak-performance-analysis-method-for-optimizing-any-gpu-workload/) (Louis Bavoil (NVIDIA), 2018). How to tell from GPU counters whether a frame is limited by the GPU at all, and which unit inside it is the limiter.
- [A trip through the Graphics Pipeline 2011](https://fgiesen.wordpress.com/2011/07/09/a-trip-through-the-graphics-pipeline-2011-index/) (Fabian Giesen, 2011). What happens between your draw call and the GPU: the driver, the command buffer and the queues that let CPU and GPU run frames apart.
- [Stat Commands in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/stat-commands-in-unreal-engine) (Epic Games, 2025). `stat unit` shows Frame, Game, Draw and GPU times side by side: the standard first look at which stage is late.
- [Frame timing manager introduction](https://docs.unity3d.com/Manual/frame-timing-manager.html) (Unity Technologies, 2025). Per-frame CPU main thread, render thread and GPU times in a build, and how to read them to find the bottleneck.
- [The Profiler](https://docs.godotengine.org/en/stable/tutorials/scripting/debug/the_profiler.html) (Godot Engine, 2025). Godot's profiler and visual profiler, which split CPU and GPU frame time per rendering step.
- [Tracy Profiler](https://github.com/wolfpld/tracy) (Bartosz Taudul, 2025). An open-source frame profiler that draws CPU threads and GPU zones on one timeline, the same picture as the demo.
