# Signed distance fields

Also called: SDF, distance field, SDF fonts, TextMesh Pro SDF, MSDF, multichannel signed distance field, Valve SDF text, distance field text, mesh distance fields, Generate Mesh Distance Fields, distance field shadows.

A signed distance field (SDF) stores, at each sample, the distance to the nearest edge of a shape, negative inside and positive outside (or the reverse). Because distance varies smoothly, bilinear filtering of a small SDF texture reconstructs a sharp edge at any magnification: threshold at 0.5 and the shape stays crisp. Chris Green (Valve, 2007) showed this with text and decals stored in 64x64 and 128x128 textures, plus nearly free outlines, glows, soft edges and drop shadows by reading other distance values. Plain SDFs round off sharp corners; multi-channel SDFs (msdf, Chlumský 2015) store three distance channels and take the median to keep corners. Beyond textures, SDFs describe 3D shapes as functions that can be ray-marched (sphere tracing, Hart 1996; Inigo Quilez's shape and blending formulas), and engines bake mesh distance fields for soft shadows, AO and GI (Unreal's Mesh Distance Fields, Godot's SDFGI). TextMeshPro, Godot fonts and many UI systems render text this way.

**Read first** [Improved Alpha-Tested Magnification for Vector Textures and Special Effects](https://cdn.fastly.steamstatic.com/apps/valve/2007/SIGGRAPH2007_AlphaTestedMagnification.pdf) by Chris Green. Store a distance field in a low-res texture's alpha and alpha-test it at 0.5: sharp text and decals from a 64x64 or 128x128 texture, plus soft edges, outlines, glows and drop shadows from the same data.

## When to use it

Text, icons and decals that must stay sharp under zoom, rotation or perspective (world-space UI, VR menus, scalable HUDs); cheap outlines and glows; procedural shapes in shaders; ray-marched effects; and soft shadows or AO from baked mesh distance fields. Not ideal for detailed photos or very thin features smaller than a texel of the field.

## When not to use it

Don't use SDFs for photographic or highly detailed images, for features thinner than one texel of the field, or when fixed-size HUD text at a single resolution works as a plain bitmap font. Don't generate your own when TextMesh Pro, Godot's MSDF font import or UI Toolkit already do it. A single-channel SDF rounds sharp corners, so use MSDF for square icons and angular type. Skip mesh distance fields if you don't need the soft shadows or AO they feed: they cost memory and build time.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Render UI text and icons with multi-channel SDF atlases: generate MSDF glyphs offline (e.g. msdfgen, 32-48 px per em, distance range 4-8 px), pack an atlas with padding equal to the range, and in the shader compute sd = median(r, g, b) - 0.5, screenPxRange = range * (screen size of one atlas texel), alpha = clamp(sd * screenPxRange + 0.5, 0, 1). Support outline (second threshold), soft shadow (offset sample) and glow as material parameters. Fall back to single-channel SDF for effects that need true distance far from the edge.

- **Unity:** TextMesh Pro (and UI Toolkit text) use SDF font atlases; set atlas size and padding on the font asset and tune outline and softness in the material. For custom shapes write an SDF in Shader Graph or HLSL.
- **Unreal:** Enable Generate Mesh Distance Fields for distance field shadows and AO, and use the DistanceToNearestSurface material node for effects. Material functions can draw 2D SDF shapes for UI.
- **Godot:** Fonts can be imported with Multichannel Signed Distance Field enabled for crisp scalable text. SDFGI builds a scene distance field for GI, and custom SDF shapes are easy in a canvas or spatial shader.

## Symptoms

- text looks blurry or blocky when the camera gets close
- rounded corners on letters and icons that should be sharp
- outlines that are cut off or uneven
- shimmering text edges on world-space UI as it moves
- neighboring glyphs leak into each other as faint lines

## Mistakes to avoid

Generating the field with too small a distance range, so outlines and shadows clip or the edge aliases when minified. Too little atlas padding, so neighboring glyphs bleed into each other. Using a fixed smoothstep width instead of fwidth, giving blurry text when small and jaggy text when large. Expecting a single-channel SDF to keep sharp corners. Compressing SDF textures with block formats that add error right at the 0.5 edge.

## Check that it worked

Render the same glyph or icon at 8 px, 32 px and 512 px on screen, rotated, and in perspective, and compare each with a vector reference render: edges should stay crisp and, for MSDF, corners sharp. Draw all glyphs with the widest outline and glow you use and check the effect does not clip (the distance range is large enough) and neighbours do not bleed (padding is enough). Check the shader uses fwidth or screen pixel range rather than a fixed smoothstep width. Compare atlas memory against a bitmap alternative, and confirm the atlas is not block-compressed in a way that adds error at the 0.5 edge.

## In VR

VR text is viewed at changing distances and angles, with the headset's lenses magnifying it, so bitmap fonts blur or shimmer quickly. SDF or MSDF text keeps edges sharp with one small atlas, which also saves memory on standalone headsets like Quest. Use fwidth-based edges to limit shimmer, and keep text in world space large enough to read on every headset, including PC VR and PSVR2.

## Sources

- [Improved Alpha-Tested Magnification for Vector Textures and Special Effects](https://cdn.fastly.steamstatic.com/apps/valve/2007/SIGGRAPH2007_AlphaTestedMagnification.pdf) (Chris Green, 2007). Store a distance field in a low-res texture's alpha and alpha-test it at 0.5: sharp text and decals from a 64x64 or 128x128 texture, plus soft edges, outlines, glows and drop shadows from the same data.
- [Sphere tracing: a geometric method for the antialiased ray tracing of implicit surfaces](https://doi.org/10.1007/s003710050084) (John C. Hart, 1996). Ray marching by distance: step along a ray by the distance-field value, which can never overshoot a surface. The basis of SDF ray marching in shaders.
- [Adaptively sampled distance fields](https://doi.org/10.1145/344779.344899) (Sarah F. Frisken, Ronald N. Perry, Alyn P. Rockwood, Thouis R. Jones, 2000). Distance fields sampled more densely only where detail needs it, so sharp features do not cost a uniformly fine grid.
- [Shape Decomposition for Multi-channel Distance Fields](https://github.com/Chlumsky/msdfgen/files/3050967/thesis.pdf) (Viktor Chlumský, 2015). The multi-channel SDF method behind msdfgen: three distance channels and a median keep sharp corners that single-channel SDFs round off.
- [Distance functions](https://iquilezles.org/articles/distfunctions/) (Inigo Quilez, 2011). The standard reference list of SDFs for 3D primitives plus union, subtraction, smooth blending and repetition operators used for ray-marched scenes.
- [About SDF fonts](https://docs.unity3d.com/Packages/com.unity.ugui@2.0/manual/TextMeshPro/FontAssetsSDF.html) (Unity Technologies, 2024). How TextMesh Pro font assets store contour distance as grayscale gradients so text stays crisp when scaled and supports outlines and shadows.
- [Mesh Distance Fields in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/mesh-distance-fields-in-unreal-engine) (Epic Games, 2025). Baked per-mesh distance fields used for dynamic soft shadows and ambient occlusion by tracing against distance instead of triangles.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/signed-distance-fields

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
