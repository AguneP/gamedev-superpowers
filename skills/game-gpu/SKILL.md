---
name: game-gpu
description: "GPU programming: compute shaders, GPU-driven rendering and culling, and WebGPU. Use when moving simulation or culling to the GPU, rendering thousands of objects, or when CPU draw submission or per-object work is the bottleneck. Use it for small changes too: the lessons list the costs and traps. Not for finding the bottleneck in the first place (use game-performance)."
---

# GPU programming

How a GPU actually runs your code, and the parallel building blocks on top of it: compute shaders, scan, sort, GPU particles, GPU-driven rendering and WebGPU.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [performance](../game-verify/performance.md); per engine: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson. Not for finding the bottleneck in the first place (use game-performance).

## Lessons

| Lesson | Read it when |
| --- | --- |
| [How a GPU runs your code](lessons/gpu-architecture.md) (warp, wavefront, SIMT, occupancy, latency hiding, streaming multiprocessor) | a shader got slower after removing math; GPU utilization is high but throughput is low; compute shader is slower than the CPU version |
| [Compute shaders](lessons/compute-shaders.md) (GPGPU, ComputeShader, dispatch, thread groups, workgroups, compute kernel) | a cpu loop over tens of thousands of particles, agents or vertices dominates the frame; data already lives on the gpu but is copied to the cpu and back every frame; game hitches on the frame a compute result is read back |
| [WebGPU for games](lessons/webgpu.md) (WebGL, WebGL2, browser games, WGSL, web export, WebAssembly) | webgl2 build is cpu-bound by draw calls and state changes; a web game needs compute shaders for particles, culling or simulation; navigator.gpu is undefined on some players' devices |
| [GPU particles](lessons/gpu-particles.md) (GPU particles, compute particles, dead list, depth buffer collision, Niagara GPU, VFX Graph) | particle update takes several milliseconds on the CPU; uploading particle positions every frame is slow; particles fall through the floor or walls |
| [Parallel prefix sum (scan)](lessons/parallel-prefix-sum.md) (prefix sum, scan, exclusive scan, inclusive scan, stream compaction, Blelloch scan) | need to pack live items without a CPU round trip; atomic counter compaction produces random order; GPU scan gives wrong results at tile boundaries |
| [Async compute](lessons/async-compute.md) (async compute, asynchronous compute, compute queue, multiple queues, queue overlap, fence) | GPU profiler shows units idle during shadow or depth passes; async compute made the frame slower; compute queue work flickers or corrupts on one vendor |
| [GPU radix sort](lessons/gpu-radix-sort.md) (radix sort, LSD radix sort, Onesweep, GPU sort, FidelityFX Parallel Sort, digit histogram) | transparent particles draw in the wrong order; sorting on the CPU stalls the frame; GPU sort result is almost sorted but wrong |
| [GPU-driven rendering](lessons/gpu-driven-rendering.md) (Nanite, indirect draw, multi-draw indirect, ExecuteIndirect, GPU Resident Drawer, BatchRendererGroup) | render thread is saturated by draw calls and culling while the gpu is not busy; culling tens of thousands of instances takes milliseconds on the cpu; draw calls grow with the number of objects even after instancing |
