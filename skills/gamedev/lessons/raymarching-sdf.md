# Raymarching signed distance fields

Also called: sphere tracing, ray marching, Shadertoy, distance function, SDF shapes, Inigo Quilez, signed distance function, implicit surfaces, metaballs, volumetric raymarching, Mandelbulb, Full Screen Pass Renderer Feature.

Draw shapes from a distance formula instead of triangles. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/raymarching-sdf/

## Symptoms

- i want a blobby shape that blends smoothly into another
- need a shape that triangles cannot make without huge meshes
- i want soft shadows or ao from a procedural shape
- raymarched scene is slow or noisy at the edges
- ray stops short or skips through thin parts of my distance field

## Use it when

Use it for shapes that are awkward as triangles: blobby or melting forms that blend together, repeated infinite patterns, procedural sculptures, fractals, metaballs, volumetric-looking clouds, and quick prototypes where a few lines replace a modeling pipeline. It also suits editing, because adding or subtracting a shape is one line. Do not raymarch what rasterizes fine. Ordinary props, characters and levels are cheaper and better tooled as meshes, and a raymarched scene gets slower with every primitive you add. If you only need the soft shadow or AO from a distance field, bake mesh distance fields and let the engine trace them instead of writing your own loop. For a few raymarched objects inside a normal scene, draw them in a small screen rectangle and write depth so they sort with the meshes.

## Not when

Do not raymarch ordinary props, characters or levels; triangles are cheaper, filtered, skinned and supported by every tool in the engine. Do not use it for scenes with hundreds of separate primitives unless you add a spatial structure to skip most of them. If you only need blobby metaballs, a particle or marching-cubes mesh may be cheaper. If you only need soft shadows or AO for meshes, use the engine's distance field shadows or baked AO.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Field accuracy: holes and thin parts that vanish come from a field that overestimates.
- Step scale: 0.5 to 0.9 repairs a bent field and costs more steps.
- Step limit: holes at the horizon and at outlines.
- Hit epsilon: bumpy far surfaces against swollen ones.
- Number of shapes: every step pays for all of them, so bound them with boxes.
- Screen area: draw into a small rectangle around the object.
- Resolution: half size plus upscaling for soft shapes such as clouds.
- Shadow and AO rays: often more expensive than the view ray.

## Targets and checks

Add a heat-map debug view of step count per pixel and log the maximum and mean; with the starting values the mean should stay under about 30 and only silhouettes and the floor near the horizon should reach the cap of 96. Check that the floor has no holes in the distance. Time the pass with a GPU timer at the target resolution and compare it with the same view at half resolution. Render the normals view and check smooth colors with no seams where two shapes blend. Toggle shadows and AO and compare screenshots: the contact area under objects should darken and the penumbra should widen with distance. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Write a full-screen fragment shader raymarcher. Build the camera ray from uv, field of view and a camera matrix. map(p) returns the minimum of 3-5 SDF primitives (sphere, box, rounded box, plane), with a smooth minimum (k = 0.3) between two of them. March at most 96 steps: t += map(ro + rd * t); stop when d < 0.001 * t or t > 60. If the steps run out while d < 0.02 * t, count it as a hit, or distant floors get holes. Normal: tetrahedron method, four samples, epsilon 0.0005. Shade with Lambert, a soft shadow (32 steps toward the light, res = min(res, 8 * h / t)) and AO (five samples along the normal from 0.02 to 0.12). Add debug views: step count as a heat map, normals, and distance. Read the step counts back from a small buffer and log the maximum per frame.

- **Unity:** No built-in raymarcher. In Unity 6 URP, write a Fullscreen Shader Graph or HLSL material and run it with the Full Screen Pass Renderer Feature (Injection Point: After Rendering Post Processing, or before transparents if you write depth). In HDRP use a Fullscreen Custom Pass in a Custom Pass Volume. For soft shadows from mesh distance fields there is nothing built in; write the loop yourself.
- **Unreal:** Use a Custom node (HLSL) in a Post Process material or on a material applied to a cube or sphere proxy. For engine-side distance fields, enable Generate Mesh Distance Fields (r.GenerateMeshDistanceFields) and use the DistanceToNearestSurface and DistanceFieldGradient material nodes, or Distance Field Shadows and DFAO. Do not rebuild those with your own loop for meshes.
- **Godot:** A spatial shader on a QuadMesh (see the advanced post-processing tutorial for reconstructing view rays from the depth texture) or a canvas_item shader on a ColorRect for a 2D-style scene. Write DEPTH from the hit distance so meshes sort correctly. Godot's own SDFGI uses an SDF of the scene for GI, but that is not exposed as a user API; write map() yourself. In 4.3+ a CompositorEffect can run the same loop as a compute shader.

## Traps

Using a fixed hit epsilon, so far surfaces look bumpy or near ones leak; scale it with distance. Stepping with a field that overestimates the distance (stretched, twisted or repeated shapes), which makes rays skip through thin parts; multiply the step by 0.5-0.9 or fix the field. Writing the normal as six map() calls and letting the compiler inline the scene function every time, which can crash shader compilers; use the four-sample form or a loop. Treating a ray that ran out of steps as a miss, which opens holes in distant floors. Not writing depth, so a raymarched object cannot be hidden by meshes. Marching at full resolution on a weak GPU instead of half resolution plus upscaling. Reading only the average step count: grazing rays at silhouettes cost the most and set the frame time.

## In VR

Raymarch from each eye's own camera origin and ray directions, never from a single center eye, or the stereo depth is wrong. Cost doubles with two eyes, so on Quest-class hardware keep raymarched areas small, cap steps near 32-48 and write depth so they sort with meshes.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Coding Adventure: Ray Marching](https://www.youtube.com/watch?v=Cp5WWtMoeKg) (Sebastian Lague, 2019). A visual, step-by-step build of the loop above in a shader, including blending and repetition, for readers who prefer watching to reading.
- [Distance functions](https://iquilezles.org/articles/distfunctions/) (Inigo Quilez, 2011). The standard list of SDF formulas for spheres, boxes, tori and more, plus union, subtraction, intersection, repetition and twisting. Copy the primitives from here.
- [Sphere tracing: a geometric method for the antialiased ray tracing of implicit surfaces](https://doi.org/10.1007/s003710050084) (John C. Hart, 1996). The original method: step by the distance value so you never overshoot a surface, and why that needs a Lipschitz-bounded field.
- [Smooth minimum](https://iquilezles.org/articles/smin/) (Inigo Quilez, 2013). Eight ways to blend two distances (exponential, root, polynomial, circular). Shows what each does to the blend shape and why the polynomial one is the usual pick.
- [Soft shadows in raymarched SDFs](https://iquilezles.org/articles/rmshadows/) (Inigo Quilez, 2010). Soft shadows from the closest approach of a shadow ray, and an improved version that uses the previous step to remove banding at corners.
- [Normals for an SDF](https://iquilezles.org/articles/normalsSDF/) (Inigo Quilez, 2015). The gradient as a normal: six-sample central difference versus the four-sample tetrahedron trick, and a loop that stops compilers from inlining the scene four times.
- [Raymarching distance fields](https://iquilezles.org/articles/raymarchingdf/) (Inigo Quilez, 2008). A short history of the technique with links to real-time examples and the Shadertoy scenes that popularized it.
- [Learning from Failure: a Survey of Promising, Unconventional and Mostly Abandoned Renderers for Dreams PS4](https://advances.realtimerendering.com/s2015/AlexEvans_SIGGRAPH-2015-sml.pdf) (Alex Evans (Media Molecule), 2015). Why a shipped game kept an SDF edit list as the model and dropped direct raymarching for point splatting. Honest about what did not work.
- [GPU-Based Clay Simulation and Ray-Tracing Tech in Claybook](https://gdcvault.com/play/1025030/Advanced-Graphics-Techniques-Tutorial-GPU) (Sebastian Aaltonen (Second Order), 2018). A shipped game whose whole world is a 3D SDF that is simulated, edited and ray traced at 60 fps on consoles. The vault page is the abstract; the full talk is behind a login.

Shipped games:

- **Dreams**: Sculptures stayed lists of up to 100,000 simple distance-field shapes, but after three years the team threw away every renderer it had prototyped. The fields were turned into clouds of points instead, and one test scene drew 28 million of them in 4.4 ms. [Learning from Failure: a Survey of Promising, Unconventional and Mostly Abandoned Renderers for Dreams PS4](https://advances.realtimerendering.com/s2015/AlexEvans_SIGGRAPH-2015-sml.pdf)
