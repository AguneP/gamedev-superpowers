# Raymarching signed distance fields

Also called: sphere tracing, ray marching, Shadertoy, distance function, SDF shapes, Inigo Quilez, signed distance function, implicit surfaces, metaballs, volumetric raymarching, Mandelbulb, Full Screen Pass Renderer Feature.

Raymarching draws a shape that has no triangles at all. You describe it as a function: give it any point in space and it returns how far that point is from the nearest surface (negative inside). To draw a pixel, shoot a ray from the camera and walk along it. At each step, ask the function for the distance and move forward by exactly that much. Nothing can be closer than the answer, so the step can never jump through a surface. Stop when the distance is almost zero (a hit) or the ray has gone too far (a miss). John Hart named this sphere tracing in 1996. Shapes are short formulas: a sphere is length(p) - radius. Union is min, intersection is max, and a smooth minimum (smin) blends two shapes like wet clay. The normal comes from the gradient of the field, estimated with four extra samples. The same field also gives soft shadows (march toward the light and remember how close the ray came to something) and ambient occlusion (compare the distance a few steps along the normal with the distance you expect). The cost is the catch: every step evaluates the whole scene function, and rays that skim a surface take many tiny steps. Media Molecule's Dreams and Claybook used SDFs as the model itself.

**Read first** [Distance functions](https://iquilezles.org/articles/distfunctions/) by Inigo Quilez. The standard list of SDF formulas for spheres, boxes, tori and more, plus union, subtraction, intersection, repetition and twisting. Copy the primitives from here.

## When to use it

Use it for shapes that are awkward as triangles: blobby or melting forms that blend together, repeated infinite patterns, procedural sculptures, fractals, metaballs, volumetric-looking clouds, and quick prototypes where a few lines replace a modeling pipeline. It also suits editing, because adding or subtracting a shape is one line. Do not raymarch what rasterizes fine. Ordinary props, characters and levels are cheaper and better tooled as meshes, and a raymarched scene gets slower with every primitive you add. If you only need the soft shadow or AO from a distance field, bake mesh distance fields and let the engine trace them instead of writing your own loop. For a few raymarched objects inside a normal scene, draw them in a small screen rectangle and write depth so they sort with the meshes.

## When not to use it

Do not raymarch ordinary props, characters or levels; triangles are cheaper, filtered, skinned and supported by every tool in the engine. Do not use it for scenes with hundreds of separate primitives unless you add a spatial structure to skip most of them. If you only need blobby metaballs, a particle or marching-cubes mesh may be cheaper. If you only need soft shadows or AO for meshes, use the engine's distance field shadows or baked AO.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Write a full-screen fragment shader raymarcher. Build the camera ray from uv, field of view and a camera matrix. map(p) returns the minimum of 3-5 SDF primitives (sphere, box, rounded box, plane), with a smooth minimum (k = 0.3) between two of them. March at most 96 steps: t += map(ro + rd * t); stop when d < 0.001 * t or t > 60. Normal: tetrahedron method, four samples, epsilon 0.0005. Shade with Lambert, a soft shadow (32 steps toward the light, res = min(res, 8 * h / t)) and AO (five samples along the normal from 0.02 to 0.12). Add debug views: step count as a heat map, normals, and distance. Log the maximum step count per frame.

- **Unity:** No built-in raymarcher. In Unity 6 URP, write a Fullscreen Shader Graph or HLSL material and run it with the Full Screen Pass Renderer Feature (Injection Point: After Rendering Post Processing, or before transparents if you write depth). In HDRP use a Fullscreen Custom Pass in a Custom Pass Volume. For soft shadows from mesh distance fields there is nothing built in; write the loop yourself.
- **Unreal:** Use a Custom node (HLSL) in a Post Process material or on a material applied to a cube or sphere proxy. For engine-side distance fields, enable Generate Mesh Distance Fields (r.GenerateMeshDistanceFields) and use the DistanceToNearestSurface and DistanceFieldGradient material nodes, or Distance Field Shadows and DFAO. Do not rebuild those with your own loop for meshes.
- **Godot:** A spatial shader on a QuadMesh (see the advanced post-processing tutorial for reconstructing view rays from the depth texture) or a canvas_item shader on a ColorRect for a 2D-style scene. Write DEPTH from the hit distance so meshes sort correctly. Godot's own SDFGI uses an SDF of the scene for GI, but that is not exposed as a user API; write map() yourself. In 4.3+ a CompositorEffect can run the same loop as a compute shader.

## Symptoms

- i want a blobby shape that blends smoothly into another
- need a shape that triangles cannot make without huge meshes
- i want soft shadows or ao from a procedural shape
- raymarched scene is slow or noisy at the edges
- ray stops short or skips through thin parts of my distance field

## Mistakes to avoid

Using a fixed hit epsilon, so far surfaces look bumpy or near ones leak; scale it with distance. Stepping with a field that overestimates the distance (stretched, twisted or repeated shapes), which makes rays skip through thin parts; multiply the step by 0.5-0.9 or fix the field. Writing the normal as six map() calls and letting the compiler inline the scene function every time, which can crash shader compilers; use the four-sample form or a loop. Not writing depth, so a raymarched object cannot be hidden by meshes. Marching at full resolution on a weak GPU instead of half resolution plus upscaling. Reading only the average step count: grazing rays at silhouettes cost the most and set the frame time.

## Check that it worked

Add a heat-map debug view of step count per pixel and log the maximum and mean; with the starting values the mean should stay under about 30 and the maximum should hit the 96 cap only at silhouette edges. Time the pass with a GPU timer at the target resolution and compare it with the same view at half resolution. Render the normals view and check smooth colors with no seams where two shapes blend. Toggle shadows and AO and compare screenshots: the contact area under objects should darken and the penumbra should widen with distance.

## In VR

Raymarch from each eye's own camera origin and ray directions, never from a single center eye, or the stereo depth is wrong. Cost doubles with two eyes, so on Quest-class hardware keep raymarched areas small, cap steps near 32-48 and write depth so they sort with meshes.

## Sources

- [Distance functions](https://iquilezles.org/articles/distfunctions/) (Inigo Quilez, 2011). The standard list of SDF formulas for spheres, boxes, tori and more, plus union, subtraction, intersection, repetition and twisting. Copy the primitives from here.
- [Sphere tracing: a geometric method for the antialiased ray tracing of implicit surfaces](https://doi.org/10.1007/s003710050084) (John C. Hart, 1996). The original method: step by the distance value so you never overshoot a surface, and why that needs a Lipschitz-bounded field.
- [Smooth minimum](https://iquilezles.org/articles/smin/) (Inigo Quilez, 2013). Eight ways to blend two distances (exponential, root, polynomial, circular). Shows what each does to the blend shape and why the polynomial one is the usual pick.
- [Soft shadows in raymarched SDFs](https://iquilezles.org/articles/rmshadows/) (Inigo Quilez, 2010). Soft shadows from the closest approach of a shadow ray, and an improved version that uses the previous step to remove banding at corners.
- [Normals for an SDF](https://iquilezles.org/articles/normalsSDF/) (Inigo Quilez, 2015). The gradient as a normal: six-sample central difference versus the four-sample tetrahedron trick, and a loop that stops compilers from inlining the scene four times.
- [Raymarching distance fields](https://iquilezles.org/articles/raymarchingdf/) (Inigo Quilez, 2008). A short history of the technique with links to real-time examples and the Shadertoy scenes that popularized it.
- [Learning from Failure: a Survey of Promising, Unconventional and Mostly Abandoned Renderers for Dreams PS4](https://advances.realtimerendering.com/s2015/AlexEvans_SIGGRAPH-2015-sml.pdf) (Alex Evans (Media Molecule), 2015). Why a shipped game kept an SDF edit list as the model and dropped direct raymarching for point splatting. Honest about what did not work.
- [GPU-Based Clay Simulation and Ray-Tracing Tech in Claybook](https://gdcvault.com/play/1025030/Advanced-Graphics-Techniques-Tutorial-GPU) (Sebastian Aaltonen (Second Order), 2018). A shipped game whose whole world is a 3D SDF that is simulated, edited and ray traced at 60 fps on consoles. The vault page is the abstract; the full talk is behind a login.
- [Coding Adventure: Ray Marching](https://www.youtube.com/watch?v=Cp5WWtMoeKg) (Sebastian Lague, 2019). A visual, step-by-step build of the loop above in a shader, including blending and repetition, for readers who prefer watching to reading.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/raymarching-sdf

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
