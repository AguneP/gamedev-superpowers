# From triangle to pixel

Also called: graphics pipeline, clip space, depth test, rasterizer.

Scrub through the steps that decide which surface you see. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/triangle-to-pixel/

## Symptoms

- mesh disappears at the edge of the screen while part of it should still show
- objects behind a wall draw in front of it
- model looks inside out

## Not when

Do not write clipping or rasterization yourself in an engine: the GPU does both. Skip the depth buffer only for a 2D interface with a fixed draw order, and use sprite order there.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Mesh bounds: a skinned or displaced mesh with bounds that are too small is culled while part of it is on screen.
- Depth write and test: a transparent or custom material that skips either one shows through other surfaces.
- Render queue: transparent objects sort by their center, so two large ones can draw in the wrong order.
- Face culling: reversed winding or a negative scale shows the inside of the model.
- Near plane: it cuts away anything closer to the camera than its distance.

## Targets and checks

Draw two overlapping opaque meshes in both orders and diff the frames: only pixels with equal depth may change. Move a large triangle until one corner leaves the screen and confirm that the part inside still fills. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Draw opaque meshes with depth write on and a nearer-wins depth test (LESS, or GREATER under reversed-Z), and clear depth to the far value once per view. Let the GPU clip in clip space, before the divide by w. Never drop a triangle because one corner is outside. Add wireframe and depth debug views, so a missing or hidden surface can be traced to one stage: vertex transform, culling, coverage or depth test.

- **Unity:** Frame Debugger shows each draw with its ZWrite and ZTest state. If the draw is missing, the mesh was culled: fix Renderer.bounds, or turn on SkinnedMeshRenderer.updateWhenOffscreen.
- **Unreal:** Compare the Wireframe view with Buffer Visualization > Scene Depth. The console command FreezeRendering keeps the culled set so you can fly around it. Raise Bounds Scale on a mesh that moves its vertices in the material.
- **Godot:** Set the viewport debug draw to wireframe or overdraw. Raise GeometryInstance3D.extra_cull_margin for a mesh displaced in the vertex shader. A transparent material does not write depth unless depth_draw_mode says so.

## Traps

A triangle with one corner outside can still fill half the screen. Dropping the whole triangle makes large holes at the edge of the view.

## In VR

Clip against each eye’s own projection.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [WebGL model view projection](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_model_view_projection) (MDN contributors). Follow one vertex through a working WebGL example.
- [Rasterization Rules](https://learn.microsoft.com/en-us/windows/win32/direct3d11/d3d10-graphics-programming-guide-rasterizer-stage-rules) (Microsoft). Check sample coverage and the top-left tie rule.
- [Pixel Shader Stage](https://learn.microsoft.com/en-us/windows/win32/direct3d11/pixel-shader-stage) (Microsoft). Check interpolated inputs and the outputs of one pixel shader invocation.
- [Visualizing Depth Precision](https://developer.nvidia.com/blog/visualizing-depth-precision/) (Nathan Reed). Compare the float distributions before and after reversing depth.
- [Triangle Scan Conversion using 2D Homogeneous Coordinates](https://userpages.cs.umbc.edu/olano/papers/2dh-tri/2dh-tri.pdf) (Marc Olano, Trey Greer, 1997). Rasterizes a triangle straight from homogeneous coordinates with edge tests and added clip edges, so one that crosses the camera plane never has to be split.
