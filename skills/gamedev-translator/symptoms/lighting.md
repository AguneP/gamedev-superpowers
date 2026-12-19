# Wrong brightness, color or lighting

Open this page when the symptom could come from several areas and the checks in the translator did not settle it.

**Check first:** Check the color space first, because it skews every other lighting setting. Then turn off one light feature at a time until the fault goes away.

Then match what the user sees to one line below and read that lesson. Skip areas the project does not have (no network code, no VR, no physics engine).

## 3D modeling

- bumps look inverted: [Baking normal maps](../../game-art-3d/lessons/normal-map-baking.md)

## 3D graphics

- lighting looks faceted or inverted: [Normals](../../game-rendering/lessons/normals.md)

## Textures & materials

- colors look washed out or too dark; lighting looks harsh with dark midtones and blown highlights; overlapping lights make a bright ring; normal maps look wrong (imported as sRGB); colors look different from the mockup: [Gamma and linear color](../../game-textures/lessons/gamma-linear.md)
- materials look different under each light: [PBR maps](../../game-textures/lessons/pbr-maps.md)
- bumps look inverted; lighting looks wrong after baking: [Normal map](../../game-textures/lessons/normal-map.md)
- lighting on terrain is flat or faceted along the triangle grid: [Height maps](../../game-textures/lessons/height-maps.md)

## Lighting & ray tracing

- lighting looks flat and shadows are filled with one ambient color; light leaks through walls into a dark room; turning a light off leaves a glow that fades over a second: [Global illumination](../../game-lighting/lessons/global-illumination.md)
- a window or tube light should reflect as a rectangle or a line; a bigger light changes the brightness of the whole room; emissive mesh glows but lights nothing around it: [Area lights and light shapes](../../game-lighting/lessons/area-lights.md)
- the sun is far too bright or the room lamps are invisible; lights imported from another tool have the wrong brightness: [Physical light units, color temperature and exposure](../../game-lighting/lessons/light-units.md)
- dark lines or light leaks along mesh seams and corners; moving characters look too bright or too dark against the level: [Lightmaps (baked lighting)](../../game-lighting/lessons/lightmaps.md)
- dark halos around characters against the sky or distant walls; corner darkening appears and disappears as the camera turns; sunlit surfaces look dirty: [Ambient occlusion](../../game-lighting/lessons/ambient-occlusion.md)
- reflections in puddles disappear when looking down; reflections cut off at the edge of the screen; indoor floors reflect the bright sky: [Reflections](../../game-lighting/lessons/reflections.md)
- indoor lighting looks flat and dull even with several lights; interiors glow with outdoor sky light; bright sparkles in rough reflections when the sky has a sun; the sun makes everything too bright because it is counted twice: [Image-based lighting](../../game-lighting/lessons/image-based-lighting.md)
- bright lamps disappear or flicker in dense areas when the camera turns: [Clustered shading](../../game-lighting/lessons/clustered-shading.md)
- small bright lights are lost in noise: [Path tracing](../../game-lighting/lessons/path-tracing.md)
- reservoir reuse changes brightness: [ReSTIR for many lights](../../game-lighting/lessons/restir.md)
- a light switches off but the room fades to dark over a second: [Ray tracing denoisers](../../game-lighting/lessons/denoising.md)

## Retro hardware tricks

- gradients show visible bands in fog, sky or dark scenes: [Dithering: ordered, error diffusion and blue noise](../../game-retro/lessons/ordered-dithering.md)

## Shaders & post-processing

- the UI glows or has grain on it: [The post-processing stack](../../game-shaders/lessons/post-stack.md)
- bright lights and the sun do not glow; bloom makes the whole image washed out or foggy; bright pixels flicker or sparkle with bloom on; lights look the same brightness as white walls: [HDR rendering and bloom](../../game-shaders/lessons/hdr-bloom.md)
- bright areas are blown out to flat white; the image looks washed out and gray; bright blue or red lights change color when they get brighter; the scene is too dark or too bright when the player walks from inside to outside: [Tone mapping and exposure](../../game-shaders/lessons/tone-mapping.md)
- lut makes dark areas band: [Color grading with LUTs](../../game-shaders/lessons/color-grading.md)
- sharpening makes bright and dark rims around edges: [Sharpening after TAA](../../game-shaders/lessons/contrast-adaptive-sharpening.md)
- banding in dark gradients: [Lens effects: chromatic aberration, vignette and grain](../../game-shaders/lessons/lens-effects.md)
- bokeh highlights are dull grey instead of bright discs: [Depth of field and bokeh](../../game-shaders/lessons/depth-of-field.md)
- reflections disappear when looking down; reflections cut off at the screen edge; black holes in floor reflections; reflections stretch into vertical streaks: [Screen-space reflections](../../game-shaders/lessons/screen-space-reflections.md)

## Materials & surfaces

- wet surfaces look like plastic or are too dark everywhere, even on metal: [Weathering: wear, dirt, wetness and snow](../../game-materials/lessons/weathering-masks.md)
- the terrain shows a grid of bright and dark blobs: [Hiding texture tiling](../../game-materials/lessons/anti-tiling.md)
- ears and fingers do not glow when lit from behind; bright halo around a character's silhouette or ears after the skin blur: [Subsurface scattering and translucency](../../game-materials/lessons/subsurface-scattering.md)
- rough metal looks dark and muddy next to polished metal: [Microfacet BRDF: GGX, Fresnel and energy](../../game-materials/lessons/microfacet-brdf.md)
- rough metal looks darker than polished metal; roughness slider on a metal also changes its brightness; rough gold or copper looks pale after I fixed the darkening: [Multiple-scattering energy compensation](../../game-materials/lessons/multiscatter-energy.md)
- velvet or cloth looks like hard plastic with no glow at the edges; adding a coat or sheen layer makes the material brighter than the original: [Clear coat, sheen, anisotropy and thin film](../../game-materials/lessons/material-lobes.md)

## Environment rendering

- i want a planet seen from space with a glowing atmosphere: [Sky and atmospheric scattering](../../game-environment/lessons/atmospheric-scattering.md)
- clouds look like smoke or cotton wool, dark in the middle: [Volumetric clouds](../../game-environment/lessons/volumetric-clouds.md)
