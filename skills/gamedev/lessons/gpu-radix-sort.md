# GPU radix sort

Also called: radix sort, LSD radix sort, Onesweep, GPU sort, FidelityFX Parallel Sort, digit histogram, key-value sort, bitonic sort.

Sort millions of keys without comparing any two of them. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/gpu-radix-sort/

## Symptoms

- transparent particles draw in the wrong order
- sorting on the CPU stalls the frame
- GPU sort result is almost sorted but wrong
- negative depths sort in the wrong place
- bitonic sort is too slow for large arrays

## Use it when

Use a GPU radix sort for large arrays that already live on the GPU: sorting particles by depth for blending, sorting draw keys or instances by material, building spatial hashes (sort by cell id), and BVH construction (sort by Morton code). For under a few thousand keys a bitonic sort in one workgroup is simpler.

## Not when

Do not radix sort a few hundred items (a bitonic sort in one workgroup or a CPU sort is simpler), or data that must come back to the CPU anyway. If you only need approximate order, bucket by depth slice instead.

## Targets and checks

Compare GPU output with std::stable_sort for random, pre-sorted, reversed, all-equal and negative-float inputs, including payload order for equal keys. Measure keys per second at 1M and 16M keys; check it scales with memory bandwidth. Count passes against key bits actually used. For particles, put a red one behind a blue one: the blue must cover the red. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Implement an LSD radix sort in compute for 32-bit keys (with an optional 32-bit payload, such as a particle index). Use 8-bit digits for large arrays or 4-bit for small (AMD FidelityFX Parallel Sort uses 4). Per pass: (1) histogram kernel: each workgroup counts digit occurrences in its tile into shared memory with atomics, writes counts to a digit-major global table; (2) exclusive scan of the table (see parallel prefix sum); (3) scatter kernel: each workgroup ranks its keys within the tile stably (local scan of digit flags, or wave match/ballot), adds the global offset and writes keys and payloads to the output buffer; ping-pong buffers between passes. For depth sorting, convert floats to sortable uints (flip all bits if negative, else flip the sign bit) and sort as many bits as needed. The result is ascending: for back-to-front blending, where larger depth means farther, invert the key (~key) or read the list from the end. Validate against std::stable_sort on random, sorted, reversed and all-equal inputs; report keys per second.

- **Unity:** VFX Graph sorts particles on the GPU when Sort is enabled on an output; for custom data, port FidelityFX Parallel Sort to a ComputeShader with GraphicsBuffers. Use Graphics.ExecuteCommandBuffer to keep the passes on the GPU.
- **Unreal:** Niagara GPU emitters sort translucent particles on the GPU (Sort Mode on the renderer); the engine's GPUSort utility implements a radix sort for global shaders.
- **Godot:** GPUParticles3D sorts by view depth, lifetime or reverse lifetime (draw_order); a custom sort needs a RenderingDevice compute implementation.

## Traps

A scatter that is not stable inside each block, which breaks the result of earlier passes. Sorting float bits directly, which puts negative numbers in the wrong order. Laying out the histogram block-major instead of digit-major before the scan. Sorting all 32 bits when the keys only use 16. Sorting the full particle struct instead of (key, index) pairs, which moves far more memory.

## In VR

Sort once for both eyes using the center eye's view depth; per-eye sorting doubles the cost and the difference is rarely visible.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Onesweep: A Faster Least Significant Digit Radix Sort for GPUs](https://arxiv.org/abs/2206.01784) (Andy Adinets, Duane Merrill (NVIDIA), 2022). The current state of the art: single-pass digit binning with decoupled look-back, about 2n instead of 3n memory operations per pass, 29.4 GKey/s on an A100.
- [Parallel Prefix Sum (Scan) with CUDA, GPU Gems 3 chapter 39](https://developer.nvidia.com/gpugems/gpugems3/part-vi-gpu-computing/chapter-39-parallel-prefix-sum-scan-cuda) (Mark Harris, Shubhabrata Sengupta, John D. Owens, 2007). Radix sort built from scan step by step, the classic GPU formulation.
- [AMD FidelityFX Parallel Sort](https://gpuopen.com/fidelityfx-parallel-sort/) (AMD GPUOpen, 2020). A production radix sort in HLSL compute (4 bits per pass, count, scan, scatter) with indirect dispatch for GPU-sized inputs, used for particle sorting.
- [GPUSorting](https://github.com/b0nes164/GPUSorting) (Thomas Smith, 2024). Open-source Onesweep and other sorts in HLSL, CUDA and WGSL, with benchmarks across GPUs.
