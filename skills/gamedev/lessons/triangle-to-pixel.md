# From triangle to pixel

Also called: graphics pipeline, clip space, depth test, rasterizer.

Scrub through the steps that decide which surface you see. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/triangle-to-pixel/

## Symptoms

- triangles pop at the edge of the viewport
- hidden surfaces draw through opaque meshes

## Not when

Use sprite order for a purely ordered 2D interface.

## Targets and checks

Reverse two opaque draws and diff the overlap away from equal depths. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Expose vertex, clip, coverage and depth views of one opaque draw. Clip before dividing by w. Clear depth once per view and compare both draw orders.

- **Unity:** Inspect the mesh and depth state in Frame Debugger.
- **Unreal:** Compare wireframe and SceneDepth in the same view.
- **Godot:** Compare wireframe and depth output on the same Camera3D.

## Traps

A triangle with one corner outside can still fill half the screen. Dropping the whole triangle makes large holes at the edge of the view.

## In VR

Clip against each eye’s own projection.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Rasterization Rules](https://learn.microsoft.com/en-us/windows/win32/direct3d11/d3d10-graphics-programming-guide-rasterizer-stage-rules) (Microsoft). Check sample coverage and the top-left tie rule.
- [WebGL model view projection](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_model_view_projection) (MDN contributors). Follow one vertex through a working WebGL example.
- [Pixel Shader Stage](https://learn.microsoft.com/en-us/windows/win32/direct3d11/pixel-shader-stage) (Microsoft). Check interpolated inputs and the outputs of one pixel shader invocation.
- [Visualizing Depth Precision](https://developer.nvidia.com/blog/visualizing-depth-precision/) (Nathan Reed). Compare the float distributions before and after reversing depth.
