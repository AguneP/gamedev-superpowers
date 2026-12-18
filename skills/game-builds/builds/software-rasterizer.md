# A software rasterizer

*draw 3D triangles yourself, pixel by pixel, with no graphics API* · intermediate · a week

A GPU hides the edge test, depth test and interpolation behind one draw call. Writing them yourself shows what every shader receives and why perspective needs a divide per pixel. It also makes the pipeline names (clip space, viewport, fill rule) mean something concrete.

**You end up with:** A C, C++, Rust or JavaScript program that loads an OBJ model and renders it with depth testing, perspective, textures and lighting into an image, in under 50 ms for an 800x800 frame.

**Build first:** [wolfenstein-raycaster](wolfenstein-raycaster.md)

## 1. Lines into an image file

Create a pixel buffer and write it to an image file. Draw lines with Bresenham's algorithm and draw the edges of a loaded model as a wireframe.

**Check:** Draw lines from the image center to 64 points on a circle: each line has exactly max(|dx|, |dy|) + 1 pixels and there are no gaps in steep or shallow cases. The wireframe of the head model is recognisable.

**Lessons:** [Debug drawing and in-game tools](../../game-tools/lessons/debug-visualization.md)

- [tinyrenderer: Bresenham's line drawing](https://haqr.eu/tinyrenderer/bresenham/) (Dmitry Sokolov). Builds the line algorithm in several improving versions, then draws the wireframe model.

## 2. Fill triangles with barycentric coordinates

Loop over the triangle's bounding box and test each pixel with edge functions or barycentric coordinates. Follow a fill rule so shared edges are not drawn twice.

**Check:** Render a quad as two triangles: every pixel inside is written exactly once and none is missed (count writes in a debug buffer). Fill the model with random colors per triangle.

**Lessons:** [Normals](../../game-rendering/lessons/normals.md)

- [tinyrenderer: Triangle rasterization](https://haqr.eu/tinyrenderer/rasterization/) (Dmitry Sokolov). Fills triangles with a bounding box and the sweep and edge tests.
- [tinyrenderer: Barycentric coordinates](https://haqr.eu/tinyrenderer/barycentric/) (Dmitry Sokolov). The barycentric coordinates primer that the fill and later interpolation rely on.
- [Triangle rasterization in practice](https://fgiesen.wordpress.com/2013/02/08/triangle-rasterization-in-practice/) (Fabian Giesen, 2013). Edge functions, sub-pixel precision and the top-left fill rule, with the reasons for each.

## 3. Hide what is behind: depth buffer and culling

Add a depth buffer and a back-face test. Light each triangle with a flat color from its normal and a light direction.

**Check:** The head model matches the reference image in the tutorial with no holes. Swapping the order of triangles gives an identical image (pixel difference 0 at equal depth excluded).

**Lessons:** [Normals](../../game-rendering/lessons/normals.md), [Flat and smooth shading](../../game-art-3d/lessons/flat-smooth-shading.md)

- [tinyrenderer: Hidden faces removal](https://haqr.eu/tinyrenderer/z-buffer/) (Dmitry Sokolov). Adds the z-buffer so near triangles cover far ones.

## 4. Add the camera: matrices, perspective and viewport

Build model, view and projection matrices and a viewport transform. Draw a rotating cube and the model from a moving camera.

**Check:** A vertex at (0, 0, -z) lands at the screen center. Parallel cube edges converge. Project one vertex by hand and compare: the result is within 0.5 px of your code.

**Lessons:** [Quaternions](../../game-rendering/lessons/quaternions.md), [Normals](../../game-rendering/lessons/normals.md)

- [tinyrenderer: Better camera](https://haqr.eu/tinyrenderer/camera/) (Dmitry Sokolov). Derives the camera, perspective and viewport matrices in order.
- [Coordinate Systems (LearnOpenGL)](https://learnopengl.com/Getting-started/Coordinate-Systems) (Joey de Vries). Names the spaces between model and screen and shows where each matrix sits.

## 5. Texture with perspective-correct interpolation

Interpolate texture coordinates divided by depth and divide again per pixel. Sample with nearest and bilinear filtering and add mipmaps.

**Check:** A checkerboard on a ground plane receding to the horizon has straight lines (affine interpolation bends them). A line drawn across a textured quad's diagonal stays straight. Distant checks do not shimmer with mipmaps on.

**Lessons:** [UV mapping](../../game-art-3d/lessons/uv-mapping.md), [Texture filtering](../../game-textures/lessons/texture-filtering.md), [Mipmaps](../../game-textures/lessons/mipmaps.md)

- [tinyrenderer: More data! (textures)](https://haqr.eu/tinyrenderer/textures/) (Dmitry Sokolov). Loads textures and per-vertex UVs into the renderer.
- [Perspective Correct Interpolation and Vertex Attributes](https://www.scratchapixel.com/lessons/3d-basic-rendering/rasterization-practical-implementation/perspective-correct-interpolation-vertex-attributes.html) (Scratchapixel). Explains why affine interpolation fails and the divide that fixes it.
- [An Overview of the Rasterization Algorithm](https://www.scratchapixel.com/lessons/3d-basic-rendering/rasterization-practical-implementation/overview-rasterization-algorithm.html) (Scratchapixel). The whole pipeline in one place, to check your stages against.

## 6. Add shaders

Define a vertex and fragment function interface. Write Gouraud and Phong shading, then normal mapping. Optional: a shadow map from the light's view and a toon shading variant.

**Check:** Phong shows a specular highlight that Gouraud misses on a coarse sphere. The head's normal-mapped render matches the tutorial reference. If you add shadows, the shadow edge moves when you change the bias, and acne appears at bias 0.

**Lessons:** [Fragment shader](../../game-rendering/lessons/fragment-shader.md), [Normal map](../../game-textures/lessons/normal-map.md), [Shadow maps](../../game-rendering/lessons/shadow-maps.md), [Toon and cel shading](../../game-shaders/lessons/toon-shading.md)

- [tinyrenderer: Shading](https://haqr.eu/tinyrenderer/shading/) (Dmitry Sokolov). Moves lighting into a shader-like function with flat, Gouraud and Phong variants.
- [tinyrenderer: Tangent space normal mapping](https://haqr.eu/tinyrenderer/tangent/) (Dmitry Sokolov). Tangent-space normal mapping on the head model.
- [tinyrenderer: Shadow mapping](https://haqr.eu/tinyrenderer/shadow/) (Dmitry Sokolov). Shadow mapping with a second render from the light.
- [tinyrenderer: Bonus: toon shading](https://haqr.eu/tinyrenderer/toon/) (Dmitry Sokolov). A bonus lesson that turns the same shader interface into a toon look.

## 7. Make it fast

Profile the inner loop. Skip empty bounding box rows, step edge functions incrementally, run tiles on several threads or workers.

**Check:** Render the head at 800x800 in under 50 ms on one core. Write the per-stage time table (transform, setup, fill) and say which stage dominates.

**Lessons:** [Profiling and instrumentation](../../game-performance/lessons/profiling-instrumentation.md), [Frame budget](../../game-loop/lessons/frame-budget.md), [Anti-aliasing](../../game-rendering/lessons/anti-aliasing.md)

- [Triangle rasterization in practice](https://fgiesen.wordpress.com/2013/02/08/triangle-rasterization-in-practice/) (Fabian Giesen, 2013). Incremental edge evaluation and the cost of the inner loop.
- [Scratchapixel](https://www.scratchapixel.com/) (Scratchapixel). Further lessons on the full pipeline and clipping.

## Go further

- Add near-plane clipping so triangles crossing the camera do not disappear.
- Add 4x supersampling and compare the edge quality to MSAA-style coverage.
- Add a tile-based binning pass and measure the speed-up.
- Run your own shader interface on a second renderer (WebGPU) and compare the images.

Background for people: https://gamedevsuperpowers.com/build/software-rasterizer/
