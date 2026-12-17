---
name: game-performance
description: "MUST read before optimizing a game or moving work to a web worker, thread, job system, ECS, pool or cache. Also for low FPS, lag, stutter, hitches and large object counts. Measure the costly loop, draw calls, instancing, overdraw, LOD, garbage collection and shader compilation with profiling and GPU captures. Use even for simple requests."
---

# Performance

Profile a frame, cut unnecessary rendering work and diagnose stalls.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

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
