# Beveled edges

Also called: bevel, chamfer, edge highlights, weighted normals, hard surface bevel, beveled corners, rounded edges, bevel modifier, edge catching light, bevel width and segments, CG sharp edges look.

A mathematically sharp corner jumps from one face direction to another. A bevel cuts across it and adds intermediate directions. Width controls the size of the cut. Segments divide the cut into more faces. Watch the highlight move across the rim.

**Read first** [Bevel Modifier](https://docs.blender.org/manual/en/latest/modeling/modifiers/generate/bevel.html) by Blender Foundation. Compare the size of the cut with the number of faces across it.

## When to use it

Use on close-up props and hard-surface edges that need to catch highlights.

## When not to use it

Don't bevel meshes that are seen small or far away, in flat-shaded low-poly styles, or on mobile where extra segments cost triangles. A normal map baked from a high-poly mesh, or custom normals (smooth by angle, weighted normals), can give the same highlight without geometry. Don't add segments when the bevel is narrower than a pixel at gameplay distance, and skip hidden faces and interior edges.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Compare a sharp copy and a beveled copy under a moving light. Choose the smallest width that reads at the target distance, then add segments only where the profile looks faceted.

- **Unity:** Import the beveled mesh and inspect highlights with a rotating light.
- **Unreal:** Inspect the static mesh silhouette and compare each LOD under side lighting.
- **Godot:** Compare imported meshes under a DirectionalLight3D with a low-roughness material.

## Symptoms

- Hard edges look razor sharp
- Prop corners never catch highlights

## Mistakes to avoid

Adding segments when the bevel is too narrow to cover a pixel.

## Check that it worked

Put a sharp copy and a beveled copy side by side under a moving light and capture frames at gameplay distance. Compute the bevel width in pixels (width × focal length in pixels / distance) and check it is at least 1 to 2 px. Log triangle counts before and after and compare the increase with your budget. Check each LOD: the highlight should fade out in far LODs without a visible pop. Rotate the light 360° and look for pinched or dark patches at the corners.

## In VR

Inspect close handheld props at their intended physical size.

## Sources

- [Bevel Modifier](https://docs.blender.org/manual/en/latest/modeling/modifiers/generate/bevel.html) (Blender Foundation, Width and segments). Compare the size of the cut with the number of faces across it.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Chapter 9, Microfacet Specular Highlights & Normal Curvature). Explains why curved bevels catch continuous specular highlights whereas mathematical 90° edges vanish between samples.
- [Normals (Split & Weighted Normals)](https://docs.blender.org/manual/en/latest/modeling/meshes/editing/mesh/normals.html) (Blender Foundation, Custom split & weighted normals). Shows how a 1-segment bevel plus face-weighted normals gives clean rounded edges without baking a normal map.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/beveled-edges

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
