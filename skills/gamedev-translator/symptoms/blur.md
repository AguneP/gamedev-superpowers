# Blur, smearing and ghosting

Open this page when the symptom could come from several areas and the checks in the translator did not settle it.

**Check first:** Is it one texture, the interface, or the whole image? One texture points to import settings. The whole image points to resolution, anti-aliasing or upscaling, above all if it only shows in motion.

Then match what the user sees to one line below and read that lesson. Skip areas the project does not have (no network code, no VR, no physics engine).

## 3D modeling

- texture is stretched or blurry on some faces: [UV mapping](../../game-art-3d/lessons/uv-mapping.md)
- one prop sharp, the next one blurry: [Texel density](../../game-art-3d/lessons/texel-density.md)
- black spots or smears in the bake: [Baking normal maps](../../game-art-3d/lessons/normal-map-baking.md)

## 3D graphics

- blocky, jagged shadow edges: [Shadow maps](../../game-rendering/lessons/shadow-maps.md)
- image is blurry or ghosts behind moving objects: [Anti-aliasing](../../game-rendering/lessons/anti-aliasing.md)
- material resolve shows blurry seams: [The visibility buffer](../../game-rendering/lessons/visibility-buffer.md)

## Textures & materials

- pixel art looks blurry; textures look blocky up close; floors smear at grazing angles: [Texture filtering](../../game-textures/lessons/texture-filtering.md)
- UI looks blurry (mips on by mistake): [Mipmaps](../../game-textures/lessons/mipmaps.md)
- blurry signs after a camera cut: [Texture streaming](../../game-textures/lessons/texture-streaming.md)
- text looks blurry or blocky when the camera gets close: [Signed distance fields](../../game-textures/lessons/signed-distance-fields.md)

## Lighting & ray tracing

- blocky or blurry shadows that vary from wall to wall: [Lightmaps (baked lighting)](../../game-lighting/lessons/lightmaps.md)
- shadows look equally blurry at every height: [Contact-hardening shadows](../../game-lighting/lessons/soft-shadows.md)
- frame time is fine but the denoised image is blurry or smeared: [Path tracing](../../game-lighting/lessons/path-tracing.md)
- ghost trails behind moving characters in reflections or GI; textures look smeared on surfaces with ray-traced lighting: [Ray tracing denoisers](../../game-lighting/lessons/denoising.md)

## Performance

- image sharpness pumps up and down; textures look blurrier at lower resolution; UI text blurry after lowering resolution: [Render scale and dynamic resolution](../../game-performance/lessons/render-scale.md)
- ghost trails behind moving characters, particles or foliage; the whole image smears when i turn the camera; objects moved by a vertex shader leave a blurry streak: [Temporal reprojection and motion vectors](../../game-performance/lessons/temporal-reprojection.md)
- image blurry after lowering resolution; ghosting or smearing behind moving objects or particles; textures look blurrier with upscaling on; trails after a camera cut: [Upscaling: spatial and temporal](../../game-performance/lessons/upscaling.md)
- HUD text smears or ghosts with frame generation on; one blurry frame after every camera cut: [Frame generation](../../game-performance/lessons/frame-generation.md)
- lowering resolution blurs edges too much: [Variable rate shading](../../game-performance/lessons/variable-rate-shading.md)

## VR

- VR text is blurry or hard to read: [UI in VR](../../game-vr/lessons/vr-ui.md)
- blocky or shimmering pixels at the edge of the headset view: [Foveated rendering](../../game-vr/lessons/foveated-rendering.md)
- black or smeared edges at the side of the view during fast turns: [Reprojection and missed frames](../../game-vr/lessons/reprojection.md)

## Tools & pipeline

- players want kill cams or ghosts: [Replay systems](../../game-tools/lessons/replay-systems.md)

## Procedural generation

- my cracks and cells look blurry: [Voronoi diagrams and Worley noise](../../game-procgen/lessons/voronoi-and-worley.md)

## Retro hardware tricks

- CRT filter blurs everything: [CRT blending and composite video](../../game-retro/lessons/crt-blending.md)

## Shaders & post-processing

- fine textures, wires and text look smeared; turning up sharpness makes noise and shimmer worse: [Sharpening after TAA](../../game-shaders/lessons/contrast-adaptive-sharpening.md)
- players complain the image looks blurry or broken at the edges: [Lens effects: chromatic aberration, vignette and grain](../../game-shaders/lessons/lens-effects.md)
- sharp character has a blurry halo around it: [Depth of field and bokeh](../../game-shaders/lessons/depth-of-field.md)
- motion blur stops at the edge of moving objects; the whole screen smears for one frame after a camera cut; characters blur when they walk on the spot; the weapon or HUD is blurred: [Motion blur](../../game-shaders/lessons/motion-blur.md)

## Materials & surfaces

- terrain texture transitions look like a blurry cross-fade; grass to dirt blend looks smeared and fake: [Height-based material blending](../../game-materials/lessons/height-blending.md)
- bright halo around a character's silhouette or ears after the skin blur: [Subsurface scattering and translucency](../../game-materials/lessons/subsurface-scattering.md)

## Environment rendering

- foliage smears or ghosts with temporal anti-aliasing: [Foliage wind animation](../../game-environment/lessons/foliage-wind.md)
- i want the player to leave a trail in the grass: [Grass rendering and interaction](../../game-environment/lessons/grass-rendering.md)
- texture gets stretched and smeared when i distort it with a flow map: [Flow maps](../../game-environment/lessons/flow-maps.md)
- clouds shimmer or leave ghost trails when the camera turns: [Volumetric clouds](../../game-environment/lessons/volumetric-clouds.md)
