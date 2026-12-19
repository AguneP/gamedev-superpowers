# Flicker, shimmer and noise

Open this page when the symptom could come from several areas and the checks in the translator did not settle it.

**Check first:** Stop the camera. If it goes away, the cause is sampling: edges, textures or shadows. If it stays, look for overlapping surfaces or noisy lighting.

Then match what the user sees to one line below and read that lesson. Skip areas the project does not have (no network code, no VR, no physics engine).

## Origins

- Sprites flicker when many share a row: [NES tiles and the missing ninth sprite](../../game-history/lessons/tiles-and-sprites.md)
- Road shimmers at the horizon: [Mode 7 and the road to the horizon](../../game-history/lessons/mode-7.md)

## Engines that changed games

- Vertices crawl during a slow pan: [Why PlayStation textures wobble](../../game-classic-engines/lessons/playstation-polygons.md)

## Visual foundations

- level looks noisy: [Color and value hierarchy](../../game-art-foundations/lessons/color-value-hierarchy.md)

## 2D game art

- Pixel art shimmers: [Integer pixel scaling](../../game-art-2d/lessons/pixel-scaling.md)
- pixel art shimmers while camera moves: [Sub-pixel animation](../../game-art-2d/lessons/subpixel-animation.md)

## Game loop & time

- A queue limiter saves 15 ms in click-to-flash tests at unchanged FPS: [From click to photon](../../game-loop/lessons/input-latency.md)

## AI & navigation

- the ai flickers between two actions: [Sense, think, act](../../game-ai/lessons/sense-think-act.md)

## 3D graphics

- stripes or moiré on lit surfaces (shadow acne); shadow edges shimmer when the camera turns: [Shadow maps](../../game-rendering/lessons/shadow-maps.md)
- jagged, crawling edges when the camera moves; thin wires and fences flicker; foliage shimmers: [Anti-aliasing](../../game-rendering/lessons/anti-aliasing.md)
- two surfaces flicker where they overlap; decals or coplanar faces flicker in stripes; distant geometry shimmers when the camera moves; flicker gets worse far from the camera: [Z-fighting](../../game-rendering/lessons/z-fighting.md)

## Textures & materials

- distant textures sparkle or shimmer; moire patterns on fences or tiles: [Mipmaps](../../game-textures/lessons/mipmaps.md)
- shimmering text edges on world-space UI as it moves: [Signed distance fields](../../game-textures/lessons/signed-distance-fields.md)
- terrain pages flash old data: [Virtual texturing](../../game-textures/lessons/virtual-texturing.md)

## Lighting & ray tracing

- bright sparkles in rough reflections when the sky has a sun: [Image-based lighting](../../game-lighting/lessons/image-based-lighting.md)
- bright lamps disappear or flicker in dense areas when the camera turns: [Clustered shading](../../game-lighting/lessons/clustered-shading.md)
- ray-traced shadows look noisy or speckled; acne or dark speckles on surfaces with RT shadows: [Real-time ray tracing](../../game-lighting/lessons/ray-tracing.md)
- image is grainy and only clears up when the camera stops; bright single-pixel fireflies sparkle; scenes with many lights are much noisier than scenes with one: [Path tracing](../../game-lighting/lessons/path-tracing.md)
- noisy halos appear around objects as they move (disocclusion); blotchy, crawling patterns on flat walls: [Ray tracing denoisers](../../game-lighting/lessons/denoising.md)

## Performance

- LODs flicker at a threshold distance: [Level of detail](../../game-performance/lessons/level-of-detail.md)
- a flash or black frame when walking through a portal; distant geometry seen through a portal flickers: [Portal rendering](../../game-performance/lessons/portal-rendering.md)
- thin lines and wires flicker or crawl with temporal AA on: [Temporal reprojection and motion vectors](../../game-performance/lessons/temporal-reprojection.md)

## VR

- blocky or shimmering pixels at the edge of the headset view: [Foveated rendering](../../game-vr/lessons/foveated-rendering.md)

## Retro hardware tricks

- dither pattern swims or shimmers when the camera moves: [Dithering: ordered, error diffusion and blue noise](../../game-retro/lessons/ordered-dithering.md)

## GPU programming

- GPU particle count flickers or stalls the frame: [GPU particles](../../game-gpu/lessons/gpu-particles.md)
- compute queue work flickers or corrupts on one vendor: [Async compute](../../game-gpu/lessons/async-compute.md)

## Shaders & post-processing

- bright pixels flicker or sparkle with bloom on: [HDR rendering and bloom](../../game-shaders/lessons/hdr-bloom.md)
- turning up sharpness makes noise and shimmer worse: [Sharpening after TAA](../../game-shaders/lessons/contrast-adaptive-sharpening.md)
- toon shadow edges are jagged or noisy on a character's face; toon bands shimmer when the light moves: [Toon and cel shading](../../game-shaders/lessons/toon-shading.md)
- focus pumps or flickers when the camera moves: [Depth of field and bokeh](../../game-shaders/lessons/depth-of-field.md)
- raymarched scene is slow or noisy at the edges: [Raymarching signed distance fields](../../game-shaders/lessons/raymarching-sdf.md)

## Materials & surfaces

- my decal flickers or z-fights with the wall: [Decals](../../game-materials/lessons/decals.md)
- specular highlights sparkle or crawl on glossy normal-mapped surfaces: [Microfacet BRDF: GGX, Fresnel and energy](../../game-materials/lessons/microfacet-brdf.md)

## Environment rendering

- volumetric fog shows visible slices or flickers: [Volumetric fog and light shafts](../../game-environment/lessons/volumetric-fog.md)
- clouds shimmer or leave ghost trails when the camera turns: [Volumetric clouds](../../game-environment/lessons/volumetric-clouds.md)
