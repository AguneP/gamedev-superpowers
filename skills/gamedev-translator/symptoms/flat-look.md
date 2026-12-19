# Looks off, flat, fake or unreadable

Open this page when the symptom could come from several areas and the checks in the translator did not settle it.

**Check first:** Desaturate the frame to grayscale first to check figure-ground separation, value grouping and silhouettes. Then switch off textures and inspect plain gray shapes: if it still reads poorly, fix shape language or lighting; if it reads cleanly, fix materials, palette ramps or texel density.

Then match what the user sees to one line below and read that lesson. Skip areas the project does not have (no network code, no VR, no physics engine).

## Origins

- A rotated track still looks like a flat map: [Mode 7 and the road to the horizon](../../game-history/lessons/mode-7.md)

## Visual foundations

- Character pose is hard to read: [Silhouette readability](../../game-art-foundations/lessons/silhouette-readability.md)
- Exit blends into scenery: [Value grouping](../../game-art-foundations/lessons/value-grouping.md)

## 2D game art

- Background looks flat: [Parallax layers](../../game-art-2d/lessons/parallax-layers.md)
- sprites look flat: [Palette ramps and hue shifting](../../game-art-2d/lessons/palette-ramps.md)

## 3D modeling

- Round mesh looks faceted; Smooth shading still has angular outline: [Flat and smooth shading](../../game-art-3d/lessons/flat-smooth-shading.md)
- Hard edges look razor sharp; Prop corners never catch highlights: [Beveled edges](../../game-art-3d/lessons/beveled-edges.md)

## Audio

- VR audio feels flat: [HRTF and spatial audio](../../game-audio/lessons/hrtf-spatial-audio.md)

## Collisions & queries

- The player sticks to a flat wall while moving diagonally: [Kinematic character movement](../../game-collision/lessons/kinematic-controller.md)

## Gameplay systems

- effects look uniform and fake: [Particle system](../../gameplay-systems/lessons/particle-system.md)

## 3D graphics

- lighting looks faceted or inverted: [Normals](../../game-rendering/lessons/normals.md)
- trees made of quads look flat or turn edge-on: [Billboarding](../../game-rendering/lessons/billboarding.md)
- shadows float away from objects (peter-panning): [Shadow maps](../../game-rendering/lessons/shadow-maps.md)

## Textures & materials

- metal looks like plastic: [PBR maps](../../game-textures/lessons/pbr-maps.md)
- terrain looks like stair steps or terraces up close; lighting on terrain is flat or faceted along the triangle grid; bricks and cobbles look painted on at grazing angles; parallax surfaces swim or flatten when seen edge-on: [Height maps](../../game-textures/lessons/height-maps.md)

## Lighting & ray tracing

- lighting looks flat and shadows are filled with one ambient color; characters look pasted on top of a nicely baked level: [Global illumination](../../game-lighting/lessons/global-illumination.md)
- metal and plastic look fake under point lights: [Area lights and light shapes](../../game-lighting/lessons/area-lights.md)
- objects look like they float above the ground: [Ambient occlusion](../../game-lighting/lessons/ambient-occlusion.md)
- indoor lighting looks flat and dull even with several lights; metal looks black or flat gray; the character looks pasted on and does not match the environment: [Image-based lighting](../../game-lighting/lessons/image-based-lighting.md)
- moving characters receive flat ambient light: [Light probes and spherical harmonics](../../game-lighting/lessons/light-probes.md)

## VR

- VR text is blurry or hard to read: [UI in VR](../../game-vr/lessons/vr-ui.md)

## Physics engines

- A hanging sign swings through its angular stop: [Joints and limits](../../game-physics/lessons/physics-joints.md)

## Procedural generation

- trees all look the same or are copy pasted: [L-systems](../../game-procgen/lessons/l-systems.md)
- noise terrain looks fake and lumpy: [Hydraulic erosion](../../game-procgen/lessons/hydraulic-erosion.md)

## Retro hardware tricks

- texture memory is dominated by repeated or flat areas: [Tiles, deduplication and tile budgets](../../game-retro/lessons/tile-reuse.md)
- fixed-camera game looks flat or too expensive to render: [Pre-rendered views and impostors](../../game-retro/lessons/prerendered-views.md)

## Shaders & post-processing

- the game looks flat and gray compared with screenshots from the engine; lights clip to flat white blobs: [The post-processing stack](../../game-shaders/lessons/post-stack.md)
- bright areas are blown out to flat white: [Tone mapping and exposure](../../game-shaders/lessons/tone-mapping.md)

## Materials & surfaces

- decals look flat and ignore lighting and the normal map: [Decals](../../game-materials/lessons/decals.md)
- wet surfaces look like plastic or are too dark everywhere, even on metal: [Weathering: wear, dirt, wetness and snow](../../game-materials/lessons/weathering-masks.md)
- triplanar normals look flat or lit from the wrong side: [Triplanar mapping](../../game-materials/lessons/triplanar-mapping.md)
- grass to dirt blend looks smeared and fake: [Height-based material blending](../../game-materials/lessons/height-blending.md)
- skin looks like plastic or wax; leaves and grass look opaque and flat against the sun: [Subsurface scattering and translucency](../../game-materials/lessons/subsurface-scattering.md)
- metal and plastic look like the same material: [Microfacet BRDF: GGX, Fresnel and energy](../../game-materials/lessons/microfacet-brdf.md)
- car paint looks like flat colored plastic with no depth; velvet or cloth looks like hard plastic with no glow at the edges: [Clear coat, sheen, anisotropy and thin film](../../game-materials/lessons/material-lobes.md)
- eyes look flat from the side: [Cornea, iris and catchlights](../../game-materials/lessons/eye-shading.md)
- hair looks like plastic: [Hair and fiber scattering](../../game-materials/lessons/hair-shading.md)

## Environment rendering

- rain looks like flat gray lines; puddles have no ripples or the ripples look fake: [Rain, snow and wet weather](../../game-environment/lessons/weather-effects.md)
- my grass looks flat and fake from the ground: [Grass rendering and interaction](../../game-environment/lessons/grass-rendering.md)
- water looks like a flat blue transparent plane: [Water shading: depth, refraction, foam and caustics](../../game-environment/lessons/water-shading.md)
- distant trees look like flat cardboard cutouts: [Vegetation impostors](../../game-environment/lessons/vegetation-impostors.md)
- the sky looks flat or painted and does not change with the time of day: [Sky and atmospheric scattering](../../game-environment/lessons/atmospheric-scattering.md)
- water looks flat or like a scrolling texture: [Ocean waves: Gerstner and FFT](../../game-environment/lessons/ocean-waves.md)
- clouds look like flat cards or a painted skybox: [Volumetric clouds](../../game-environment/lessons/volumetric-clouds.md)
