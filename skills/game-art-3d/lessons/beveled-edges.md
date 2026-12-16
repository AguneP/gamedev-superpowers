# Beveled edges

A mathematically sharp corner jumps from one face direction to another. A bevel cuts across it and adds intermediate directions. Width controls the size of the cut. Segments divide the cut into more faces. Watch the highlight move across the rim.

## Implementation

Compare a sharp copy and a beveled copy under a moving light. Choose the smallest width that reads at the target distance, then add segments only where the profile looks faceted.

- **Unity:** Import the beveled mesh and inspect highlights with a rotating light.
- **Unreal:** Inspect the static mesh silhouette and compare each LOD under side lighting.
- **Godot:** Compare imported meshes under a DirectionalLight3D with a low-roughness material.

## Symptoms

- Hard edges look razor sharp
- Prop corners never catch highlights

## Mistakes to avoid

Adding segments when the bevel is too narrow to cover a pixel.

## In VR

Inspect close handheld props at their intended physical size.

## Sources

- [Bevel Modifier](https://docs.blender.org/manual/en/latest/modeling/modifiers/generate/bevel.html) (Blender Foundation, Width and segments). Compare the size of the cut with the number of faces across it.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Chapter 9, Microfacet Specular Highlights & Normal Curvature). Explains why curved bevels catch continuous specular highlights whereas mathematical 90° edges vanish between samples.
- [Normals (Split & Weighted Normals)](https://docs.blender.org/manual/en/latest/modeling/meshes/editing/mesh/normals.html) (Blender Foundation, Custom split & weighted normals). Shows how a 1-segment bevel plus face-weighted normals gives clean rounded edges without baking a normal map.

Interactive demo: https://gamedev-superpowers.github.io/gamedev-superpowers/handbook/#/c/beveled-edges
