# Draw calls

Also called: batching, instancing, GPU instancing, SRP Batcher, static batching, dynamic batching, MultiMeshInstance3D, HISM, Instanced Static Mesh, Frame Debugger, RenderMeshInstanced, draw call count.

Before the GPU draws anything, the CPU has to say what: this mesh, this material, at this place. Each order has a cost, and 400 crates mean 400 orders. Instancing sends one: this crate, at these 400 places. The GPU draws the same triangles, and the CPU is free to do something else. Both villages in the demo are identical, and the counter shows the difference.

**Read first** [Batch, Batch, Batch: What Does It Really Mean?](https://www.nvidia.com/docs/IO/8228/BatchBatchBatch.pdf) by Matthias Wloka (NVIDIA). The classic measurement of per-draw-call CPU cost and why batching, instancing and atlasing matter. Numbers are dated, the reasoning still holds.

## When to use it

Use it when the CPU side of rendering is slow: forests, crowds, bullets, modular buildings. Look at a frame capture before starting. If the GPU is the slow side because of pixels or triangles, fewer calls will change nothing.

## When not to use it

For an unexplained slowdown, look for CPU submission cost in a capture. For a scale target, first count how many draws each object adds across all passes and project that cost to the target. Quick test: lower the resolution. If frame time drops a lot you are pixel-bound (see overdraw and render scale), and if the GPU bar is the long one, fewer calls alone may not help. Check which draws the engine actually combines. The Unity SRP Batcher reduces setup work and can still issue a draw for each mesh. Inspect the Frame Debugger or use `stat scenerendering` in Unreal. Do not merge a whole level into one mesh to cut calls, because that defeats culling.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Group objects by mesh and material and draw each group with one instanced call, with a buffer of transforms and any per-object values such as tint. Merge small static props when they use the same material and stand close together. Cut down the number of unique materials first, because each one starts a new group.

- **Unity:** SRP Batcher (same shader variant), GPU Resident Drawer (Unity 6, BatchRendererGroup), Graphics.RenderMeshInstanced, Static Batching. Check Frame Debugger for why batches break.
- **Unreal:** Instanced Static Mesh / HISM components; auto-instancing of identical static meshes; Nanite for high-poly geometry. `stat scenerendering` for draw counts.
- **Godot:** MultiMeshInstance3D for repeated meshes; the renderer batches 2D automatically.

## Symptoms

- too many animated characters, enemies or units to draw at the target frame rate
- render thread / CPU-bound with a cheap GPU frame
- thousands of draw calls for repeated props
- SetPass calls high in Unity stats

## Animated crowds

Bryan Dudash's Animated Crowd Rendering stores animation matrices in a texture. Instances share the mesh and material but select their own clip and time. Keep the original actions, transitions, per-instance tint and matching poses in the shadow pass. Budget texture bytes, instance uploads and draws per pass separately. If the update is still slow, count nearby pair checks before changing renderers.

## Mistakes to avoid

Merging a whole city into one mesh, so it is all drawn even when you see one door. Changing a color through the material, which creates a copy and breaks the group. Uploading transforms for thousands of static objects every frame. Reading advice about a fixed safe number of calls; it depends on the platform, the API and what changes between calls.

## Check that it worked

Read the call count at one fixed camera spot before and after: Unity Frame Debugger event count or the Stats window Batches, Unreal `stat scenerendering` (mesh draw calls), Godot Debugger > Monitors > Draw Calls. Assert it fell by the expected factor (for 400 identical crates, from about 400 to a handful). Then check the render-thread or CPU frame time on the same camera path improved; if the count fell but ms did not, calls were not the bottleneck. Compare a screenshot to confirm per-object tint, scale and rotation survived instancing.

## In VR

Use single-pass stereo (Multiview on Quest and other Android headsets, single-pass instanced on PC VR and consoles) so each draw renders both eyes; otherwise draw calls double. Check the stereo rendering mode in each platform's XR plug-in settings, because it is set per provider.

## Shipped games

- **V Rising**: Adopting ECS early let a small team ship a persistent open world with thousands of interactive objects on PC and PS5. [V Rising: Behind the vampire realm built on 1,600 ECS systems](https://unity.com/resources/stunlock-studios-v-rising)
- **DOOM (2016)**: A frame-by-frame breakdown of a 60 fps renderer: clustered forward lighting, shadow atlas, megatexture, TAA and post-processing. [DOOM (2016) - Graphics Study](https://www.adriancourreges.com/blog/2016/09/09/doom-2016-graphics-study/)
- **DOOM Eternal**: GPU triangle culling plus merging survivors into one indirect draw per pipeline state saved up to 5 ms, and only works because the engine keeps very few uber shader variants. [Rendering the Hellscape of Doom Eternal](https://advances.realtimerendering.com/s2020/RenderingDoomEternal.pdf)

## Sources

- [Batch, Batch, Batch: What Does It Really Mean?](https://www.nvidia.com/docs/IO/8228/BatchBatchBatch.pdf) (Matthias Wloka (NVIDIA), 2003). The classic measurement of per-draw-call CPU cost and why batching, instancing and atlasing matter. Numbers are dated, the reasoning still holds.
- [Animated Crowd Rendering](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-2-animated-crowd-rendering) (Bryan Dudash, 2007, GPU Gems 3, chapter 2). Instanced skinned meshes sample a texture of bone matrices with a different animation and time for each character.
- [Approaching Zero Driver Overhead in OpenGL](https://gdcvault.com/play/1020791/Approaching-Zero-Driver-Overhead-in) (Cass Everitt, Tim Foley, John McDonald, Graham Sellers, 2014). Multi-draw indirect, persistent buffers and bindless: how modern APIs remove per-draw overhead.
- [GPU-Driven Rendering Pipelines](https://advances.realtimerendering.com/s2015/aaltonenhaar_siggraph2015_combined_final_footer_220dpi.pdf) (Ulrich Haar, Sebastian Aaltonen (Ubisoft), 2015). Moving culling and draw submission to the GPU, the approach behind Unity's GPU Resident Drawer and Nanite.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, §18.4 Optimization (API calls, batching, instancing)). Where draw-call cost comes from and the ordering of fixes.
- [GPU Gems 2: Programming Techniques for High-Performance Graphics and General-Purpose Computation](https://developer.nvidia.com/gpugems/gpugems2/copyright) (Matt Pharr (ed.), 2005, Ch. 3 Inside Geometry Instancing). The instancing methods (and their trade-offs) that cut per-object draw cost for repeated meshes.
- [Optimizing the Graphics Pipeline With Compute](https://gdcvault.com/play/1023109/Optimizing-the-Graphics-Pipeline-With) (Graham Wihlidal (Frostbite / EA), 2016). Culling and compacting triangles in compute before they reach the fixed-function pipeline, the GPU-side half of cutting draw and geometry cost.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/draw-calls

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
