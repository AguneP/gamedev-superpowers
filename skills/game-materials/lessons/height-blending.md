# Height-based material blending

Also called: height blend, height lerp, heightmap-based blending, texture splatting, splat map, terrain layer blending, LB Height Blend, Landscape Layer Blend, Enable Height-based Blend, HeightMask, vertex color blending, material blending, depth blending, Terrain Lit, index map terrain.

A normal terrain blend multiplies each layer by a painted weight and adds the results. Where the weights are half and half you get half sand and half stone on every pixel, so the border looks like a smeared photo. Real sand does not dust a stone evenly: it settles in the cracks and leaves the tops clean. Height-based blending fakes that with the height map each material already has. Instead of using the painted weight alone, add the layer's height to it at that pixel and let the layer that sits higher win, with a small window so the edge does not turn into noise. Andrey Mishkinis's version: take the highest (height + weight), subtract a window of about 0.2, give every layer max(height + weight - that value, 0) as its new weight, and divide by the sum. The painted weights still decide where each material lives; the heights decide the shape of the border. The weights usually come from a splat map, as Charles Bloom described in 2000: one RGBA texture holds four layers. The height rides in the alpha channel of the albedo, so it costs no extra texture read. Unity's own terrain sample measured plain blending and height blending and could not tell the cost apart, while the look is far better.

**Read first** [Advanced Terrain Texture Splatting](https://www.gamedeveloper.com/programming/advanced-terrain-texture-splatting) by Andrey Mishkinis. The four-line height blend this lesson is built on, shown step by step from a plain weighted sum to the version with a depth window (0.2). Short enough to read in five minutes.

## When to use it

Use it wherever two materials meet and one should sit on or between the other: sand and cobbles, soil and gravel, moss on rock, snow in gaps, grass over dirt, and painted vertex-color blends on kit meshes. It needs a usable height map per material, which most PBR scans and Substance materials already have. Do not use it for flat painted or stylized layers with no relief, for far terrain where the border is a few pixels wide (a plain lerp or the cheap base map is enough), or when a material has no real height data. A grayscale copy of the albedo as height gives noisy, ugly borders. In those cases keep a normal lerp and break the border up with noise instead.

## When not to use it

Skip it for flat or stylized materials with no relief, for far terrain where the border is a few pixels wide, and for materials that have no real height map (a gray copy of the albedo makes noisy borders). Do not choose a plain lerp to save time: the Unity sample could not measure a cost difference between simple and height blending, so cost is not the reason. The real reasons to skip are missing height data and too many layers, because every extra layer adds texture samples.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Add height blending to the terrain or layered-material shader. Per layer you have albedo, normal, roughness and a height in the albedo alpha (0 to 1, centered near 0.5). Weights come from a splat map (RGBA = 4 layers) and sum to 1. Per pixel: s_i = height_i * heightStrength + weight_i; m = max(s_i) - window; w_i = max(s_i - m, 0); w_i /= (sum(w_i) + 1e-4). Start with heightStrength 0.5 and window 0.2, and expose both. Blend albedo, normal and roughness with the same w_i, then renormalize the normal. Add two debug views: the winning layer as a flat color, and w_i as RGB.

- **Unity:** Built-in Terrain with the Terrain Lit shader (URP and HDRP): give each Terrain Layer a Mask Map (R metallic, G occlusion, B height, A smoothness) and turn on Enable Height-based Blend on the Terrain Lit material; with it off, the per-layer Opacity as Density option appears instead. Use Channel Remapping on the mask map to stretch the height range. For custom control the Shader Graph Terrain Shaders sample (Shader Graph 17.3, Unity 6.3) has Blend Layers Alpha plus a HeightMask node and array-texture shaders that need only 6 samples for 4 layers. Painted layers: up to 8 in HDRP; URP adds a pass for each set of 4.
- **Unreal:** Landscape material: add one Landscape Layer Blend node and set each layer's Blend Type to LB Weight Blend, LB Alpha Blend or LB Height Blend; the Height input shows up on LB Height Blend layers, so wire it to the height channel of that layer's texture. If every layer is LB Height Blend, areas with no weight can render black and normals can become (0,0,0); make one layer LB Alpha Blend (Epic's example is a Soil layer) or paint a non-zero base. To blend placed meshes and road splines into the landscape, write them into a Runtime Virtual Texture with the Runtime Virtual Texture Output node instead of overlaying geometry.
- **Godot:** StandardMaterial3D has no height blending. The Terrain3D plugin (C++ GDExtension for Godot 4) does it: put height in the albedo alpha and roughness in the normal alpha of each texture set (up to 32 sets); without a height texture there is no height blending. It stores a base ID, an overlay ID and a blend value per vertex rather than a splat map, and Terrain3DMaterial.displacement_sharpness (default 0.5) softens the transition. For your own material, use a spatial shader with a Texture2DArray (sampler2DArray), vertex color or a splat texture as weights, and the formula above.

## Symptoms

- terrain texture transitions look like a blurry cross-fade
- sand fades over the rocks instead of settling between them
- grass to dirt blend looks smeared and fake
- a vertex color blend between two materials looks like a low-opacity overlay
- the border between two terrain layers is a straight soft line that ignores the stone shapes

## Mistakes to avoid

Letting a zero-weight layer win: with heightStrength 1 a layer painted at 0 can still beat a layer painted at 1 when its height is high, so pure areas show ghost patches; scale the height down (0.3 to 0.6) so a full painted weight always wins. Packing the height into the alpha of a texture format that has no alpha (BC1 or DXT1), which silently drops it; use BC7, BC3 or ASTC. Giving every material a different average height so one layer always wins; remap each height map so it spans 0 to 1 around a mid gray. Forgetting to renormalize, which leaves dark seams. Blending the heights before mipmapping and then raising the contrast to fix the distance, which shimmers; mip-averaged heights flatten and the blend falls back to a lerp, which is fine. Using more layers than the area needs: every layer is more samples.

## Check that it worked

Render the debug view that shows the winning layer as a flat color next to the normal output, and check at a sand-to-rock border that the border follows the stone shapes and not a straight soft line. Check that a pixel painted at weight 1 for one layer shows only that layer (the other three w_i must be exactly 0). Print the sum of w_i before normalizing and count pixels where it is under 0.001: it should be 0. Compare GPU time with a plain lerp on the target device; expect no measurable change when height is in the albedo alpha, and one extra sample per layer when it is a separate texture.

## Variants

Ways to blend terrain and kit layers, cheapest and oldest first. All use per-layer weights from a splat map, vertex colors or an index map.

- **Linear splat blend** (2000): Multiply each layer by its painted weight and add. Splatting paints high-resolution tiling layers with automatic alpha transitions. Cost: One multiply-add per layer.. Good: Trivial, order independent, supported everywhere.. Watch out: Every border is a smooth cross-fade; stones look evenly dusted..
- **Height blend with a window** (2013): Add each layer's height to its weight, keep layers within a small window of the top one, renormalize. Cost: A few extra math ops per layer; no extra texture sample if the height is in the albedo alpha. Unity could not measure a difference from a lerp.. Good: Natural borders where relief decides the edge; same painted data.. Watch out: Needs good height maps; a window that is too small gives noisy borders; zero-weight layers can leak if the height is not scaled down..
- **Index map with height blending** (2020s): Store two texture IDs and a blend value per grid point, interpolate the four neighbors in the shader, and apply height blending to the result. Cost: 5 to 20 lookups per pixel depending on distance; far fewer bytes than a splat map (32 layers in 36 MB on a 4k terrain, against 512 MB for splat maps).. Good: Dozens of layers cheaply, and a smaller memory footprint.. Watch out: Only two textures per vertex (more come from interpolating four neighbors); harder to paint with Photoshop-style tools; custom shader..

## In VR

Height blending is a per-pixel effect and holds up in stereo; the cost is the extra samples in both eyes. In VR the player looks at the ground up close, so keep the blend on near layers and drop parallax and extra layers first when the budget is tight.

## Sources

- [Advanced Terrain Texture Splatting](https://www.gamedeveloper.com/programming/advanced-terrain-texture-splatting) (Andrey Mishkinis, 2013). The four-line height blend this lesson is built on, shown step by step from a plain weighted sum to the version with a depth window (0.2). Short enough to read in five minutes.
- [Terrain Texture Compositing by Blending in the Frame-Buffer ("Splatting" Textures)](https://www.cbloom.com/3d/techdocs/splatting.txt) (Charles Bloom, 2000). The original description of splatting: high-resolution tiling layers painted per terrain tile with automatic transitions, and why that beats one giant texture. Gives you the vocabulary for splat maps.
- [Terrain Shaders sample: Performance Comparison](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Shader-Graph-Sample-Terrain-Performance.html) (Unity Technologies, 2026). Measured costs of 4-layer terrain shaders. Its finding is the reason to use height blending: simple and height blending differ too little to measure, while the look differs a lot.
- [Terrain Shaders sample: Layers](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Shader-Graph-Sample-Terrain-Layers.html) (Unity Technologies, 2026). Per-layer texture sample counts and the layer limits (HDRP up to 8 painted layers; URP can use more but each set of 4 costs another pass).
- [Terrain Layers](https://docs.unity3d.com/6000.0/Documentation/Manual/class-TerrainLayer.html) (Unity Technologies, 2026). The Mask Map channel layout (R metallic, G occlusion, B height, A smoothness), channel remapping, and the Enable Height-based Blend option on the Terrain Lit material.
- [Landscape Materials](https://dev.epicgames.com/documentation/en-us/unreal-engine/landscape-materials-in-unreal-engine) (Epic Games, 2026). The Landscape Layer Blend node with its Weight, Alpha and Height blend types, and the black-spot trap when every layer uses Height Blend.
- [Shader Design (Terrain3D)](https://terrain3d.readthedocs.io/en/latest/docs/shader_design.html) (Cory Petkovsek, Roope Palmroos and contributors, 2026). A Godot terrain shader explained line by line: splat maps versus an index map of two texture IDs and a blend value per vertex, with measured lookups and VRAM, and where height blending is applied.
- [Runtime Virtual Texturing](https://dev.epicgames.com/documentation/en-us/unreal-engine/runtime-virtual-texturing-in-unreal-engine) (Epic Games, 2026). How Unreal caches the shaded landscape in a virtual texture so road splines and decal-like materials can write into it, the usual answer to blending props into terrain.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/height-blending

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
