# Things pop, vanish or are cut off

**Check first:** Does it depend on the camera, on distance or on time? The camera points to culling and screen-space effects, distance to detail levels, relevance or audio range, and time to loading.

Each area below can cause this. Match the closest description, then read that lesson.

## Origins of video games

- Sprites vanish on crowded lines: [Tiles and sprites (1980s)](../../game-history/lessons/tiles-and-sprites.md)

## Visual foundations

- Arms disappear against the body: [Silhouette readability](../../game-art-foundations/lessons/silhouette-readability.md)

## Audio

- far sounds are too loud then cut off suddenly: [Audio attenuation](../../game-audio/lessons/audio-attenuation.md)
- sounds randomly drop out in big fights: [Voice limiting and priority](../../game-audio/lessons/voice-limiting.md)

## Gameplay systems

- an asset pops in late or appears untextured after being requested: [Soft references and async loading](../../gameplay-systems/lessons/async-asset-loading.md)
- loading a save shows the default state for a frame before the saved state pops in: [Save games](../../gameplay-systems/lessons/save-games.md)

## Lighting & ray tracing

- lights pop on and off as objects move between them: [Forward, deferred and clustered shading](../../game-lighting/lessons/lighting-models.md)
- corner darkening appears and disappears as the camera turns: [Ambient occlusion](../../game-lighting/lessons/ambient-occlusion.md)
- reflections in puddles disappear when looking down; reflections cut off at the edge of the screen: [Reflections](../../game-lighting/lessons/reflections.md)

## Performance

- skinned or procedural objects pop out at screen edges: [Frustum culling](../../game-performance/lessons/frustum-culling.md)
- visible popping between LODs: [Level of detail](../../game-performance/lessons/level-of-detail.md)
- objects pop in when a door opens: [Occlusion culling](../../game-performance/lessons/occlusion-culling.md)
- objects pop in at doorways or around corners; everything vanishes when the camera leaves the playable area: [Potentially visible sets (PVS)](../../game-performance/lessons/potentially-visible-sets.md)

## Multiplayer

- players pop in near a boundary: [Interest management](../../game-networking/lessons/interest-management.md)

## VR

- a custom shader only shows in one eye; post effect is offset or missing in the right eye: [Single-pass stereo](../../game-vr/lessons/single-pass-stereo.md)
