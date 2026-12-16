# Blur, smearing and ghosting

**Check first:** Is it one texture, the interface, or the whole image? One texture points to import settings. The whole image points to resolution, anti-aliasing or upscaling, above all if it only shows in motion.

Each area below can cause this. Match the closest description, then read that lesson.

## 3D modeling

- texture is stretched or blurry on some faces: [UV mapping](../../game-art-3d/lessons/uv-mapping.md)

## 3D graphics

- image is blurry or ghosts behind moving objects: [Anti-aliasing](../../game-rendering/lessons/anti-aliasing.md)
- blocky, jagged shadow edges: [Shadow maps](../../game-rendering/lessons/shadow-maps.md)

## Textures & materials

- pixel art looks blurry; textures look blocky up close; floors smear at grazing angles: [Texture filtering](../../game-textures/lessons/texture-filtering.md)
- UI looks blurry (mips on by mistake): [Mipmaps](../../game-textures/lessons/mipmaps.md)
- text looks blurry or blocky when the camera gets close: [Signed distance fields](../../game-textures/lessons/signed-distance-fields.md)

## Lighting & ray tracing

- blocky or blurry shadows that vary from wall to wall: [Lightmaps (baked lighting)](../../game-lighting/lessons/lightmaps.md)
- frame time is fine but the denoised image is blurry or smeared: [Path tracing](../../game-lighting/lessons/path-tracing.md)
- ghost trails behind moving characters in reflections or GI; textures look smeared on surfaces with ray-traced lighting: [Ray tracing denoisers](../../game-lighting/lessons/denoising.md)

## Performance

- image sharpness pumps up and down; textures look blurrier at lower resolution; UI text blurry after lowering resolution: [Render scale and dynamic resolution](../../game-performance/lessons/render-scale.md)
- image blurry after lowering resolution; ghosting or smearing behind moving objects or particles; textures look blurrier with upscaling on; trails after a camera cut: [Upscaling: spatial and temporal](../../game-performance/lessons/upscaling.md)

## VR

- blocky or shimmering pixels at the edge of the headset view: [Foveated rendering](../../game-vr/lessons/foveated-rendering.md)
- black or smeared edges at the side of the view during fast turns: [Reprojection and missed frames](../../game-vr/lessons/reprojection.md)
