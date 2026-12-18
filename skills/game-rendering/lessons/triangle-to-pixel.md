# From triangle to pixel

Also called: graphics pipeline, clip space, depth test, rasterizer.

Scrub through the steps that decide which surface you see. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/triangle-to-pixel/

## Symptoms

- triangles pop at the edge of the viewport
- hidden surfaces draw through opaque meshes

## Do not use it when

Use sprite order for a purely ordered 2D interface.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Expose vertex, clip, coverage and depth views of one opaque draw. Clip before dividing by w. Clear depth once per view and compare both draw orders.

- **Unity:** Inspect the mesh and depth state in Frame Debugger.
- **Unreal:** Compare wireframe and SceneDepth in the same view.
- **Godot:** Compare wireframe and depth output on the same Camera3D.

## Traps

A triangle with one corner outside can still fill half the screen. Dropping the whole triangle makes large holes at the edge of the view.

## Check that it worked

Reverse two opaque draws and diff the overlap away from equal depths.

## In VR

Clip against each eye’s own projection.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Rasterization Rules](https://learn.microsoft.com/en-us/windows/win32/direct3d11/d3d10-graphics-programming-guide-rasterizer-stage-rules) (Microsoft). Check sample coverage and the top-left tie rule.
- [WebGL model view projection](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_model_view_projection) (MDN contributors). Follow one vertex through a working WebGL example.
- [Pixel Shader Stage](https://learn.microsoft.com/en-us/windows/win32/direct3d11/pixel-shader-stage) (Microsoft). Check interpolated inputs and the outputs of one pixel shader invocation.
- [Visualizing Depth Precision](https://developer.nvidia.com/blog/visualizing-depth-precision/) (Nathan Reed). Compare the float distributions before and after reversing depth.
