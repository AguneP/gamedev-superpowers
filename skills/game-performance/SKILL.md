---
name: game-performance
description: "Performance: profiling, frame budgets, draw calls and instancing, overdraw, culling, level of detail, render scale and upscaling, shader compilation and garbage collection hitches, GPU captures and moving work to threads, workers or jobs. Use when optimizing, for low FPS, lag, stutter, hitches or large object counts, or before adopting a pool, cache, worker, thread or ECS as the fix. Use it for small changes too: the lessons say what to measure first."
---

# Performance

Profile a frame, cut unnecessary rendering work and diagnose stalls.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". Runnable recipes: [performance](../game-verify/performance.md); per engine: [godot](../game-verify/godot.md), [unity](../game-verify/unity.md), [unreal](../game-verify/unreal.md), [web](../game-verify/web.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Profiling and instrumentation](lessons/profiling-instrumentation.md) (profiler, Unreal Insights, Tracy, Unity Profiler, ProfilerMarker, performance profiling) | frame drops but nobody can say which system causes them; the profiler shows one large Tick or Update block with nothing named inside; an optimization 'helped' in the editor but changed nothing on device |
| [Draw calls](lessons/draw-calls.md) (batching, instancing, GPU instancing, SRP Batcher, static batching, dynamic batching) | too many animated characters, enemies or units to draw at the target frame rate; render thread / CPU-bound with a cheap GPU frame; thousands of draw calls for repeated props |
| [Overdraw](lessons/overdraw.md) (transparency cost, alpha blending cost, fill rate, fillrate, quad overdraw, Shader Complexity) | GPU-bound when smoke or particles fill the screen; frame drops when close to transparent effects; fill rate bound on high resolutions |
| [Frustum culling](lessons/frustum-culling.md) (view frustum culling, camera frustum, culling, bounding box test, bounding sphere, AABB) | skinned or procedural objects pop out at screen edges; lots of off-screen objects still rendered; culling cost itself is high |
| [Level of detail](lessons/level-of-detail.md) (LOD, HLOD, LODGroup, Mesh LOD, LOD crossfade, discrete LOD) | too many triangles in the distance; visible popping between LODs; LODs flicker at a threshold distance |
| [Occlusion culling](lessons/occlusion-culling.md) (Umbra, HZB, Hi-Z, hierarchical Z buffer, occlusion queries, hardware occlusion queries) | draw calls stay high in interiors and cities even though little is visible; frame time does not drop when looking at a wall; objects pop in when a door opens |
| [Potentially visible sets (PVS)](lessons/potentially-visible-sets.md) (PVS, precomputed visibility, Precomputed Visibility Volumes, visibility cells, Quake vis, portal flooding) | the frame cost barely drops when walking into a small closed room; objects pop in at doorways or around corners; everything vanishes when the camera leaves the playable area |
| [Portal rendering](lessons/portal-rendering.md) (portals, portal culling, cell and portal, see-through portals, Portal game, Rooms and Portals) | objects behind a mirror or portal show up inside it; frame time doubles whenever a portal is on screen; a flash or black frame when walking through a portal |
| [Render scale and dynamic resolution](lessons/render-scale.md) (dynamic resolution, DRS, resolution scale, screen percentage, r.ScreenPercentage, resolution scaling) | GPU-bound at native resolution; frame rate drops in heavy scenes only; image sharpness pumps up and down |
| [Upscaling: spatial and temporal](lessons/upscaling.md) (DLSS, FSR, XeSS, TSR, TAAU, FSR 2) | image blurry after lowering resolution; ghosting or smearing behind moving objects or particles; thin lines and fences break up when upscaled |
| [Shader compilation hitches](lessons/shader-compilation-hitches.md) (PSO, pipeline state object, PSO precaching, PSO cache, shader stutter, shader compilation stutter) | a hitch the first time an explosion, spell or new material appears, then smooth afterwards; first run after install or driver update stutters much more than later runs; hitches line up with new enemy types or areas, not with load on the CPU or GPU |
| [Garbage collection hitches](lessons/garbage-collection-hitches.md) (GC spikes, GC stutter, GC alloc, allocations per frame, incremental GC, memory churn) | a regular hitch every 30-60 seconds with no visible cause; hitches get worse the longer a session lasts or the more enemies die; the profiler shows GC or CollectGarbage spikes |
| [Temporal reprojection and motion vectors](lessons/temporal-reprojection.md) (TAA, temporal anti-aliasing, TSR, temporal super resolution, FSR 2, DLSS) | ghost trails behind moving characters, particles or foliage; the whole image smears when i turn the camera; thin lines and wires flicker or crawl with temporal AA on |
| [GPU frame captures](lessons/gpu-frame-captures.md) (RenderDoc, PIX, PIX on Windows, Nsight Graphics, GPU Trace, Radeon GPU Profiler) | the frame is slow but i do not know which pass costs the most; gpu bound at native resolution but the cpu profiler shows nothing; i optimized a shader and the frame time did not change |
| [Multithreading and job systems](lessons/multithreading.md) (Web Workers, worker threads, job system, Unity Jobs, Burst, WorkerThreadPool) | moving a game update to a web worker or background thread; one CPU core is busy while the rest are idle; waiting for jobs takes most of the frame |
