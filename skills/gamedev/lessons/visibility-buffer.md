# The visibility buffer

Also called: primitive ID, deferred texturing, visibility pass, material resolve.

Store the winning triangle and fetch its material later. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/visibility-buffer/

## Symptoms

- G-buffer bandwidth dominates
- material resolve shows blurry seams

## Not when

Prefer a conventional forward pass for blended layers and a simple material set.

## Targets and checks

Compare a reference G-buffer at silhouettes, alpha cutouts and skinned poses. Time visibility and resolve together. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Reserve an empty ID. Pack stable draw and primitive identifiers with overflow checks. After depth testing, fetch the matching deformed vertices and reconstruct perspective-correct UVs and analytic gradients for explicit texture LOD.

- **Unity:** Prototype a uint render target in a custom SRP pass.
- **Unreal:** Inspect Nanite visibility output separately from the material resolve.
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
