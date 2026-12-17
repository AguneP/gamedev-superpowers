# Triplanar mapping

Also called: triplanar, tri-planar, box mapping, box projection, world aligned texture, world-aligned texture, WorldAlignedTexture, WorldAlignedNormal, Triplanar node, biplanar, RoundCube mapping, autotexture, planar projection, UV-free texturing, uv1_triplanar, stochastic triplanar, terrain texturing.

Some meshes have no UVs worth the name: terrain stretched over a cliff, marching-cubes or voxel meshes, caves carved at runtime, procedural rocks. Triplanar mapping skips UVs. Take the world (or object) position and use its coordinates three ways: yz for surfaces that face the x axis, xz for the ones that face up, xy for the ones that face z. Sample the texture three times, then blend the results by how much the surface normal points along each axis. A cliff gets its side projection, a plain gets its top, a slope gets a mix, and nothing stretches because every pixel uses the projection that faces it. The craft is in the blend. The weights are abs(normal) raised to a sharpness power, divided by their sum. Low sharpness smears two textures together over a wide band; high sharpness leaves a visible seam. Three problems keep coming back: cost (three fetches per map, and a material has albedo, normal and packed data), normal maps (a tangent-space normal sampled through a projection must be rotated into that projection's frame, or the lighting is wrong), and repetition, because the tiling shows on large surfaces.

**Read first** [Normal Mapping for a Triplanar Shader (companion shaders)](https://github.com/bgolus/Normal-Mapping-for-a-Triplanar-Shader) by Ben Golus. Ten triplanar normal-mapping shaders side by side (naive, swizzle, UDN, whiteout, GPU Gems 3, reoriented, derivative and tangent-reconstruction variants) with header comments that rank them. The whiteout shader is the one to copy.

## When to use it

Use it where there are no usable UVs or where UVs would stretch: steep terrain and cliffs, voxel and marching-cubes meshes, runtime-carved caves, procedural or sculpted rocks, and world-aligned detail such as a dirt or brick texture that runs continuously across separate meshes (Godot's docs show exactly this with world triplanar). Blending by up-normal also gives snow or moss on top surfaces. Do not use it on meshes that have good UVs: it costs three fetches per map, throws away authored detail and baked UV2 lighting, and it swims if you project in world space on a moving object. On a budget, switch to biplanar (two fetches), or use one top projection and one side projection. For a flat floor that only ever faces up, plain planar mapping is one fetch and looks identical.

## When not to use it

Do not use triplanar on meshes with good authored UVs: you pay three fetches per map and lose baked UV2 lighting and unique detail. Do not use world-space projection on moving or rotating props, where the texture swims; use object space. Do not triplanar a surface that only ever faces up; plain planar is one fetch. On mobile or standalone VR choose biplanar (two fetches) or a top-plus-side pair, and drop the normal map on far LODs.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Add a triplanar function: inputs position (world or object), normal, texture set, tile size in meters, sharpness. Build uvX = p.zy, uvY = p.xz, uvZ = p.xy, flipping u by the sign of the matching normal component so grain and text do not mirror on back faces. Weights w = pow(abs(n), sharpness), w /= w.x + w.y + w.z; start sharpness at 4 (2 for soft soil, 8 for rock). Blend albedo, normal and packed data by w. For normals use the whiteout blend: add the surface normal's matching components, multiply z, swizzle to world space, normalize after blending. Use world position for terrain, object position for moving props. Add a debug view that colors pixels by dominant axis, and a checker toggle.

- **Unity:** Shader Graph (Unity 6, Shader Graph 17): Triplanar node with inputs Texture, Sampler, Position, Normal, Tile and Blend (a value of 0 weights all planes equally; higher favors the plane the normal faces), Type Default or Normal, Input Space defaulting to AbsoluteWorld and, for Normal type, Normal Output Space defaulting to Tangent. It samples three times per node, so use one node per map. HDRP Lit: Base UV Mapping can be set to Triplanar (or Planar), and Detail UV Mapping follows it; tiling and offset are in object space there. I found no triplanar option in the URP Lit reference, so use Shader Graph. Trap: custom triplanar shaders need a meta pass or they bake as black albedo.
- **Unreal:** Material functions: WorldAlignedTexture (TextureObject, TextureSize in world units, WorldPosition, an up-axis input and a projection transition contrast; outputs XY Texture, Z Texture and XYZ Texture), WorldAlignedNormal (outputs XY, XYZ, XYZFlatTop and Z), WorldCoordinate3Way (three textures with blend exponent and multiplier inputs, plus a Normal input) and LocalAlignedTexture (projects in local space). Landscape: the Landscape Layer Coords node has Mapping Type TCMT Auto, XY, XZ or YZ, and XZ and YZ are the ones recommended for side-projected textures. Per the 80 Level article, the simple normal blend can light a sphere like a cube; Unreal's WorldAlignedNormal_HighQuality is the accurate and costlier one, so check which your function uses.
- **Godot:** StandardMaterial3D (UV1 and UV2): Triplanar (uv1_triplanar, default off), Sharpness (uv1_triplanar_sharpness, default 1.0; lower blends softer, higher sharper, so raise it), and World Triplanar (uv1_world_triplanar). By default triplanar is computed in object local space; World Triplanar switches to world space so one texture continues across meshes. For terrain or custom blending write a spatial shader; Visual Shader also has a triplanar texture parameter node.

## Symptoms

- texture stretches on cliffs and steep terrain
- voxel or marching-cubes mesh has no UVs to texture with
- terrain texture streaks down vertical faces
- triplanar normals look flat or lit from the wrong side
- visible seam or muddy band where two projections meet

## Mistakes to avoid

Using the sampled tangent-space normal as if it were a world normal: its z axis points along the projection axis, so the result is mostly blue and the lighting is wrong on every face; swizzle each projection into world space. Ignoring the sign of the normal: surfaces that face -x, -y or -z show mirrored text and bumps that light the wrong way unless u and the sampled x are flipped. Tuning sharpness by looking at one face: a soft blend smears the texture into mush over a wide band, a hard one shows a seam, and neither is fixed by more samples; height-weighted blending is what makes rock and dirt transitions look natural. Letting the GPU pick the mip after an axis switch: in biplanar mapping the chosen axes change discontinuously and give one-pixel lines, so take derivatives of the position before the selection and use textureGrad. Projecting in the wrong space: world space makes textures swim on moving props, and object space ignores non-uniform scale unless you divide by it. Forgetting baking: in Unity a custom triplanar shader bakes as black albedo in a lightmap without a meta pass, and the repeat of a single tile across a large wall shows as a grid, so add a per-projection offset and a low-frequency variation.

## Check that it worked

Four tests. Weights: for 100,000 random unit normals check that w.x + w.y + w.z is 1 within 1e-5 and that the three weights are equal at (1,1,1)/sqrt(3). Flat normal map: feed a constant (0,0,1) tangent normal and require the blended world normal to equal the geometric normal within 1 degree for all normals; the naive and swizzle-only versions fail this. Seams: render a checker on a sphere and compare adjacent pixels across the blend band; no step larger than one texel color change, and in biplanar mode an edge detector should find no one-pixel lines. Cost: confirm in a frame capture that a triplanar material issues 3 samples per map (2 for biplanar) and note the frame time against the UV version (starting thresholds).

## Variants

Ways to texture without UVs, oldest first. Cost counts texture fetches per map.

- **Triplanar blend** (2007): Project along x, y and z, then blend by abs(normal) with a tightened range such as (w - 0.2) * 7, clamped and normalized. Cost: 3 fetches per map.. Good: Simple, no UVs, no stretching on any slope.. Watch out: Three times the fetches, a soft band where projections meet, and tiling shows on big surfaces..
- **Triplanar with whiteout normals** (2017): Swizzle each projection's tangent normal into world space, add the surface normal's matching components, multiply z, then normalize after blending. Cost: 3 fetches per map and a few ALU per normal.. Good: Correct lighting on all faces, and a flat normal map leaves the surface normal unchanged.. Watch out: Still three fetches, and you need to handle signs on back faces and object scale..
- **Height-aware blend** (2018): Modulate the blend weights with each texture's height, so the higher part of a rock or dirt texture wins the transition. Cost: 3 fetches per map plus a height read.. Good: Transitions follow the material (cracks and ridges), not a smooth gradient.. Watch out: Needs height data for every texture and a tuned blend offset; the tutorial says it works best with an offset..
- **Biplanar** (2020): Use only the two dominant projections, remap their weights so the blend vanishes at the diagonals, and feed derivatives in explicitly. Cost: 2 fetches per map plus some selection ALU.. Good: One third fewer fetches and looks close to triplanar at sharpness 8.. Watch out: Abrupt changes at the (1,1,1) diagonals, and the derivative handling is easy to get wrong..
- **Stochastic single-sample triplanar** (2023): Pick one projection per pixel with probability proportional to its weight and take a single sample, relying on temporal accumulation to average the noise. Cost: 1 fetch per map plus a random number per pixel.. Good: The cheapest of all, and it stays correct on average.. Watch out: Noisy in a single frame, so it needs TAA or DLSS-style accumulation and a good noise source such as blue noise..

## In VR

Three fetches per map hurt on standalone headsets, so use biplanar or a top-plus-side pair there. Triplanar weights depend only on position and normal, not on the eye, so there is no extra per-eye swimming; the risk is shimmer from wrong mips at axis switches, which the gradient fix removes.

## Sources

- [Normal Mapping for a Triplanar Shader (companion shaders)](https://github.com/bgolus/Normal-Mapping-for-a-Triplanar-Shader) (Ben Golus, 2017). Ten triplanar normal-mapping shaders side by side (naive, swizzle, UDN, whiteout, GPU Gems 3, reoriented, derivative and tangent-reconstruction variants) with header comments that rank them. The whiteout shader is the one to copy.
- [Biplanar mapping](https://iquilezles.org/articles/biplanar/) (Inigo Quilez, 2020). Two fetches instead of three: take the two dominant axes, remap the weights to remove the seam near the diagonals, and compute derivatives before the axis choice to avoid mip lines. Albedo only; the page shows the code and the failure cases.
- [Triplanar Mapping](https://catlikecoding.com/unity/tutorials/advanced-rendering/triplanar-mapping/) (Jasper Flick (Catlike Coding), 2018). A step-by-step build: projections and mirroring fixes, blend offset and exponent, height-weighted blending, separate top maps, and the swizzle-plus-whiteout normal blend, with the meta-pass trap for lightmaps.
- [GPU Gems 3](https://developer.nvidia.com/gpugems/gpugems3/contributors) (Hubert Nguyen (ed.), 2007, Ch. 1 Generating Complex Procedural Terrains Using the GPU (Section 1.5)). The classic GPU terrain texturing: three planar projections weighted by the normal with a tightened blend, (abs(n) - 0.2) * 7 then normalized, and a note that a 10 to 20 degree blend zone works well.
- [Blending in Detail](https://blog.selfshadow.com/publications/blending-in-detail/) (Colin Barre-Brisebois, Stephen Hill, 2012). Compares linear, overlay, partial-derivative, whiteout, UDN and reoriented normal mapping on real maps. Triplanar normals are a blend problem, so this tells you which blend loses the least.
- [Stochastic Texture Filtering](https://arxiv.org/abs/2305.05810) (Marcos Fajardo, Bartlomiej Wronski, Marco Salvi, Matt Pharr, 2023). Section 4.3 notes that triplanar mapping can be sampled stochastically: choose one projection with probability proportional to its weight and let temporal accumulation or DLSS remove the noise. The general idea is in Section 2.2.
- [Triplanar Node](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.0/manual/Triplanar-Node.html) (Unity Technologies, 2025). Inputs and settings of Shader Graph's node in Unity 6: Texture, Sampler, Position, Normal, Tile and Blend, a Default or Normal type, and the Input Space and Normal Output Space options.
- [Texturing Material Functions in Unreal Engine](https://dev.epicgames.com/documentation/unreal-engine/texturing-material-functions-in-unreal-engine) (Epic Games, 2025). Reference for WorldAlignedTexture, WorldAlignedNormal, WorldCoordinate3Way and LocalAlignedTexture: inputs, outputs and the transition contrast control.
- [UE5 Triplanar Deep Dive: From WorldAlignedTexture to High-Quality Normals (Part 1)](https://80.lv/articles/ue5-triplanar-deep-dive-from-worldalignedtexture-to-high-quality-normals-part-1) (Alina Ledeneva (80 Level), 2025). Why a naive triplanar normal in Unreal lights a sphere like a cube, how to remap each projection's normal into world space, and why to normalize after blending and handle object scale for local space.
- [Standard Material 3D and ORM Material 3D (Triplanar Mapping)](https://docs.godotengine.org/en/stable/tutorials/3d/standard_material_3d.html) (Godot Engine contributors, 2025). Godot's built-in triplanar for UV1 and UV2, the World Triplanar switch, and the picture of one material continuing across several meshes.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/triplanar-mapping

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
