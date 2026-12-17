---
name: game-gpu
description: "MUST read before writing compute shaders, moving simulation or culling to the GPU, rendering thousands of game objects, or targeting WebGPU. Also when CPU draw submission or per-object work is the bottleneck. Use even for simple requests."
---

# GPU programming

Compute shaders, GPU-driven rendering and WebGPU: moving work from the CPU to the GPU, and when it pays off.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Compute shaders](lessons/compute-shaders.md) (GPGPU, ComputeShader, dispatch, thread groups, workgroups, compute kernel) | a cpu loop over tens of thousands of particles, agents or vertices dominates the frame; data already lives on the gpu but is copied to the cpu and back every frame; game hitches on the frame a compute result is read back |
| [GPU-driven rendering](lessons/gpu-driven-rendering.md) (Nanite, indirect draw, multi-draw indirect, ExecuteIndirect, GPU Resident Drawer, BatchRendererGroup) | render thread is saturated by draw calls and culling while the gpu is not busy; culling tens of thousands of instances takes milliseconds on the cpu; draw calls grow with the number of objects even after instancing |
| [WebGPU for games](lessons/webgpu.md) (WebGL, WebGL2, browser games, WGSL, web export, WebAssembly) | webgl2 build is cpu-bound by draw calls and state changes; a web game needs compute shaders for particles, culling or simulation; navigator.gpu is undefined on some players' devices |
