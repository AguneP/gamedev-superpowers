# Flat and smooth shading

Also called: smooth normals, Gouraud shading, Phong shading, faceted look, low poly look, shade smooth, hard edges, vertex normals, smoothing groups, split normals, recalculate normals, faceted vs smooth.

Change how light crosses a mesh without changing its outline. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/flat-smooth-shading/

## Symptoms

- Round mesh looks faceted
- Smooth shading still has angular outline

## Use it when

Use for rounded props or deliberate facets on stylized models.

## Not when

Don't use smooth shading or a normal map to fix an angular silhouette: the outline stays faceted, so add geometry or accept the style. Don't smooth a hard-surface mesh across its whole surface, which gives dark smudges at sharp corners; use an angle threshold (about 30° to 60°), smoothing groups or split normals. For a deliberate low-poly look, keep flat shading and don't smooth it to "clean it up".

## Targets and checks

Render the same mesh with flat and smooth normals under one light, with a wireframe toggle, and confirm the silhouette is identical in both; if the outline is the problem, it needs geometry. Compare vertex counts after import, because splitting normals duplicates vertices, and check the increase against your budget. Rotate a light 360° around the mesh, capture eight frames and look for dark creases where faces meet at less than about 60°. Compare the import settings (import normals against calculated normals) side by side. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Compare flat and interpolated normals on identical geometry. Inspect the contour against a plain background before increasing mesh density.

- **Unity:** Compare imported normals with recalculated normals in Model Import Settings.
- **Unreal:** Inspect normal import settings and vertex normals in the Static Mesh Editor.
- **Godot:** Compare imported flat and smooth normals on MeshInstance3D copies.

## Traps

Trying to fix an angular silhouette with smooth shading or a normal map.

## In VR

Check the silhouette from several head positions.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Continuous Shading of Curved Surfaces](https://doi.org/10.1109/T-C.1971.223313) (Henri Gouraud, 1971). Interpolating vertex shading across polygons so a faceted mesh looks smooth.
- [Shading](https://docs.blender.org/manual/en/latest/modeling/meshes/editing/face/shading.html) (Blender Foundation, Shade Smooth and Shade Flat). See how normals affect shading while geometry stays fixed.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Chapter 5, Shading Basics (Gouraud & Phong Normal Interpolation)). Explains why interpolated vertex normals smooth interior lighting while leaving the polygon silhouette unchanged.
- [Foundations of Game Engine Development, Volume 2: Rendering](https://foundationsofgameenginedev.com/) (Eric Lengyel, 2019, Chapter 7, Shading & Surface Normals). Engine-level explanation of vertex splitting across hard edges and why hard seams duplicate vertex buffer entries.
- [Illumination for computer generated pictures](https://doi.org/10.1145/360825.360839) (Bui Tuong Phong, 1975). Interpolating normals, not colors, across each polygon.
- [Normals](https://docs.blender.org/manual/en/latest/modeling/meshes/editing/mesh/normals.html) (Blender, manual). Split normals, sharp edges and auto smooth for hard-surface models.
