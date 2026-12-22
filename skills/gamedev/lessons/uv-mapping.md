# UV mapping

Also called: UVs, UV unwrap, unwrapping, UV coordinates, UV channels, texture coordinates, UV seams, texel density, UV islands, texture stretching, UV layout, xatlas.

Which part of the picture goes where. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/uv-mapping/

## Symptoms

- texture is stretched or blurry on some faces
- visible seams
- lightmap artifacts or bleeding

## Use it when

Every textured model needs UVs. Unwrap characters and unique props with care. For walls and terrain, project the texture from world position instead, so it tiles across pieces and there is nothing to unwrap. Let islands overlap on purpose when two sides can share the same pixels, such as a pair of boots.

## Not when

Do not hand-unwrap walls, floors, terrain or modular pieces: project the texture from world position or tile it. Do not spend careful unwrapping on small, distant or flat-colored props, where a single palette texture or vertex colors do the job. Do not mirror islands that carry text or asymmetric marks. Lightmaps need their own second, non-overlapping UV set; do not reuse the texture UVs if islands overlap.

## Targets and checks

Apply a checkerboard texture and screenshot the model from several angles: squares should look the same size everywhere with no stretching. Compute texel density (pixels per meter) per island and assert it is within about 20% of the target. Assert UVs lie inside 0 to 1 unless the mesh is meant to tile, that gaps between islands are at least 4 px at 1024, and that the lightmap set has zero overlap. Put a lettered marker texture on the mesh and check it is not upside down or mirrored. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Cut seams where people will not look: under arms, along hard edges, on the underside. Keep the same number of texture pixels per meter across the model, so one part is not sharp and another blurry. Leave at least 4 pixels between islands in a 1024 texture. Use a second, non-overlapping set for lightmaps.

- **Unity:** Mesh.uv (channel 0); Model import 'Generate Lightmap UVs' for uv2. Check a baked lightmap with the UV Overlap scene view mode, which marks islands that are too close in red.
- **Unreal:** UV channel 0 for textures, separate channel for lightmaps; Static Mesh Editor > Generate Lightmap UVs.
- **Godot:** Import dock: Meshes > Light Baking = Static Lightmaps makes UV2 on import (Godot uses xatlas). For meshes in the scene, use the Mesh menu in the 3D editor to unwrap UV2 and to view both sets. In shaders: UV and UV2.

## Traps

Finding the texture upside down in another program; programs disagree on whether V counts up or down, so flip it. Giving the back of a crate as much space as its front. Mirroring a side that has text on it. Overlapping islands in the lightmap set, which prints one wall's shadow on another. Checking the result with the final texture; a checkerboard shows stretching at once.

## In VR

Players inspect props at 20 cm in VR. Give hand-held items much higher texel density than world geometry, and hide seams away from the grip area.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [UVs (Blender Manual)](https://docs.blender.org/manual/en/latest/modeling/meshes/uv/index.html) (Blender Foundation, manual). Practical unwrapping workflow: seams, islands, packing, texel density.
- [Mesh Parameterization Methods and Their Applications](https://doi.org/10.1561/0600000011) (Alla Sheffer, Emil Praun, Kenneth Rose, 2006). A survey for programmers of how unwrapping works: distortion metrics, conformal vs area-preserving maps, cutting seams.
- [Least Squares Conformal Maps for Automatic Texture Atlas Generation](https://doi.org/10.1145/566654.566590) (Bruno Lévy, Sylvain Petitjean, Nicolas Ray, Jérome Maillot, 2002). LSCM, which Blender offers as the Conformal method of its Unwrap command.
- [xatlas](https://github.com/jpcy/xatlas) (Jonathan Young, 2024). Open-source auto-unwrap and chart packing library used by Godot and many tools for lightmap UVs.
- [Game Engine Black Book: DOOM](https://fabiensanglard.net/gebbdoom/) (Fabien Sanglard, 2018, Software chapter, §3D Renderer: Perspective-Correct Texture Mapping). Why walls and floors could be textured cheaply: each has a constant depth along one screen axis.
