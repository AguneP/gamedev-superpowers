# UV mapping

Also called: UVs, UV unwrap, unwrapping, UV coordinates, UV channels, texture coordinates, UV seams, texel density, UV islands, texture stretching, UV layout, xatlas.

Cut a cardboard box along its edges and you can lay it flat. UV mapping does that to a 3D model: it unfolds the surface onto a flat picture. Every corner of the mesh stores two numbers, U across and V up, that point to a spot on the image, and the GPU fills in the rest between corners. Drag the corners in the demo and watch the crate's picture slide and stretch.

**Read first** [Mesh Parameterization Methods and Their Applications](https://doi.org/10.1561/0600000011) by Alla Sheffer, Emil Praun, Kenneth Rose. Survey of how unwrapping works: distortion metrics, conformal vs area-preserving maps, cutting seams.

## When to use it

Every textured model needs UVs. Unwrap characters and unique props with care. For walls and terrain, project the texture from world position instead, so it tiles across pieces and there is nothing to unwrap. Let islands overlap on purpose when two sides can share the same pixels, such as a pair of boots.

## When not to use it

Do not hand-unwrap walls, floors, terrain or modular pieces: project the texture from world position or tile it. Do not spend careful unwrapping on small, distant or flat-colored props, where a single palette texture or vertex colors do the job. Do not mirror islands that carry text or asymmetric marks. Lightmaps need their own second, non-overlapping UV set; do not reuse the texture UVs if islands overlap.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Cut seams where people will not look: under arms, along hard edges, on the underside. Keep the same number of texture pixels per meter across the model, so one part is not sharp and another blurry. Leave at least 4 pixels between islands in a 1024 texture. Use a second, non-overlapping set for lightmaps.

- **Unity:** Mesh.uv (channel 0); Model import 'Generate Lightmap UVs' for uv2. Check with the UV Charts scene view mode.
- **Unreal:** UV channel 0 for textures, separate channel for lightmaps; Static Mesh Editor > Generate Lightmap UVs.
- **Godot:** Mesh import 'Lightmap UV' (uses xatlas) for UV2; UV in shaders via UV / UV2.

## Symptoms

- texture is stretched or blurry on some faces
- visible seams
- lightmap artifacts or bleeding

## Mistakes to avoid

Finding the texture upside down in another program; programs disagree on whether V counts up or down, so flip it. Giving the back of a crate as much space as its front. Mirroring a side that has text on it. Overlapping islands in the lightmap set, which prints one wall's shadow on another. Checking the result with the final texture; a checkerboard shows stretching at once.

## Check that it worked

Apply a checkerboard texture and screenshot the model from several angles: squares should look the same size everywhere with no stretching. Compute texel density (pixels per meter) per island and assert it is within about 20% of the target. Assert UVs lie inside 0 to 1 unless the mesh is meant to tile, that gaps between islands are at least 4 px at 1024, and that the lightmap set has zero overlap. Put a lettered marker texture on the mesh and check it is not upside down or mirrored.

## In VR

Players inspect props at 20 cm in VR. Give hand-held items much higher texel density than world geometry, and hide seams away from the grip area.

## Sources

- [Mesh Parameterization Methods and Their Applications](https://doi.org/10.1561/0600000011) (Alla Sheffer, Emil Praun, Kenneth Rose, 2006). Survey of how unwrapping works: distortion metrics, conformal vs area-preserving maps, cutting seams.
- [Least Squares Conformal Maps for Automatic Texture Atlas Generation](https://doi.org/10.1145/566654.566590) (Bruno Lévy, Sylvain Petitjean, Nicolas Ray, Jérome Maillot, 2002). LSCM, the algorithm behind Blender's 'Unwrap' and many auto-unwrappers.
- [xatlas](https://github.com/jpcy/xatlas) (Jonathan Young, 2024). Open-source auto-unwrap and chart packing library used by Godot and many tools for lightmap UVs.
- [UV Editing (Blender Manual)](https://docs.blender.org/manual/en/latest/modeling/meshes/uv/index.html) (Blender Foundation, 2024). Practical unwrapping workflow: seams, islands, packing, texel density.
- [Game Engine Black Book: DOOM](https://fabiensanglard.net/gebbdoom/) (Fabien Sanglard, 2018, Software chapter, §3D Renderer: Perspective-Correct Texture Mapping). Why walls and floors could be textured cheaply: each has a constant depth along one screen axis.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/uv-mapping

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
