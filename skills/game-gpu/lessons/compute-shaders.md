# Compute shaders

Also called: GPGPU, ComputeShader, dispatch, thread groups, workgroups, compute kernel, GraphicsBuffer, ComputeBuffer, RenderingDevice compute, HLSL compute, warp and wavefront, structured buffer.

A compute shader is a function the GPU runs thousands of times at once, with no triangles or pixels involved. You say how many copies to start, and each copy gets an index that picks its slice of the data. The copies are called threads, but they behave like SIMD lanes: 32 or 64 of them run in lockstep as one bundle (a warp or wave). Threads are grouped into workgroups (thread groups in D3D and Unity). A group sits on one core, so its threads can share a small, fast scratchpad (shared memory, 16 to 32 KB) and wait for each other at a barrier. Different groups cannot wait for each other. You dispatch groups, not threads: groups = ceil(n / groupSize), and 64 is a safe group size. Speed comes from two habits. Keep the lanes of a bundle on the same branch, or the bundle runs both sides. Let neighboring threads touch neighboring memory, so one fetch serves many of them (coalescing). Buffers hold any data and allow atomics; textures suit 2D neighborhoods. Games use compute for particles, culling, skinning, terrain, fluid and light lists. The hidden cost is reading results back to the CPU, which stalls the GPU or arrives a few frames late.

**Read first** [A trip through the Graphics Pipeline 2011, part 13: Compute Shaders](https://fgiesen.wordpress.com/2011/10/09/a-trip-through-the-graphics-pipeline-2011-part-13/) by Fabian Giesen. The clearest plain-language account of threads as SIMD lanes, warps, thread groups, shared memory and barriers, and why a barrier is cheap inside one group. Written for D3D11 but still true.

## When to use it

Use it when the same small job runs over thousands of independent items and the result stays on the GPU: particles, instance culling, skinning, fluid grids, terrain and noise generation, light and cluster lists. Do not use it for a few hundred items, for data the CPU needs back this frame, or for long chains of dependent steps. The dispatch, the barrier and the readback can cost more than the CPU loop they replace. A fragment shader is simpler when the output is a texture and every pixel is independent. A job system with SIMD is simpler when the data already lives in CPU memory.

## When not to use it

Do not move a job to compute if the CPU needs the answer this frame. A blocking readback stalls the pipeline, and an async one is 2 or 3 frames old, which is fine for a particle count and wrong for hit detection or AI decisions. Do not dispatch for a few hundred items, for work with a long sequential dependency, or for code that is mostly branches per item. A CPU job loop, SIMD or a plain fragment shader is simpler and just as fast there. If the output is a full-screen texture and each pixel is independent, write a fragment shader first.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Build a compute pass that updates 100,000 particles. Keep position and velocity in storage buffers (structure of arrays). Kernel: workgroup size 64, one thread per particle, an early return when id >= n, fixed dt, no other branches. Dispatch ceil(n / 64) groups. Add a second kernel that counts living particles with a sum in shared memory and one atomic add per group. Draw straight from the same buffer so nothing returns to the CPU. Debug build only: rerun the first 1,000 particles on the CPU each frame and print the largest difference, print the pass time in ms from GPU timestamps, and add a key that cycles group sizes 32, 64, 128 and 256.

- **Unity:** A .compute asset written in HLSL: #pragma kernel, [numthreads(64,1,1)] and SV_DispatchThreadID. Create data with GraphicsBuffer (or ComputeBuffer), bind it with SetBuffer, and run ComputeShader.Dispatch or CommandBuffer.DispatchCompute. In URP's Render Graph add a compute pass. ComputeShader.GetKernelThreadGroupSizes reports the size a kernel was compiled with, so compute the group count from it. Read back with AsyncGPUReadback.Request, never GetData in gameplay. Compute needs D3D11/12 (SM 5.0), Metal, Vulkan, OpenGL 4.3 or OpenGL ES 3.1. On the WebGPU target there is no RWBuffer (use RWStructuredBuffer), no async compute and no synchronous readback.
- **Unreal:** Write a global shader (FGlobalShader, a .usf file, SHADER_USE_PARAMETER_STRUCT) and run it as a Render Dependency Graph pass: FComputeShaderUtils::AddPass with a group count from FComputeShaderUtils::GetGroupCount. RDG tracks barriers and drops passes nobody reads. Add ERDGPassFlags::AsyncCompute to overlap with graphics, and avoid FRHICommandListImmediate inside passes, which blocks parallel execution. For gameplay effects, use Niagara and set the emitter Sim Target to GPUComputeSim; GPU particles are not readable by gameplay code except through an async FRHIGPUBufferReadback.
- **Godot:** Compute runs through RenderingDevice: a .glsl file that starts with #[compute] and #version 450 and declares layout(local_size_x = 64) in. Create a buffer with storage_buffer_create, dispatch with compute_list_dispatch and add compute_list_add_barrier between dependent dispatches. It only works on the Forward+ and Mobile renderers, so not in the Compatibility renderer and not in web exports. Read with buffer_get_data (blocks) or buffer_get_data_async; the docs advise waiting at least 2 or 3 frames before syncing.

## Symptoms

- a cpu loop over tens of thousands of particles, agents or vertices dominates the frame
- data already lives on the gpu but is copied to the cpu and back every frame
- game hitches on the frame a compute result is read back
- compute shader gives right results with some item counts and garbage with others
- compute pass is slower than the cpu loop it replaced

## Mistakes to avoid

Rounding the dispatch down: n / 64 skips the last items, and ceil(n / 64) without an id < n guard writes past the end of the buffer. Putting a barrier inside an if that only some threads reach, which hangs the group or fails shader validation. Letting every thread atomically add to one address, so they queue up; reduce in shared memory first and add once per group. Reading the result on the CPU in the same frame (GetData, buffer_get_data, an awaited mapAsync); use async readback and accept a delay of 2 or 3 frames, or keep the data on the GPU. Assuming groups run in order or that a plain write from many threads to one address has a defined winner; the spec promises neither, and float sums change with order. Picking a group size that is not a multiple of the wave size: a 33-thread group on 32-wide hardware wastes almost half of its second wave.

## Check that it worked

Write the kernel's CPU twin and compare both on a small input. Use sizes 1, 63, 64, 65 and 1,000 to catch tail bugs: integers must match exactly, floats within about 1e-5 relative. Time the pass with GPU timestamps (WebGPU timestamp-query, RenderDoc, PIX, Unity Profiler or ProfileGPU) and compare it with the CPU loop in milliseconds. Count readbacks in the hot path; the number should be 0 per frame. Try group sizes 32, 64, 128 and 256 and log each; if all land within about 5% of each other, the kernel is limited by memory, not thread count.

## In VR

Run compute that serves both eyes (skinning, particles, culling) once per frame, not once per eye. At 90 Hz the whole frame is about 11 ms, so print each pass in milliseconds and consider async compute where the platform has it.

## Sources

- [A trip through the Graphics Pipeline 2011, part 13: Compute Shaders](https://fgiesen.wordpress.com/2011/10/09/a-trip-through-the-graphics-pipeline-2011-part-13/) (Fabian Giesen, 2011). The clearest plain-language account of threads as SIMD lanes, warps, thread groups, shared memory and barriers, and why a barrier is cheap inside one group. Written for D3D11 but still true.
- [Using Shared Memory in CUDA C/C++](https://developer.nvidia.com/blog/using-shared-memory-cuda-cc/) (Mark Harris (NVIDIA), 2013). What shared memory is, how banks work and why two threads hitting the same bank take turns, and why a barrier inside divergent code is a bug. CUDA words, same ideas as every API.
- [GPU Gems 3](https://developer.nvidia.com/gpugems/gpugems3/contributors) (Hubert Nguyen (ed.), 2007, Ch. 39 Parallel Prefix Sum (Scan) with CUDA). The scan (running sum) is the tool behind stream compaction, sorting and building lists on the GPU. Shows the naive O(n log n) version, the work-efficient one with 2(n-1) adds, and bank conflicts. Hardware numbers are from 2007.
- [Compute Shader Overview](https://learn.microsoft.com/en-us/windows/win32/direct3d11/direct3d-11-advanced-stages-compute-shader) (Microsoft, 2025). Official D3D11 limits: up to 1,024 threads per group, Z at most 64, at most 65,535 groups per dispatch dimension, and atomics. Unity compute shaders follow this model.
- [WebGPU Shading Language (WGSL)](https://www.w3.org/TR/WGSL/) (W3C GPU for the Web Working Group, 2026). The compute rules in a web shader language: the workgroup_size attribute, var<workgroup> memory, workgroupBarrier and the atomic built-ins. Short enough to read in an afternoon.
- [WebGPU Compute Shader Basics](https://webgpufundamentals.org/webgpu/lessons/webgpu-compute-shaders.html) (Gregg Tavares and contributors (WebGPU Fundamentals), 2022). A hands-on first kernel. Explains workgroup size (the general advice is 64), why plain writes from many threads race, and the copy-to-a-mappable-buffer dance needed to read a result.
- [RDNA Performance Guide](https://gpuopen.com/learn/rdna-performance-guide/) (AMD GPUOpen, 2023). Vendor advice for compute: waves are 32 or 64 lanes wide, use a workgroup size that is a multiple of 64, shared memory has 32 banks, and shape thread groups so a wave reads a contiguous block of memory.
- [Optimizing GPU occupancy and resource usage with large thread groups](https://gpuopen.com/learn/optimizing-gpu-occupancy-resource-usage-large-thread-groups/) (Sebastian Aaltonen, 2017). Why a bigger group is not always faster: registers and shared memory are shared by all resident groups, so a hungry 1,024-thread kernel can limit a core to a single resident group. Numbers are from GCN hardware.
- [AsyncGPUReadback](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/Rendering.AsyncGPUReadback.html) (Unity, 2025). The engine-side answer to the readback stall: copy GPU data back without stopping either side, at the price of a few frames of latency. Same trade in every API.
- [Using compute shaders (Godot 4)](https://docs.godotengine.org/en/stable/tutorials/shaders/compute_shaders.html) (Godot Engine, 2026). A complete small example with GLSL, local_size, a storage buffer, a dispatch and a readback. Also warns about mobile driver bugs and long dispatches that trigger a Windows driver reset.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/compute-shaders

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
