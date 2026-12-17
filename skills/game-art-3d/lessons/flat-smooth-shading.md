# Flat and smooth shading

Also called: smooth normals, Gouraud shading, Phong shading, faceted look, low poly look, shade smooth, hard edges, vertex normals, smoothing groups, split normals, recalculate normals, faceted vs smooth.

Flat shading uses one normal direction per face. Smooth shading interpolates vertex normals across each triangle. The shading can look round even when the contour is still made of straight edges. Compare both meshes and toggle the wireframe.

**Read first** [Shading](https://docs.blender.org/manual/en/latest/modeling/meshes/editing/face/shading.html) by Blender Foundation. See how normals affect shading while geometry stays fixed.

## When to use it

Use for rounded props or deliberate facets on stylized models.

## When not to use it

Don't use smooth shading or a normal map to fix an angular silhouette: the outline stays faceted, so add geometry or accept the style. Don't smooth a hard-surface mesh across its whole surface, which gives dark smudges at sharp corners; use an angle threshold (about 30° to 60°), smoothing groups or split normals. For a deliberate low-poly look, keep flat shading and don't smooth it to "clean it up".

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Compare flat and interpolated normals on identical geometry. Inspect the contour against a plain background before increasing mesh density.

- **Unity:** Compare imported normals with recalculated normals in Model Import Settings.
- **Unreal:** Inspect normal import settings and vertex normals in the Static Mesh Editor.
- **Godot:** Compare imported flat and smooth normals on MeshInstance3D copies.

## Symptoms

- Round mesh looks faceted
- Smooth shading still has angular outline

## Mistakes to avoid

Trying to fix an angular silhouette with smooth shading or a normal map.

## Check that it worked

Render the same mesh with flat and smooth normals under one light, with a wireframe toggle, and confirm the silhouette is identical in both; if the outline is the problem, it needs geometry. Compare vertex counts after import, because splitting normals duplicates vertices, and check the increase against your budget. Rotate a light 360° around the mesh, capture eight frames and look for dark creases where faces meet at less than about 60°. Compare the import settings (import normals against calculated normals) side by side.

## In VR

Check the silhouette from several head positions.

## Sources

- [Shading](https://docs.blender.org/manual/en/latest/modeling/meshes/editing/face/shading.html) (Blender Foundation, Shade Smooth and Shade Flat). See how normals affect shading while geometry stays fixed.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Chapter 5, Shading Basics (Gouraud & Phong Normal Interpolation)). Explains why interpolated vertex normals smooth interior lighting while leaving the polygon silhouette unchanged.
- [Foundations of Game Engine Development, Volume 2: Rendering](https://foundationsofgameenginedev.com/) (Eric Lengyel, 2019, Chapter 7, Shading & Surface Normals). Engine-level explanation of vertex splitting across hard edges and why hard seams duplicate vertex buffer entries.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/flat-smooth-shading

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
