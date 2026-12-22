# Toon and cel shading

Also called: cel shading, NPR, non-photorealistic rendering, anime shading, ramp texture, toon ramp, celshade, stylized shading, Toon BSDF, diffuse_toon, posterize, banded lighting.

Turn smooth light into a few flat, drawn-looking tones. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/toon-shading/

## Symptoms

- i want my 3d game to look like a hand-drawn cartoon or anime
- toon shadow edges are jagged or noisy on a character's face
- the shadow color looks dirty or muddy
- toon bands shimmer when the light moves
- a toon look fights with bloom and realistic lighting

## Use it when

Use it for stylized 2D-look 3D games: anime, comic and cartoon styles, cel-shaded characters, and any game that wants strong readability and flat color. It is also cheap, because it replaces PBR lighting with a few comparisons, which helps on mobile and VR. It works best when characters and props are modeled with clean silhouettes and when you can invest in the art control: hand-adjusted normals, per-material ramps and shadow thresholds. Do not use it as a quick filter on a realistic PBR scene; the bands will fight with texture detail, global illumination and bloom, and the result looks cheap. If you only want a softer, painted look, a low-contrast ramp with a gentle edge is easier to get right than hard bands.

## Not when

Do not apply toon shading as a post filter on a photoreal PBR scene; textures, GI and bloom will fight it. Do not hard-code bands on raw low-poly normals if the character has a face; you will fight noisy shadow shapes forever. If you only want a softer painted look, use a low-contrast ramp texture with a gentle edge instead of two hard bands. If you do not have art time to author normals and shadow thresholds, restrict the style to props and simple characters.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Normals: ragged shadows on a face come from the mesh, not from the threshold.
- Threshold and bias: where the shadow falls, per material or per vertex.
- Edge width: jagged against blurry.
- Shadow tint: dirty against vivid.
- Cast shadows and ambient light: soft gray ones break the flat look.
- Texture detail: busy textures fight the bands.
- Tone curve and bloom: they change the flat colors you picked.
- Light direction: a light per character often fixes a face at once.

## Shipping bar

What a shipped version does that a first working version leaves out: Guilty Gear Xrd steps N dot L at a threshold that artists offset per vertex, lights each character with its own light vector (animated in cutscenes), hand-edits vertex normals on every major feature, and gets the shadow color from a second tint texture multiplied over the base color, so skin shades toward red. Its characters average about 40,000 triangles with detail modeled in geometry.

Signs of the first-try version, to look for in a render or a run:
- Blotchy or jagged shadow shapes on a face, coming from automatically computed normals
- Every shadow is the base color times the same gray
- Shadow or line detail painted in textures turns into pixel stairs in a close-up

From [GuiltyGear Xrd's Art Style: The X Factor Between 2D and 3D](https://www.youtube.com/watch?v=yhGjCzxJV3E).

## Targets and checks

Render a debug view of N dot L as grayscale next to the toon result and check that the band edge lies where ndl crosses your threshold. Count distinct luminance levels in the lit result of a sphere: with two bands plus a specular blob and rim you should see about 4 distinct tones and no gradient pixels except in an edge at most 2 pixels wide. Rotate the light through 360 degrees over 120 frames and count pixels that flip band per frame: it should be smooth, with no flicker. Zoom to 800 percent on a band edge to confirm there is no stair-stepping. On a mid-gray material check that the darkest shadow channel stays above about 0.05, so shadows are tinted, not black. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Write a toon surface shader. Compute ndl = dot(N, L) * 0.5 + 0.5 with a main light direction. Shade with a two-band step: shade = smoothstep(0.5 - w, 0.5 + w, ndl + shadowBias) where w = fwidth(ndl) for clean anti-aliased edges. Mix a shadow tint (albedo times a cool color, start with (0.6, 0.6, 0.85), never black) with the lit albedo. Threshold the received cast shadow around 0.5 and take the darker of the two. Add a hard specular blob (smoothstep on dot(N, H), threshold about 0.98, width from its own fwidth), a rim term (1 - dot(N, V) over 0.65, masked by ndl) and an optional ramp texture (Clamp, no mipmaps) selected by a toggle. Read a vertex-color channel as per-vertex shadow bias. Debug views: raw ndl grayscale, band count, and shadow bias.

- **Unity:** Shader Graph in URP or HDRP: use the Main Light Direction node, a Dot Product with the normal, a Step, Smoothstep or Posterize node or a ramp via Sample Texture 2D, and for shadows and extra lights a Custom Function node calling GetMainLight (URP) or the custom lighting sample sub graphs (a LightToon core model that posterizes lighting). The Unity Toon Shader package (com.unity.toonshader) supports Built-in, URP and HDRP and is a quick start. Keep lit shading inside the render pipeline's lighting, or use an unlit graph with your own shadow sampling.
- **Unreal:** Unreal 5.8 adds experimental Substrate toon shading: a Substrate Toon BSDF node with a Toon Profile asset, lit by all light types. It needs the Blendable GBuffer mode of Substrate. Otherwise use an Unlit material that computes N dot L against a light vector fed through a Material Parameter Collection, with a point-filtered, clamped ramp texture; this loses engine shadows, which you can restore by thresholding a shadow term. A Post Process Material can quantize the lit image but cannot re-light it, so it is the weaker choice.
- **Godot:** Spatial shader: render_mode diffuse_toon, specular_toon; or Standard Material 3D with Diffuse Mode and Specular Mode set to Toon (a hard cut whose smoothing follows roughness). For a ramp write a light() function: compute the ramp coordinate from NORMAL and LIGHT, then add to DIFFUSE_LIGHT and SPECULAR_LIGHT per light; it runs once per light per pixel.

## Traps

Using black or a darker copy as the shadow color, which looks dirty; tint toward blue or purple and keep the saturation. A fixed smoothstep width, so the edge is jagged up close and blurry far away; use fwidth. Ramp textures with mipmaps or Repeat wrapping, so the ends bleed into each other. Shading from raw low-poly normals and getting noisy shadow shapes on faces; edit or transfer smooth normals, or paint a shadow bias. Ignoring cast shadows, which stay soft and gray inside a flat-tone scene. Letting tone mapping or bloom change the flat colors you chose.

## Variants

Ways to turn a lighting value into a stylized tone, simplest first.

- **Warm-cool shading** (1998): Replace dark-to-light with a shift from a cool tone to a warm tone, with edge lines on top. Cost: A dot product and a mix.. Good: Shows shape without losing color in shadow; good for technical drawings.. Watch out: Not a flat cel look by itself..
- **Ramp texture cel shading** (2000): Use N dot L as the coordinate into a small 1D texture of two or three painted tones. Cost: One texture read.. Good: Artists change the look by repainting a texture; easy to author per material.. Watch out: Needs clamped, mip-free sampling; bands follow raw normals..
- **Artist-controlled toon lighting** (2014): Take control of lighting, shadow thresholds and shadow shapes from artists with hand-edited inputs rather than relying on physical normals. Cost: Cheap to run, costly in art time.. Good: Matches hand-drawn frames closely, even with an animated 3D face.. Watch out: Every character needs tuned data; no automatic result..

## In VR

Flat tones are cheap and read well on small, high-density headset panels, so toon is a good fit for standalone headsets. Compute the rim light from each eye's own view vector, never the head center, or the rim differs between eyes. Without textured detail the depth cues shrink, so keep real shadows and good outlines.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [GuiltyGear Xrd's Art Style: The X Factor Between 2D and 3D](https://www.youtube.com/watch?v=yhGjCzxJV3E) (Junya Christopher Motomura (Arc System Works), 2015). How a 3D game was made to look hand-drawn: artist control over lighting and shadow shapes, no reliance on normal maps, outlines and limited animation. The GDC Vault listing is gdcvault.com/play/1022031.
- [Guilty Gear Xrd: the 3D that looks like 2D (GDC 2015 coverage)](https://game.watch.impress.co.jp/docs/news/20150307_691725.html) (Game Watch Japan, 2015). Japanese report on the talk: no normal-map shading, keyframe-only animation, and separate, hand-tuned lighting so faces stay clean. A readable check on what the talk claims.
- [A non-photorealistic lighting model for automatic technical illustration](https://doi.org/10.1145/280814.280950) (Amy Gooch, Bruce Gooch, Peter Shirley, Elaine Cohen, 1998). Shading with a warm-to-cool tone shift instead of dark and light, plus edge lines. The idea behind tinted, not-black shadow colors.
- [Stylized rendering techniques for scalable real-time 3D animation](https://doi.org/10.1145/340916.340918) (Adam Lake, Carl Marshall, Mark Harris, Marc Blackstein, 2000). Early real-time cel shading with a 1D lighting ramp and pencil-sketch variants, with notes on how to make them run on hardware.
- [Toon Shader](https://roystan.net/articles/toon-shader/) (Roystan, 2018). A step-by-step Unity (Built-in pipeline) toon shader: two-band light, specular, rim, and receiving shadows. Easy to port to Shader Graph or another engine.
- [Unity Toon Shader (UTS)](https://github.com/Unity-Technologies/com.unity.toonshader) (Unity Technologies Japan, 2024). A maintained Unity package for anime-style shading on Built-in, URP and HDRP, useful to compare with your own and as a working reference for hard shadows and rim.
- [Spatial shader reference](https://docs.godotengine.org/en/stable/tutorials/shaders/shader_reference/spatial_shader.html) (Godot Engine contributors, 2025). render_mode diffuse_toon and specular_toon, and the light() function whose LIGHT, ATTENUATION, DIFFUSE_LIGHT and SPECULAR_LIGHT you override to write your own ramp.
- [Get Main Light Direction node](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.5/manual/Main-Light-Direction-Node.html) (Unity Technologies, 2025). The Shader Graph node that returns the world-space direction of the main light, the input for N dot L in a custom toon graph.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Ch. 15 Non-Photorealistic Rendering). A survey of toon shading, outlines and stylization with the math behind each.

Shipped games:

- **Guilty Gear Xrd**: The artists edited the direction of the normals and used a vertex color channel to move the shadow threshold. Follow the edge of a cheek shadow as the head turns to see why both controls matter. [GuiltyGear Xrd’s Art Style: The X Factor Between 2D and 3D](https://media.gdcvault.com/gdc2015/presentations/Motomura_Junya_GuiltyGearXrd.pdf)
