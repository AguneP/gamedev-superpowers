# Single-pass scan with decoupled look-back

Also called: decoupled look-back, chained scan, single-pass scan, forward progress, decoupled fallback, reduce-then-scan, partition descriptor, prefix sum.

Publish what you know, then add up the neighbors behind you until one has the answer. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/decoupled-lookback-scan/

## Symptoms

- GPU scan is limited by memory bandwidth and reads the data twice
- single-pass scan hangs or triggers a device reset on some GPUs
- scan results are wrong once in a while, only under load
- compaction or radix sort is the largest compute pass in the frame

## Use it when

Use it when scan, compaction or radix sort over millions of items shows up in your profile and you control which GPUs run it, or can carry a fallback. For small arrays, or where the plain three-pass version already fits the budget, keep the simple one: it cannot hang.

## Not when

Do not use it where no progress behavior is known and you have no fallback, for arrays that fit one workgroup, or before measuring the three-pass version. Do not assume WebGPU or Metal behave like CUDA on NVIDIA.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Tile size: work per tile against the number of signals between tiles
- Partition assignment order: how long a tile can wait on one that has not started
- Spin limit before fallback: wasted waiting against duplicated work
- Descriptor layout and coherence: fences needed per publish
- Wave operations: speed of the reduction and scan inside a tile
- Whether the data is read more than once at all: the method's whole point

## Targets and checks

Compare with a CPU scan for sizes around tile boundaries and for millions of items, thousands of times in a row. Force the fallback path by skipping a publish in a test build and confirm the result is still right. Time it against reduce-then-scan and a buffer copy on each target GPU. Run on at least NVIDIA, AMD, Intel and, if you ship there, Apple or mobile hardware. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Start from a working reduce-then-scan and keep it as the reference and fallback path. Then build the single-pass version: one tile descriptor per partition holding status and value, cleared each dispatch; partition ids taken from an atomic counter; each tile reduces its items, publishes the aggregate, looks back over predecessors until it finds an inclusive prefix, publishes its own, then writes its outputs. Use device-scope acquire and release, or pack status and value into one atomic word. Bound every spin and on timeout reduce the stalled predecessor's tile yourself. Count spins and fallbacks in a debug buffer.

- **Unity:** HLSL compute with a RWStructuredBuffer marked globallycoherent for the descriptors, InterlockedAdd for partition ids and wave intrinsics where supported (`#pragma require wavemath`). The GPUPrefixSums package has a look-back implementation to compare against.
- **Unreal:** A global compute shader in the render dependency graph; keep the descriptors in a UAV declared globallycoherent and follow with a UAV barrier before readers.
- **Godot:** GLSL through RenderingDevice with a coherent storage buffer and memoryBarrierBuffer or memory-model scopes. Check device support, and keep the reduce-then-scan path.

## Traps

Writing the flag before the value is visible, so a reader takes a stale number. Numbering blocks by dispatch index, so a running block waits for one that has never been started. Spinning with no limit on hardware without a progress guarantee. Packing flag and value into 32 bits and letting the sum overflow the bits left for it. Testing on one vendor only, where the hang never shows.

## In VR

No VR-specific concerns, except that a hang or a long spin in a compute pass costs a dropped frame in a headset. Progress behavior on mobile GPUs, which standalone headsets use, is not guaranteed: test on the device or keep the multi-pass path.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Single-pass Parallel Prefix Scan with Decoupled Look-back](https://research.nvidia.com/sites/default/files/pubs/2016-03_Single-pass-Parallel-Prefix/nvr-2016-002.pdf) (Duane Merrill, Michael Garland (NVIDIA), 2016). The protocol, the latency argument with numbers, and the deadlock fix for virtual processors.
- [Prefix sum on portable compute shaders](https://raphlinus.github.io/gpu/2021/11/17/prefix-sum-portable.html) (Raph Levien, 2021). Where the method failed across Vulkan, DX12, Metal and WebGPU, and why, as of late 2021.
- [GPUPrefixSums](https://github.com/b0nes164/GPUPrefixSums) (Thomas Smith, 2024). Reduce-then-scan, look-back and Decoupled Fallback in D3D12, CUDA, Unity and wgpu.
- [Decoupled Fallback: A Portable Single-Pass GPU Scan](https://doi.org/10.1145/3694906.3743326) (Thomas Smith, Raph Levien, John D. Owens, 2025). The published form of the fallback for GPUs without forward-progress guarantees.
- [Parallel Prefix Sum (Scan) with CUDA, GPU Gems 3 chapter 39](https://developer.nvidia.com/gpugems/gpugems3/part-vi-gpu-computing/chapter-39-parallel-prefix-sum-scan-cuda) (Mark Harris, Shubhabrata Sengupta, John D. Owens, 2007). The multi-pass scan this method replaces.
- [Onesweep: A Faster Least Significant Digit Radix Sort for GPUs](https://research.nvidia.com/publication/2022-06_onesweep-faster-least-significant-digit-radix-sort-gpus) (Andy Adinets, Duane Merrill, 2022). The same single-pass idea applied to sorting.
