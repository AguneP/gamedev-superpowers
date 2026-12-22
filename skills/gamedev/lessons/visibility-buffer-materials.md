# Visibility buffer material resolve

Also called: visibility buffer, material classification, indirect dispatch, prefix sum, analytic derivatives, barycentric coordinates, quad utilization, material depth.

Run artists' material graphs from triangle IDs, one material at a time. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/visibility-buffer-materials/

## Symptoms

- material pass cost rises steeply as meshes get denser at the same resolution
- textures are blurry or sparkle along triangle edges after moving shading to compute
- one material with a UV distortion samples the wrong mip
- visibility path is slower than deferred on simple scenes
- deformed or skinned meshes shade with wrong attributes

## Use it when

Use it when dense geometry makes the material pass run on many helper pixels, and materials are expensive enough to matter. Measure quad overdraw first: with triangles of many pixels and simple materials, the classification passes and vertex fetches are pure cost. Every vertex that reaches the screen, deformed ones included, must sit in buffers a compute shader can read, and the engine needs to generate derivative code for material graphs. The fixed cost weighs most on weak GPUs. Hardware MSAA users and tile-based mobile GPUs have other options that may serve them better.

## Not when

Don't build it for scenes with large triangles and cheap materials. Don't replace derivatives with a fixed or distance-based mip. Don't write a custom resolve inside Unreal for Nanite meshes. Don't dispatch over the full screen once per material.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Triangle size in pixels, set by LOD and resolution: the main source of the gain or loss.
- Material cost: long graphs hide the fetch and interpolation overhead and short ones expose it.
- Classification method: per-pixel lists, tiles or a material depth test.
- Vertex data packing and coherence: small triangles make each pixel fetch different vertices.
- The cheaper alternative: better LODs that remove small triangles from a deferred or forward renderer.

## Shipping bar

What a shipped version does that a first working version leaves out: Nanite of 2021 rasterized visibility once, built a material depth buffer in compute, and culled per-material screen tiles from a 32-bit mask before shading, so that a material covering little of the screen cost little.

Signs of the first-try version, to look for in a render or a run:
- A full-screen pass for every material
- Mip selection that differs from the rasterized path at triangle edges

From [A Deep Dive into Nanite Virtualized Geometry](https://advances.realtimerendering.com/s2021/Karis_Nanite_SIGGRAPH_Advances_2021_final.pdf).

## Targets and checks

Compare mip level and final color against the rasterized G-buffer on the same camera, including grazing angles, tiled UVs, UV distortion and triangle edges. Time each pass (visibility, classification, material, lighting) on big-triangle, ten-pixel and one-pixel scenes, and compare with the old path on the minimum GPU. Assert that the per-material counts sum to the number of covered pixels. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

First measure: capture the GPU frame on the target hardware and record the material or base pass time and quad overdraw. Only if small triangles dominate, build the resolve: a 32-bit visibility target holding instance and triangle IDs; a compute pass that counts pixels per material, prefix sums, and writes a pixel list; one indirect compute dispatch per material shader that fetches indices and vertices from buffers, computes perspective-correct barycentrics with screen derivatives, interpolates attributes, and writes the existing G-buffer so lighting is unchanged. In the material graph compiler, emit derivatives for each node on a path to a texture coordinate and sample with explicit gradients. Keep alpha-tested and vertex-animated geometry correct in the visibility pass, or leave them on the old path.

- **Unity:** No built-in path is assumed. Plan it as custom Scriptable Render Pipeline work with its own shader compilation.
- **Unreal:** Nanite already resolves materials from a visibility buffer, with GPU-driven material passes. Tune material count and complexity there instead of writing a resolve.
- **Godot:** No built-in path is assumed. Plan it as engine rendering code and a material compiler change.

## Traps

Differencing neighboring pixels to find the mip, which blurs or sparkles along every triangle edge. Tiling or offsetting a texture coordinate in the graph without applying the same operation to its derivatives. A texture that supplies the coordinate of another texture: it needs derivatives too, and costs extra samples. Wrong barycentric gradients, which look almost right: Hable's first published function had them and was corrected by others. Judging the technique on a scene of big quads, or on a fast GPU only.

## In VR

The fixed classification cost and vertex fetches are paid at high resolution and frame rate, and standalone headsets use tile-based GPUs where forward with MSAA is the usual path. Do not adopt it for VR without a measured win on the headset.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Visibility Buffer Rendering with Material Graphs](http://filmicworlds.com/blog/visibility-buffer-rendering-with-material-graphs/) (John Hable). Classification, analytic derivatives through material graphs, quad utilization and timings at three triangle densities.
- [The Visibility Buffer: A Cache-Friendly Approach to Deferred Shading](https://jcgt.org/published/0002/02/04/) (Christopher Burns, Warren Hunt, 2013). The original: triangle IDs instead of a G-buffer, with a worklist of screen tiles for each material.
- [A Deep Dive into Nanite Virtualized Geometry](https://advances.realtimerendering.com/s2021/Karis_Nanite_SIGGRAPH_Advances_2021_final.pdf) (Brian Karis, Rune Stubbe, Graham Wihlidal, 2021). Material depth and tile culling in a shipping engine.
- [Take a deep dive into Nanite GPU-driven materials](https://www.unrealengine.com/en-US/blog/take-a-deep-dive-into-nanite-gpu-driven-materials) (Epic Games, 2024). Points to the GDC 2024 slides on how the material pipeline changed.
- [Triangle Visibility Buffer](http://diaryofagraphicsprogrammer.blogspot.com/2018/03/triangle-visibility-buffer.html) (Wolfgang Engel, 2018). A second design, with bindless textures and indirect draws, compared with a G-buffer.
- [SampleGrad (DirectX HLSL Texture Object)](https://learn.microsoft.com/en-us/windows/win32/direct3dhlsl/dx-graphics-hlsl-to-samplegrad) (Microsoft). The sampling call that takes the derivatives you computed.
