# Gamma and linear color

Also called: sRGB, linear color space, gamma correction, linear workflow, gamma 2.2, color space, washed out lighting, dark midtones, sRGB texture, gamma space, blending too dark.

Image files and screens store color in sRGB, which spends more of its values on dark tones because eyes are more sensitive there. A stored value of 128 is not half the light of 255, it is about a fifth. If lighting, blending and gradients are computed on those stored values, two lights add up too dark at the middle and too bright where they overlap, and blending and mipmaps darken edges. A linear workflow converts color textures from sRGB to linear when they are read, does all lighting in linear values, and converts back to sRGB only for the display. Data textures such as normal, roughness and masks are already linear and must not be converted.

**Read first** [Linear-Space Lighting (i.e. Gamma)](http://filmicworlds.com/blog/linear-space-lighting-i-e-gamma/) by John Hable. The clearest explanation of why lighting must happen in linear space, with side-by-side images.

## When to use it

Always for 3D rendering. Gamma-space workflows only survive on very old hardware or in purely 2D games that never light anything.

## When not to use it

Do not switch a 2D-only or unlit project to a linear workflow just because 3D projects do it: a game that never lights anything and only draws sprites can stay in gamma space. Some old targets cannot do linear (very old mobile OpenGL ES or WebGL 1); there, stay in gamma and compensate. Do not change the color space mid-project without retuning, because every color changes. If the image looks too dark or too bright, check texture sRGB flags and double conversions before touching lights.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Use the engine's linear color space; mark albedo, emissive and UI color textures as sRGB and every data texture (normal, roughness, metallic, AO, masks, flow) as linear; light, blend and filter in linear; output through tonemapping and the sRGB transfer once at the end; and pick colors in the color picker's sRGB but feed them to shaders as linear.

- **Unity:** Player Settings → Color Space = Linear; texture import 'sRGB (Color Texture)' on for color, off for data.
- **Unreal:** Linear by default; texture sRGB checkbox (off for masks, normal maps use the Normalmap compression).
- **Godot:** Linear lighting by default in 3D; import flags for sRGB vs normal/roughness maps.

## Symptoms

- colors look washed out or too dark
- lighting looks harsh with dark midtones and blown highlights
- overlapping lights make a bright ring
- normal maps look wrong (imported as sRGB)
- colors look different from the mockup

## Mistakes to avoid

Normal maps or masks imported as sRGB. Converting twice (texture flagged sRGB and a manual pow(2.2) in the shader). Blending UI in linear and then tweaking colors by eye to compensate. Comparing colors between a gamma-space mockup and a linear engine.

## Check that it worked

Blend test: draw a 50% white over black with a linear pipeline and assert the output pixel is about 188 in sRGB (128 would mean gamma-space blending). Round trip test: draw a mid-gray unlit texture and assert the output pixel equals the source within 1; a different value means a double conversion. Script a list of all textures and assert that those named normal, ORM, mask, roughness or metallic have sRGB off and all color textures have it on. Compare two overlapping lights in a screenshot: the overlap should be brighter but not blown out.

## In VR

Same rules; on Quest make sure the eye buffers use an sRGB format so the compositor does not apply the curve twice.

## Shipped games

- **INSIDE**: A small team got a filmic look in Unity with temporal AA, dithering against banding, and careful fog and lighting tricks. [Low Complexity, High Fidelity - INSIDE Rendering](https://www.gdcvault.com/play/1023002/Low-Complexity-High-Fidelity-INSIDE)

## Sources

- [Linear-Space Lighting (i.e. Gamma)](http://filmicworlds.com/blog/linear-space-lighting-i-e-gamma/) (John Hable, 2010). The clearest explanation of why lighting must happen in linear space, with side-by-side images.
- [The Importance of Being Linear](https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-24-importance-being-linear) (Larry Gritz, Eugene d'Eon, 2007). Where gamma errors creep into a renderer (textures, lighting, mipmaps, blending) and how to fix each.
- [Linear or gamma workflow](https://docs.unity3d.com/Manual/LinearLighting.html) (Unity, 2024). Color space setting, sRGB texture flags and what changes when switching.
- [Gamma Correction](https://learnopengl.com/Advanced-Lighting/Gamma-Correction) (Joey de Vries, 2016). sRGB textures and framebuffers in practice.
- [HDR in Valve's Source Engine (slides)](https://cdn.fastly.steamstatic.com/apps/valve/2006/SIGGRAPH06_Course_HDRInValvesSourceEngine_Slides.pdf) (Gary McTaggart, 2006). How HDR shipped in Lost Coast on 2004-era GPUs: tone mapping, auto-exposure from a luminance histogram, and the compromises taken.
- [Foundations of Game Engine Development, Volume 2: Rendering](https://foundationsofgameenginedev.com/) (Eric Lengyel, 2019, §5.2 Color Science; §5.3 Gamma Correction). What sRGB encoding is and where to convert so lighting math stays linear.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/gamma-linear

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
