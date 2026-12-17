---
name: game-performance
description: "Use when a game drops frames, stutters or hitches, or when reducing draw calls, overdraw, triangles, garbage collection or shader compilation stalls."
---

# Performance

Profile a frame, cut unnecessary rendering work and diagnose stalls.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Profiling and instrumentation](lessons/profiling-instrumentation.md) (profiler, Unreal Insights, Tracy, Unity Profiler, ProfilerMarker, performance profiling) | frame drops but nobody can say which system causes them; the profiler shows one large Tick or Update block with nothing named inside; an optimization 'helped' in the editor but changed nothing on device |
| [Draw calls](lessons/draw-calls.md) (batching, instancing, GPU instancing, SRP Batcher, static batching, dynamic batching) | render thread / CPU-bound with a cheap GPU frame; thousands of draw calls for repeated props; SetPass calls high in Unity stats |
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
