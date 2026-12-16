# UV mapping

Cut a cardboard box along its edges and you can lay it flat. UV mapping does that to a 3D model: it unfolds the surface onto a flat picture. Every corner of the mesh stores two numbers, U across and V up, that point to a spot on the image, and the GPU fills in the rest between corners. Drag the corners in the demo and watch the crate's picture slide and stretch.

## When to use it

Every textured model needs UVs. Unwrap characters and unique props with care. For walls and terrain, project the texture from world position instead, so it tiles across pieces and there is nothing to unwrap. Let islands overlap on purpose when two sides can share the same pixels, such as a pair of boots.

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

## In VR

Players inspect props at 20 cm in VR. Give hand-held items much higher texel density than world geometry, and hide seams away from the grip area.

## Sources

- [Mesh Parameterization Methods and Their Applications](https://doi.org/10.1561/0600000011) (Alla Sheffer, Emil Praun, Kenneth Rose, 2006). Survey of how unwrapping works: distortion metrics, conformal vs area-preserving maps, cutting seams.
- [Least Squares Conformal Maps for Automatic Texture Atlas Generation](https://doi.org/10.1145/566654.566590) (Bruno Lévy, Sylvain Petitjean, Nicolas Ray, Jérome Maillot, 2002). LSCM, the algorithm behind Blender's 'Unwrap' and many auto-unwrappers.
- [xatlas](https://github.com/jpcy/xatlas) (Jonathan Young, 2024). Open-source auto-unwrap and chart packing library used by Godot and many tools for lightmap UVs.
- [UV Editing (Blender Manual)](https://docs.blender.org/manual/en/latest/modeling/meshes/uv/index.html) (Blender Foundation, 2024). Practical unwrapping workflow: seams, islands, packing, texel density.
- [Game Engine Black Book: DOOM](https://fabiensanglard.net/gebbdoom/) (Fabien Sanglard, 2018, Software chapter, §3D Renderer: Perspective-Correct Texture Mapping). Why walls and floors could be textured cheaply: each has a constant depth along one screen axis.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/uv-mapping
