# Rasterization and barycentric coordinates

Also called: barycentrics, edge functions, top-left rule, perspective-correct interpolation.

Give a shared edge one owner and interpolate through perspective. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/rasterization/

## Symptoms

- double coverage on shared edges
- textures warp across a slanted triangle

## Not when

Keep fixed-function coverage for ordinary meshes.

## Targets and checks

Rasterize a rectangle with both diagonals. Count exactly one hit per interior sample, including ties. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Normalize winding. Evaluate oriented edges at pixel centers with a consistent half-open rule. Compute attribute weights as (lambda_i / w_i) / sum(lambda_j / w_j). Keep coverage biases out of interpolation.

- **Unity:** Compare hardware coverage against a small CPU reference texture.
- **Unreal:** Check the RHI viewport origin before reproducing edge tests.
- **Godot:** Match the viewport Y convention in a RenderingDevice test.

## Traps

Quantizing the shared vertices differently can open a crack even with correct tie handling. Reject zero-area triangles. Post-divide depth already varies linearly on screen, so correcting it like a UV bends the depth plane.

## In VR

Use the matching eye’s clip w for interpolation.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Rasterization Rules](https://learn.microsoft.com/en-us/windows/win32/direct3d11/d3d10-graphics-programming-guide-rasterizer-stage-rules) (Microsoft). Check sample coverage and the top-left tie rule.
- [Triangle rasterization in practice](https://fgiesen.wordpress.com/2013/02/08/triangle-rasterization-in-practice/) (Fabian Giesen, 2013). Build an edge test and budget fixed-point precision.
- [Barycentrics DirectX® Shader Extension Samples](https://gpuopen.com/learn/barycentrics12-dx12-gcnshader-ext-sample/) (AMD GPUOpen). See how a shader can access triangle weights.
- [The Visibility Buffer: A Cache-Friendly Approach to Deferred Shading](https://jcgt.org/published/0002/02/04/) (Christopher A. Burns and Warren A. Hunt, 2013). Compare attribute bandwidth with reconstructing the visible surface from IDs.
