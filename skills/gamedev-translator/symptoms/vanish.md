# Things pop, vanish or are cut off

Open this page when the symptom could come from several areas and the checks in the translator did not settle it.

**Check first:** Does it depend on the camera, on distance or on time? The camera points to culling and screen-space effects, distance to detail levels, relevance or audio range, and time to loading.

Then match what the user sees to one line below and read that lesson. Skip areas the project does not have (no network code, no VR, no physics engine).

## Origins

- Sprites vanish on crowded lines: [NES tiles and the missing ninth sprite](../../game-history/lessons/tiles-and-sprites.md)

## Engines that changed games

- A linked room disappears at a door edge: [Build and the view through a door](../../game-classic-engines/lessons/build-portals.md)
- Polygons pop through each other: [Why PlayStation textures wobble](../../game-classic-engines/lessons/playstation-polygons.md)

## Visual foundations

- Arms disappear against the body: [Silhouette readability](../../game-art-foundations/lessons/silhouette-readability.md)

## Audio

- far sounds are too loud then cut off suddenly: [Audio attenuation](../../game-audio/lessons/audio-attenuation.md)
- sounds randomly drop out in big fights: [Voice limiting and priority](../../game-audio/lessons/voice-limiting.md)
- audio crackles or pops: [Audio latency and buffer size](../../game-audio/lessons/audio-latency.md)

## Collisions & queries

- Two touching crates disappear from the broad phase on an axis change: [Sweep and prune](../../game-collision/lessons/sweep-and-prune.md)

## Gameplay systems

- an asset pops in late or appears untextured after being requested: [Soft references and async loading](../../gameplay-systems/lessons/async-asset-loading.md)
- loading a save shows the default state for a frame before the saved state pops in: [Save games](../../gameplay-systems/lessons/save-games.md)

## 3D graphics

- triangles pop at the edge of the viewport: [From triangle to pixel](../../game-rendering/lessons/triangle-to-pixel.md)

## Lighting & ray tracing

- corner darkening appears and disappears as the camera turns: [Ambient occlusion](../../game-lighting/lessons/ambient-occlusion.md)
- reflections in puddles disappear when looking down; reflections cut off at the edge of the screen: [Reflections](../../game-lighting/lessons/reflections.md)
- lights pop on and off as objects move between them: [Forward, deferred and clustered shading](../../game-lighting/lessons/lighting-models.md)
- bright lamps disappear or flicker in dense areas when the camera turns: [Clustered shading](../../game-lighting/lessons/clustered-shading.md)

## Performance

- skinned or procedural objects pop out at screen edges: [Frustum culling](../../game-performance/lessons/frustum-culling.md)
- visible popping between LODs: [Level of detail](../../game-performance/lessons/level-of-detail.md)
- objects pop in when a door opens: [Occlusion culling](../../game-performance/lessons/occlusion-culling.md)
- objects pop in at doorways or around corners; everything vanishes when the camera leaves the playable area: [Potentially visible sets (PVS)](../../game-performance/lessons/potentially-visible-sets.md)
- objects pop in a frame late after a fast camera turn: [Hi-Z occlusion culling](../../game-performance/lessons/hi-z-occlusion-culling.md)
- LOD switches pop visibly: [Virtualized geometry (Nanite)](../../game-performance/lessons/virtualized-geometry.md)

## Multiplayer

- players pop in near a boundary: [Interest management](../../game-networking/lessons/interest-management.md)

## VR

- a custom shader only shows in one eye; post effect is offset or missing in the right eye: [Single-pass stereo](../../game-vr/lessons/single-pass-stereo.md)

## Retro hardware tricks

- LOD switch pops and needs a cross-fade without blending: [Dithering: ordered, error diffusion and blue noise](../../game-retro/lessons/ordered-dithering.md)
- objects pop when switching from mesh to billboard: [Pre-rendered views and impostors](../../game-retro/lessons/prerendered-views.md)

## Shaders & post-processing

- bloom looks like a hard-edged halo or pops on and off: [HDR rendering and bloom](../../game-shaders/lessons/hdr-bloom.md)
- reflections disappear when looking down; reflections cut off at the screen edge: [Screen-space reflections](../../game-shaders/lessons/screen-space-reflections.md)

## Animation

- character pops to a different pose when it turns into a ragdoll: [Ragdolls and physical animation](../../game-animation/lessons/ragdolls.md)
- get-up animation pops or faces the wrong way: [Balance and recovery](../../game-animation/lessons/balance-and-recovery.md)
- The first interrupted transition is smooth but the second pops midway through the fade: [Inertialization](../../game-animation/lessons/inertialization.md)
- character pops or slides when starting, stopping and turning: [Motion matching](../../game-animation/lessons/motion-matching.md)

## Materials & surfaces

- the highlight on a very smooth surface is a single hot pixel or vanishes: [Microfacet BRDF: GGX, Fresnel and energy](../../game-materials/lessons/microfacet-brdf.md)

## Environment rendering

- grass disappears or turns see-through in the distance; grass blades vanish when seen edge-on: [Grass rendering and interaction](../../game-environment/lessons/grass-rendering.md)
- visible popping ring where trees switch LOD: [Vegetation impostors](../../game-environment/lessons/vegetation-impostors.md)
- god rays disappear when the sun leaves the screen: [Volumetric fog and light shafts](../../game-environment/lessons/volumetric-fog.md)
- terrain pops when the camera moves: [Terrain clipmaps](../../game-environment/lessons/terrain-clipmaps.md)
