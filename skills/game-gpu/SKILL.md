---
name: game-gpu
description: "Read before writing compute shaders, moving simulation or culling to the GPU, rendering thousands of objects, or targeting WebGPU, in any engine (Godot, Unity, Unreal, three.js, custom), even when the request looks simple. Also when the CPU is the bottleneck because of draw submission or per-object work."
---

# GPU programming

Compute shaders, GPU-driven rendering and WebGPU: moving work from the CPU to the GPU, and when it pays off.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user names a fix ("add pooling", "bump the iterations"), compare it with the lesson's "When not to use it" section first. When it fits, build it. When a smaller change fixes the real cause, say so, make that change and offer their fix as a next step. If the user states a goal or a target instead ("5000 units on screen", "make the water look real"), build what that target needs now. Don't stop at the first step to ask for numbers you can work out from the code.

When you reply, pass on what the lesson gave you:
- the technique you used and where it comes from: a shipped game, talk or paper from its "Shipped games" or "Sources" sections, named correctly;
- what it costs in this project: draw calls, milliseconds, memory or extra passes;
- how to check it: the specific measurement or debug view from "Check that it worked", not only "run it and see".

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Compute shaders](lessons/compute-shaders.md) (GPGPU, ComputeShader, dispatch, thread groups, workgroups, compute kernel) | a cpu loop over tens of thousands of particles, agents or vertices dominates the frame; data already lives on the gpu but is copied to the cpu and back every frame; game hitches on the frame a compute result is read back |
| [GPU-driven rendering](lessons/gpu-driven-rendering.md) (Nanite, indirect draw, multi-draw indirect, ExecuteIndirect, GPU Resident Drawer, BatchRendererGroup) | render thread is saturated by draw calls and culling while the gpu is not busy; culling tens of thousands of instances takes milliseconds on the cpu; draw calls grow with the number of objects even after instancing |
| [WebGPU for games](lessons/webgpu.md) (WebGL, WebGL2, browser games, WGSL, web export, WebAssembly) | webgl2 build is cpu-bound by draw calls and state changes; a web game needs compute shaders for particles, culling or simulation; navigator.gpu is undefined on some players' devices |
