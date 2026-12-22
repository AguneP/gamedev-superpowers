# Color grading with LUTs

Also called: LUT, lookup table, 3D LUT, color correction, Lift Gamma Gain, Color Lookup, split toning, color wheels, look development, film look, colour grading, LUT texture.

Set the mood of the whole image with one small 3D texture. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/color-grading/

## Symptoms

- i want a cold teal look or a warm look for one level without changing every material
- colors change when i apply a lut
- lut makes dark areas band
- different areas need different color moods
- my artist wants to grade the game in photoshop

## Use it when

Use LUT grading for the final look of a game or a level: a hostile red area, a cold laboratory, a warm memory, a damage or underwater state. It keeps the look in one small texture that a colorist or art lead can author in a photo editor, and costs a single texture read per pixel, which is fine on mobile and VR. Use several LUTs when areas differ, by blending between them over a trigger volume or over time. Do not use a LUT to fix wrong exposure or a poor tone mapper; set those first. For one simple change such as a global saturation or contrast tweak, the engine's adjustment sliders are easier and cheaper to maintain. Never grade so hard that gameplay colors (team colors, pickups, hazards) are no longer distinguishable.

## Not when

Do not use a LUT to patch exposure, a wrong tone mapper or mismatched light colors; fix those upstream. If you only need global saturation, contrast or a tint, use the engine's adjustment sliders instead of maintaining a LUT. Do not grade gameplay colors out of existence: team colors, pickups and hazards must stay distinct. Offer a strength slider or an off switch for accessibility.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Exposure and tone curve: change these first; every LUT is painted on top of them.
- Light and fog color: often the better way to make one place feel cold.
- Lookup space: encoded values for a painted LUT, log for an HDR one.
- LUT size and bit depth: banding in the darks.
- Import settings: compression, sRGB flag and mipmaps bend every color.
- Blend weight between areas: how sudden the mood change is.
- Sliders: saturation or contrast alone need no texture.

## Shipping bar

What a shipped version does that a first working version leaves out: Grades are authored in a standard grading tool on the HDR image and stored as a 33-point 3D lookup table in a perceptual HDR encoding with 10 bits, sampled before the display mapping, so one grade serves SDR and HDR screens.

Signs of the first-try version, to look for in a render or a run:
- Banding or hue shifts in gradients after grading
- Highlights clip at white because the table only takes values up to one
- SDR and HDR outputs need separate grades
- Effects change hue when the tone mapper changes

From [High Dynamic Range Color Grading and Display in Frostbite](https://www.slideshare.net/DICEStudio/high-dynamic-range-color-grading-and-display-in-frostbite).

## Targets and checks

Feed a neutral LUT through the pipeline and compare the output with the input on a gradient and a gray ramp: the maximum difference per channel should be at most 1 of 255 (one 8-bit level). Then grade one screenshot in the photo editor, bake the same change into the LUT and compare the game with the edited screenshot: they should agree within 2 of 255, also in the darks. Render a dark ramp from 0 to 0.1 through the real LUT and count distinct output levels; a 16-point LUT or an 8-bit LUT on HDR input shows steps that a 32-point LUT does not. Compare screenshots with intensity 0 against the ungraded baseline and they must be identical. Confirm the LUT texture import settings (sRGB off, no compression, no mipmaps, clamp) by re-running the neutral test after every reimport. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Add a LUT grading step. Load a 32x32x32 LUT stored as a 1024x32 strip (neutral version exported from the engine; linear filtering, clamp, no mipmaps, no compression, sRGB off). In the shader clamp the color to 0 to 1, pick the blue slice, read the two neighboring slices at the red and green position (offset by half a texel so you sample texel centers), and mix them by the fractional slice. Apply it after tone mapping and after the sRGB encode, because the LUT is painted on an sRGB screenshot; if the render target encodes on write, decode again after the lookup. Expose an intensity that mixes ungraded and graded color. Add a debug that outputs the neutral LUT as an input and shows the maximum difference from the input, and a split screen with and without grading.

- **Unity:** URP: add Color Lookup to a Volume (Lookup Texture, Contribution), which does the sRGB conversion itself, plus Color Adjustments, Lift Gamma Gain, Shadows Midtones Highlights, Split Toning and Color Curves for slider grading. In the URP Asset, Grading Mode High Dynamic Range grades before tonemapping and Low Dynamic Range after; LUT Size defaults to 32. Import LUT strips with sRGB off, no compression and mipmaps off, and test with the neutral LUT. HDRP: Tonemapping Mode External takes a log-encoded Lookup Texture (a CUBE exported from Photoshop with a 32-point grid) plus Contribution. Per-area grading: put overrides in local Volumes with Blend Distance, Weight and Priority.
- **Unreal:** Post Process Volume > Color Grading has Global, Shadows, Midtones and Highlights wheels (scene-referred, before tone mapping). Under Misc, Color Grading LUT takes a 16x16x16 LUT unwrapped to 256x16 (start from the neutral RGBTable16x1.png in Epic's example) and Color Grading LUT Intensity scales it. The LUT runs in LDR on the final sRGB image, after tone mapping, and does not carry over to HDR displays. For per-area looks use Post Process Volumes with Priority, Blend Radius, Blend Weight and Infinite Extent (Unbound).
- **Godot:** WorldEnvironment > Environment > Adjustments: adjustment_enabled, adjustment_brightness, adjustment_contrast, adjustment_saturation (all 1.0) and adjustment_color_correction, which takes a Texture2D, a Texture3D or a GradientTexture1D in the standard dynamic range. They apply after tonemapping, and the color correction reads sRGB-encoded values. Import a 3D LUT as Texture3D with the horizontal and vertical slice counts set. There is no volume blending: one WorldEnvironment per scene, a Camera3D Environment overrides it, so blend areas by tweening Environment properties from script.

## Traps

Importing the LUT as sRGB or with compression, so the neutral LUT no longer returns the input; test with the neutral LUT first. Reading a LUT painted on a screenshot with linear values, which lifts the shadows far too much; a neutral LUT hides it. Sampling at texel corners instead of centers, which shifts colors by half a texel. Relying on bilinear filtering of the 2D strip across slice borders instead of blending the two blue slices by hand. Authoring the LUT on a screenshot taken with another tone mapper or exposure than the game uses, then changing the tone mapper. Using a small 8-bit LUT on HDR values, which bands in the darks. Applying the grade twice, once in the engine and once in a UI composite.

## Variants

Where in the chain the grade is applied changes what it can do.

- **Slider grading before the tone mapper** (2012): Lift, gamma, gain, contrast and saturation applied to scene-referred linear color. Cost: A few multiplies per pixel.. Good: Works on HDR values, easy to animate and to tune in the editor.. Watch out: Hard to match a look from a photo editor..
- **8-bit 3D LUT after tone mapping** (2005): Grade the final display image with a small 3D cube authored in a photo editor. Cost: One 3D texture read.. Good: Simple, artist-friendly, cheap everywhere.. Watch out: Display-referred only; bands in darks; may not apply on HDR displays..
- **HDR LUT with a perceptual or log encoding** (2017): Encode scene colors with a log or PQ curve, look up a 33-point cube in 10-bit precision, then tone map for the display. Cost: One 3D texture read plus an encode.. Good: Works across SDR and HDR displays and keeps precision in the darks.. Watch out: More pipeline complexity; LUTs must be authored in the matching space..

## In VR

A LUT is one texture read per pixel and is fine on standalone headsets. Apply the same LUT to both eyes at the same point of the chain. Heavy vignette-like grading and crushed blacks look worse in a headset, where lenses already darken the edges; keep the grade moderate and test with the headset's real display.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Lookup Table (LUT), 3D Game Shaders For Beginners](https://lettier.github.io/3d-game-shaders-for-beginners/lookup-table.html) (David Lettier, 2019). The whole workflow with pictures: a neutral strip, a graded screenshot and the shader that reads the result. Its shader uses 16 points per side.
- [Using Lookup Tables to Accelerate Color Transformations (GPU Gems 2, ch. 24)](https://developer.nvidia.com/gpugems/gpugems2/part-iii-high-quality-rendering/chapter-24-using-lookup-tables-accelerate-color) (Jeremy Selan, 2005). Why a 3D LUT with hardware trilinear filtering turns any color transform into one lookup, typical sizes around 32 points per side, and a 1D shaper to spread precision for HDR values.
- [High Dynamic Range Color Grading and Display in Frostbite](https://www.slideshare.net/DICEStudio/high-dynamic-range-color-grading-and-display-in-frostbite) (Alex Fry (DICE), 2017). How a shipped engine moved grading to HDR: a 33x33x33 LUT with a perceptual (PQ) input encoding in a 10-bit format, instead of an 8-bit LUT applied after tone mapping.
- [Cinematic Color: From Your Monitor to the Big Screen](https://cinematiccolor.org/) (Jeremy Selan, 2012). The film-industry explanation of scene-referred color, log encodings and LUTs that the game techniques descend from. Read it for the vocabulary colorists use.
- [ACEScct: A Quasi-Logarithmic Encoding of ACES Data for use within Color Grading Systems](https://docs.acescentral.com/encodings/acescct/) (Academy Color Encoding System, 2016). The log encoding that colorists grade in because it makes lift, gamma and gain behave like they do on film. Includes the exact transfer function constants.
- [Using Look-up Tables for Color Grading](https://dev.epicgames.com/documentation/en-us/unreal-engine/using-lookup-tables-for-color-grading-in-unreal-engine) (Epic Games, 2025). A 16x16x16 neutral LUT unwrapped to 256x16, the Color Grading LUT property on a Post Process Volume, and the warning that LUT corrections do not carry over to HDR displays.
- [Color Grading and the Filmic Tonemapper](https://dev.epicgames.com/documentation/en-us/unreal-engine/color-grading-and-the-filmic-tonemapper-in-unreal-engine) (Epic Games, 2025). The slider-based alternative: Global, Shadows, Midtones and Highlights grading in scene-referred linear space, before the tone mapper.
- [Color Lookup override reference for URP](https://docs.unity.com/en-us/engine/6000.0/manual/post-processing-and-full-screen-effects/urp/effect-list/color-lookup) (Unity Technologies, 2025). The Lookup Texture and Contribution properties in Unity 6 URP.
- [Create an LUT in Adobe Photoshop (HDRP)](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.0/manual/LUT-Authoring-Photoshop.html) (Unity Technologies, 2025). A concrete authoring workflow: export a log-encoded neutral image, grade it in Photoshop, export a 32-point CUBE file, and use it in the External tonemapping mode.
- [Environment and post-processing](https://docs.godotengine.org/en/stable/tutorials/3d/environment_and_post_processing.html) (Godot Engine contributors, 2025). Godot's Adjustments (brightness, contrast, saturation) and Color Correction with a 1D or 3D LUT applied after tonemapping, and how to import a 3D LUT texture.

Shipped games:

- **Day of Defeat: Source**: Valve remapped the scene colors through a volume texture, then added film grain. The same scene could lose saturation during spectator mode without a second set of textures. [Shading in Valve’s Source Engine, §8.6 Color Correction](https://cdn.fastly.steamstatic.com/apps/valve/2006/SIGGRAPH06_Course_ShadingInValvesSourceEngine.pdf#page=12)
