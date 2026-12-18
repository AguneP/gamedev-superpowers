# The visibility buffer

Also called: primitive ID, deferred texturing, visibility pass, material resolve.

Store the winning triangle and fetch its material later. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/visibility-buffer/

## Symptoms

- G-buffer bandwidth dominates
- material resolve shows blurry seams

## Do not use it when

Prefer a conventional forward pass for blended layers and a simple material set.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Reserve an empty ID. Pack stable draw and primitive identifiers with overflow checks. After depth testing, fetch the matching deformed vertices and reconstruct perspective-correct UVs and analytic gradients for explicit texture LOD.

- **Unity:** Prototype a uint render target in a custom SRP pass.
- **Unreal:** Inspect Nanite visibility output separately from the material resolve.
- **Godot:** Use RenderingDevice storage buffers and an integer attachment for a prototype.

## Traps

Two adjacent pixels can belong to unrelated triangles. Differencing their reconstructed UVs creates huge gradients and blurry seams. Alpha cutouts also need coverage information before an ID can win.

## Check that it worked

Compare a reference G-buffer at silhouettes, alpha cutouts and skinned poses. Time visibility and resolve together.

## In VR

Budget ID storage per eye and per covered MSAA sample.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [The Visibility Buffer: A Cache-Friendly Approach to Deferred Shading](https://jcgt.org/published/0002/02/04/) (Christopher A. Burns and Warren A. Hunt, 2013). Compare attribute bandwidth with reconstructing the visible surface from IDs.
- [Barycentrics DirectX® Shader Extension Samples](https://gpuopen.com/learn/barycentrics12-dx12-gcnshader-ext-sample/) (AMD GPUOpen). See how a shader can access triangle weights.
- [Rasterization Rules](https://learn.microsoft.com/en-us/windows/win32/direct3d11/d3d10-graphics-programming-guide-rasterizer-stage-rules) (Microsoft). Check sample coverage and the top-left tie rule.
- [Pixel Shader Stage](https://learn.microsoft.com/en-us/windows/win32/direct3d11/pixel-shader-stage) (Microsoft). Check interpolated inputs and the outputs of one pixel shader invocation.
