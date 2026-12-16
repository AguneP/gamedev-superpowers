# Flat and smooth shading

Flat shading uses one normal direction per face. Smooth shading interpolates vertex normals across each triangle. The shading can look round even when the contour is still made of straight edges. Compare both meshes and toggle the wireframe.

## When to use it

Use for rounded props or deliberate facets on stylized models.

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

## In VR

Check the silhouette from several head positions.

## Sources

- [Shading](https://docs.blender.org/manual/en/latest/modeling/meshes/editing/face/shading.html) (Blender Foundation, Shade Smooth and Shade Flat). See how normals affect shading while geometry stays fixed.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Chapter 5, Shading Basics (Gouraud & Phong Normal Interpolation)). Explains why interpolated vertex normals smooth interior lighting while leaving the polygon silhouette unchanged.
- [Foundations of Game Engine Development, Volume 2: Rendering](https://foundationsofgameenginedev.com/) (Eric Lengyel, 2019, Chapter 7, Shading & Surface Normals). Engine-level explanation of vertex splitting across hard edges and why hard seams duplicate vertex buffer entries.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/flat-smooth-shading
