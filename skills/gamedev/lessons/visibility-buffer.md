# The visibility buffer

Also called: primitive ID, deferred texturing, visibility pass, material resolve.

Store the winning triangle and fetch its material later. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/visibility-buffer/

## Symptoms

- G-buffer bandwidth dominates the frame
- many tiny triangles make material shading expensive
- blurry or noisy seams at triangle borders after moving shading to a compute pass

## Not when

Do not build one for a scene with few, large triangles and cheap materials: a depth pre-pass with forward or deferred shading costs less there. Blended layers need a forward pass in any case. In Unreal, use Nanite.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- G-buffer size: fewer or smaller targets cut the same bandwidth with less work.
- Depth pre-pass: removes hidden material writes in an ordinary renderer.
- Triangle size: triangles near one pixel waste most of the shading on ordinary hardware quads.
- Material grouping: unsorted pixels run many shaders per tile.
- Vertex fetch: scattered reads in the resolve can cost more than the G-buffer saved.
- Gradients: a wrong derivative shows up as blur or noise at triangle borders.

## Shipping bar

What a shipped version does that a first working version leaves out: The first pass writes only depth, cluster and triangle IDs; each material then runs once over the screen, limited to its own pixels by a material depth buffer and culled in coarse tiles so absent materials cost little, and texture derivatives are computed analytically from the triangle so mips do not break at triangle, seam and object edges.

Signs of the first-try version, to look for in a render or a run:
- Sparkling or blurry lines along silhouettes and UV seams
- Material cost grows with the number of materials even when they are off screen
- Blended or displaced surfaces are missing

From [A Deep Dive into Nanite Virtualized Geometry](https://advances.realtimerendering.com/s2021/Karis_Nanite_SIGGRAPH_Advances_2021_final.pdf).

## Targets and checks

Compare a reference G-buffer at silhouettes, alpha cutouts and skinned poses. Time visibility and resolve together. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Write one ID per sample in an opaque pass with a depth test: a 32-bit target for a small scene (for example 12 bits of draw and 20 of triangle), 64 bits when either count can overflow. Reserve one value for empty and assert on overflow. In the second pass, group pixels by material, fetch the three vertices after skinning, compute perspective-correct weights and their screen derivatives, and sample textures with explicit gradients. Keep blended layers in a forward pass.

- **Unity:** No built-in one. Prototype a uint render target in a ScriptableRenderPass with SV_PrimitiveID, then resolve in a compute shader.
- **Unreal:** Nanite already uses one. Inspect it with the Nanite Visualization view modes (Triangles, Overdraw, Raster Bins, Shading Bins) and enable Nanite on a mesh before writing your own.
- **Godot:** Use RenderingDevice storage buffers and an integer attachment for a prototype.

## Traps

Two adjacent pixels can belong to unrelated triangles. Differencing their reconstructed UVs creates huge gradients and blurry seams. Alpha cutouts also need coverage information before an ID can win.

## In VR

Budget ID storage per eye and per covered MSAA sample.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [The Visibility Buffer: A Cache-Friendly Approach to Deferred Shading](https://jcgt.org/published/0002/02/04/) (Christopher A. Burns and Warren A. Hunt, 2013). Compare attribute bandwidth with reconstructing the visible surface from IDs.
- [Barycentrics DirectX® Shader Extension Samples](https://gpuopen.com/learn/barycentrics12-dx12-gcnshader-ext-sample/) (AMD GPUOpen). See how a shader can access triangle weights.
- [Rasterization Rules](https://learn.microsoft.com/en-us/windows/win32/direct3d11/d3d10-graphics-programming-guide-rasterizer-stage-rules) (Microsoft). Check sample coverage and the top-left tie rule.
- [Pixel Shader Stage](https://learn.microsoft.com/en-us/windows/win32/direct3d11/pixel-shader-stage) (Microsoft). Check interpolated inputs and the outputs of one pixel shader invocation.
- [A Deep Dive into Nanite Virtualized Geometry](https://advances.realtimerendering.com/s2021/Karis_Nanite_SIGGRAPH_Advances_2021_final.pdf) (Brian Karis, Rune Stubbe, Graham Wihlidal (Epic Games), 2021). The 64-bit buffer, the atomic write and the material pass of a shipped engine.
