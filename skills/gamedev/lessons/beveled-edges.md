# Beveled edges

Also called: bevel, chamfer, edge highlights, weighted normals, hard surface bevel, beveled corners, rounded edges, bevel modifier, edge catching light, bevel width and segments, CG sharp edges look.

Give a hard corner a strip of surface that can catch light. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/beveled-edges/

## Symptoms

- Hard edges look razor sharp
- Prop corners never catch highlights

## Use it when

Use on close-up props and hard-surface edges that need to catch highlights.

## Not when

Don't bevel meshes that are seen small or far away, in flat-shaded low-poly styles, or on mobile where extra segments cost triangles. A normal map baked from a high-poly mesh, or custom normals (smooth by angle, weighted normals), can give the same highlight without geometry. Don't add segments when the bevel is narrower than a pixel at gameplay distance, and skip hidden faces and interior edges.

## Targets and checks

Put a sharp copy and a beveled copy side by side under a moving light and capture frames at gameplay distance. Compute the bevel width in pixels (width × focal length in pixels / distance) and check it is at least 1 to 2 px. Log triangle counts before and after and compare the increase with your budget. Check each LOD: the highlight should fade out in far LODs without a visible pop. Rotate the light 360° and look for pinched or dark patches at the corners. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Compare a sharp copy and a beveled copy under a moving light. Choose the smallest width that reads at the target distance, then add segments only where the profile looks faceted.

- **Unity:** Import the beveled mesh and inspect highlights with a rotating light.
- **Unreal:** Inspect the static mesh silhouette and compare each LOD under side lighting.
- **Godot:** Compare imported meshes under a DirectionalLight3D with a low-roughness material.

## Traps

Adding segments when the bevel is too narrow to cover a pixel.

## In VR

Inspect close handheld props at their intended physical size.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Bevel Modifier](https://docs.blender.org/manual/en/latest/modeling/modifiers/generate/bevel.html) (Blender Foundation, Width and segments). Compare the size of the cut with the number of faces across it.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Chapter 9, Microfacet Specular Highlights & Normal Curvature). Explains why curved bevels catch continuous specular highlights whereas mathematical 90° edges vanish between samples.
- [Normals (Split & Weighted Normals)](https://docs.blender.org/manual/en/latest/modeling/meshes/editing/mesh/normals.html) (Blender Foundation, Custom split & weighted normals). Shows how a 1-segment bevel plus face-weighted normals gives clean rounded edges without baking a normal map.
- [The Ultimate Trim: Texturing Techniques of Sunset Overdrive](https://gdcvault.com/play/1022323/The-Ultimate-Trim-Texturing-Techniques) (Morten Olsen (Insomniac Games), GDC 2015). Beveled edges faked in normal maps across a whole city.
