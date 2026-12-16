# Wrong brightness, color or lighting

**Check first:** Check the color space first, because it skews every other lighting setting. Then turn off one light feature at a time until the fault goes away.

Each area below can cause this. Match the closest description, then read that lesson.

## 3D graphics

- lighting looks faceted or inverted: [Normals](../../game-rendering/lessons/normals.md)

## Textures & materials

- colors look washed out or too dark; lighting looks harsh with dark midtones and blown highlights; overlapping lights make a bright ring; normal maps look wrong (imported as sRGB); colors look different from the mockup: [Gamma and linear color](../../game-textures/lessons/gamma-linear.md)
- materials look different under each light: [PBR maps](../../game-textures/lessons/pbr-maps.md)
- bumps look inverted; lighting looks wrong after baking: [Normal map](../../game-textures/lessons/normal-map.md)
- lighting on terrain is flat or faceted along the triangle grid: [Height maps](../../game-textures/lessons/height-maps.md)

## Lighting & ray tracing

- dark halos around characters against the sky or distant walls; corner darkening appears and disappears as the camera turns; sunlit surfaces look dirty: [Ambient occlusion](../../game-lighting/lessons/ambient-occlusion.md)
- reflections in puddles disappear when looking down; reflections cut off at the edge of the screen; indoor floors reflect the bright sky: [Reflections](../../game-lighting/lessons/reflections.md)
- shadowed areas are flat, uniformly dark or a single ambient color; light leaks through walls into a dark room; turning a light off leaves a glow that fades over a second: [Global illumination](../../game-lighting/lessons/global-illumination.md)
- dark lines or light leaks along mesh seams and corners; moving characters look too bright or too dark against the level: [Lightmaps (baked lighting)](../../game-lighting/lessons/lightmaps.md)
- small bright lights are lost in noise: [Path tracing](../../game-lighting/lessons/path-tracing.md)
- a light switches off but the room fades to dark over a second: [Ray tracing denoisers](../../game-lighting/lessons/denoising.md)
