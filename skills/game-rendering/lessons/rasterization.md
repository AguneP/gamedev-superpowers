# Rasterization and barycentric coordinates

Also called: barycentrics, edge functions, top-left rule, perspective-correct interpolation.

Give a shared edge one owner and interpolate through perspective. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/rasterization/

## Symptoms

- double coverage on shared edges
- textures warp across a slanted triangle

## Do not use it when

Keep fixed-function coverage for ordinary meshes.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Normalize winding. Evaluate oriented edges at pixel centers with a consistent half-open rule. Compute attribute weights as (lambda_i / w_i) / sum(lambda_j / w_j). Keep coverage biases out of interpolation.

- **Unity:** Compare hardware coverage against a small CPU reference texture.
- **Unreal:** Check the RHI viewport origin before reproducing edge tests.
- **Godot:** Match the viewport Y convention in a RenderingDevice test.

## Traps

Quantizing the shared vertices differently can open a crack even with correct tie handling. Reject zero-area triangles. Post-divide depth already varies linearly on screen, so correcting it like a UV bends the depth plane.

## Check that it worked

Rasterize a rectangle with both diagonals. Count exactly one hit per interior sample, including ties.

## In VR

Use the matching eye’s clip w for interpolation.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Rasterization Rules](https://learn.microsoft.com/en-us/windows/win32/direct3d11/d3d10-graphics-programming-guide-rasterizer-stage-rules) (Microsoft). Check sample coverage and the top-left tie rule.
- [Triangle rasterization in practice](https://fgiesen.wordpress.com/2013/02/08/triangle-rasterization-in-practice/) (Fabian Giesen, 2013). Build an edge test and budget fixed-point precision.
- [Barycentrics DirectX® Shader Extension Samples](https://gpuopen.com/learn/barycentrics12-dx12-gcnshader-ext-sample/) (AMD GPUOpen). See how a shader can access triangle weights.
- [The Visibility Buffer: A Cache-Friendly Approach to Deferred Shading](https://jcgt.org/published/0002/02/04/) (Christopher A. Burns and Warren A. Hunt, 2013). Compare attribute bandwidth with reconstructing the visible surface from IDs.
