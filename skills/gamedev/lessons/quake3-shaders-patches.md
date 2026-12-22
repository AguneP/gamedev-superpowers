# Quake III shader scripts and Bézier patches

Also called: Quake III, shader script, multipass rendering, quadratic Bézier patch, tessellation, LOD cracks.

Describe a surface in a text file, and a curve with nine points. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/quake3-shaders-patches/

## Symptoms

- Cracks open between curved surfaces at a distance
- Curved walls look faceted up close
- The player floats above or sinks into a curve
- A material with many layers is slow
- Transparent surfaces draw in the wrong order

## Use it when

Put surface behavior in data when artists need many variations of a few operations. Use patches, or any mesh built at load from control points, when curves must be smooth on strong hardware and light on weak.

## Not when

Do not write your own material script language inside an engine with a material system, or tessellate curves at run time where a mesh made in a modeling tool will do.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Number of passes per material: fill cost
- Pass merging on multitexture hardware
- Subdivision limit: smoothness against triangles
- Distance error threshold: when rows drop
- Shared level-of-detail origin: cracks
- Collision tolerance: separate from the picture
- Draw-order class: blending correctness and batching

## Targets and checks

Fly along every shared edge at several distances with a bright clear color behind and look for pixels of it. Walk along curves and compare the collision shape with the finest mesh. Count passes and draws per frame.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

For data-driven surfaces, define a small text or asset format: a list of passes with texture, blend mode, color source, coordinate animation and vertex deformation, plus a draw-order class. Parse it once, merge passes that the renderer can do together, give a plain texture a default definition, and fail to a visible default material with the file and line. Sort draws by order class then material. For curved geometry from 3x3 quadratic control grids, split a span while its midpoint is farther from the chord than a limit, remove straight rows, store each row's error and choose rows by error over distance. Give every patch that shares an edge the same level-of-detail origin and the same error on shared points, then check for gaps. Build collision from the control points with a fixed tolerance.

- **Unity:** Use Shader Graph or ShaderLab for the materials and a Mesh built from your control points for curves; set render queue values for ordering.
- **Unreal:** Use Material Editor graphs with material instances for variations. Model curves as meshes and give them levels of detail.
- **Godot:** Write a Shader or a VisualShader and set render_priority for transparent order; build curved geometry with ArrayMesh.

## In VR

Choose patch detail from a point between the eyes so that both eyes see the same triangles.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [tr_curve.c](https://github.com/id-Software/Quake-III-Arena/blob/master/code/renderer/tr_curve.c) (id Software, 1999, R_SubdividePatchToGrid). Subdivision by error, row removal and the error table used later.
- [tr_shader.c](https://github.com/id-Software/Quake-III-Arena/blob/master/code/renderer/tr_shader.c) (id Software, 1999, ParseShader, CollapseMultitexture, FinishShader and R_FindShader). From script text to passes, merging, sort order and defaults.
- [tr_shade.c](https://github.com/id-Software/Quake-III-Arena/blob/master/code/renderer/tr_shade.c) (id Software, 1999, RB_StageIteratorGeneric). One draw per remaining pass over the same vertices.
- [tr_surface.c](https://github.com/id-Software/Quake-III-Arena/blob/master/code/renderer/tr_surface.c) (id Software, 1999, LodErrorForVolume and RB_SurfaceGrid). Choosing rows and columns by distance.
- [tr_bsp.c](https://github.com/id-Software/Quake-III-Arena/blob/master/code/renderer/tr_bsp.c) (id Software, 1999, R_FixSharedVertexLodError and R_StitchAllPatches). How cracks between patches are closed at load.
- [cm_patch.c](https://github.com/id-Software/Quake-III-Arena/blob/master/code/qcommon/cm_patch.c) (id Software, 1999, CM_SubdivideGridColumns). The separate subdivision used for collision.
- [Quake III Arena Shader Manual, stage directives](https://q3map2.robotrenegade.com/docs/shader_manual/stage-directives.html) (id Software and community authors, Whole page). What each pass keyword does, written for level makers.
- [Quake 3 Source Code Review: Renderer](https://fabiensanglard.net/quake3/renderer.php) (Fabien Sanglard, Shaders). How the shader system sits on fixed-function OpenGL.
- [Quake III Arena](https://en.wikipedia.org/wiki/Quake_III_Arena) (Wikipedia contributors, Release and source code). Release date, shader scripts, curved surfaces and the 2005 source release.
