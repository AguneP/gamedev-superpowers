# Parallel prefix sum (scan)

Also called: prefix sum, scan, exclusive scan, inclusive scan, stream compaction, Blelloch scan, decoupled look-back, WavePrefixSum.

Turn counts into starting positions, for a million items at once. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/parallel-prefix-sum/

## Symptoms

- need to pack live items without a CPU round trip
- atomic counter compaction produces random order
- GPU scan gives wrong results at tile boundaries
- compaction is the slowest pass in a GPU pipeline
- need per-item output offsets on the GPU

## Use it when

Use scan whenever many GPU threads must each find their place in an output: compacting live particles or visible instances, radix sort, building per-tile light lists, histogram offsets, and allocating variable-size outputs. If only a total is needed, a reduction is enough; if order does not matter, an atomic counter is simpler.

## Not when

Do not write a scan when an atomic counter is enough (order does not matter, low contention) or when a reduction (just the total) is all you need. For tiny arrays, a single workgroup or even the CPU is simpler.

## Targets and checks

Compare against a CPU scan for sizes 1, 255, 256, 257, 65,537 and 16,777,216 with random values, plus all zeros and all ones. Check exclusive output starts at 0 and that the last value plus the last input equals the total. Time it against a plain buffer copy of the same size; a good scan reaches a large fraction of copy bandwidth. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Implement an exclusive scan in compute for arrays of up to 2^24 uint32. Level 1: each workgroup of 256-1024 threads loads a tile into shared memory (or uses subgroup/wave prefix ops: subgroupExclusiveAdd / WavePrefixSum), scans it, and writes the tile total to a partials buffer. Level 2: scan the partials (recursively or with one workgroup). Level 3: add each tile's scanned partial to its elements. Avoid shared-memory bank conflicts with padding if using the Blelloch tree. Mind the limit of 65,535 groups per dispatch dimension: 2^24 elements in tiles of 256 need 65,536, so use tiles of 512 or a 2D dispatch. For large arrays on hardware with forward-progress guarantees, use single-pass decoupled look-back instead. Validate against a CPU scan on random input of sizes 1, 255, 256, 257, 65,537 and 2^24. Build stream compaction on it: flags -> exclusive scan -> scatter live items to scan[i], and the last scan value plus last flag is the live count written for an indirect dispatch.

- **Unity:** Write it in a compute shader with groupshared memory; HLSL wave intrinsics (WavePrefixSum) are available on supported platforms (`#pragma require wavemath`). Unity's Graphics.RenderMeshIndirect consumes the compacted count from a GraphicsBuffer args buffer.
- **Unreal:** In custom global shaders use FRDGBuilder passes and wave intrinsics on SM6 (WavePrefixSum, WaveActiveCountBits).
- **Godot:** Write it as a GLSL compute shader through RenderingDevice with shared memory and barrier(); subgroup operations need the GL_KHR_shader_subgroup_arithmetic extension where supported.

## Traps

Missing barriers between steps, so threads read sums that are half written. Confusing inclusive and exclusive scans, which shifts every output by one. Using one global atomic counter for compaction and expecting stable order. Shared-memory bank conflicts in the tree version that make it several times slower. Reading the total back to the CPU to size the next dispatch instead of writing it into an indirect argument buffer.

## In VR

No VR-specific concerns; scan is a compute building block. Keep it off the critical path of the frame on standalone headsets with weak compute.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Parallel Prefix Sum (Scan) with CUDA, GPU Gems 3 chapter 39](https://developer.nvidia.com/gpugems/gpugems3/part-vi-gpu-computing/chapter-39-parallel-prefix-sum-scan-cuda) (Mark Harris, Shubhabrata Sengupta, John D. Owens, 2007). Naive and work-efficient scan in shared memory with code, bank-conflict avoidance, arrays of arbitrary size, and stream compaction and radix sort built on it.
- [Prefix Sums and Their Applications](https://www.cs.cmu.edu/~guyb/papers/Ble93.pdf) (Guy E. Blelloch, 1990). The work-efficient up-sweep and down-sweep scan and a catalogue of algorithms built from it.
- [Single-pass Parallel Prefix Scan with Decoupled Look-back](https://research.nvidia.com/publication/2016-03_single-pass-parallel-prefix-scan-decoupled-look-back) (Duane Merrill, Michael Garland (NVIDIA), 2016). Scan in one pass over memory: each tile looks back at its predecessors' published sums, reaching nearly memcpy speed.
- [Prefix sum on portable compute shaders](https://raphlinus.github.io/gpu/2021/11/17/prefix-sum-portable.html) (Raph Levien, 2021). What it takes to run decoupled look-back on Vulkan, Metal and WebGPU, and where forward-progress guarantees break it.
