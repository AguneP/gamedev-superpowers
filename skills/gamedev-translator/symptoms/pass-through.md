# Things pass through walls or leak

Open this page when the symptom could come from several areas and the checks in the translator did not settle it.

**Check first:** What gets through: an object, light, sound, the view or a neighboring texture? Each belongs to a different system, so fixing colliders only helps with the first.

Then match what the user sees to one line below and read that lesson. Skip areas the project does not have (no network code, no VR, no physics engine).

## Engines that changed games

- Ceiling leaks through a doorway: [Inside the DOOM renderer](../../game-classic-engines/lessons/doom-renderer.md)

## 2D game art

- frames bleed into each other: [Sprite sheet animation](../../game-art-2d/lessons/sprite-sheet-animation.md)

## 3D modeling

- lightmap artifacts or bleeding: [UV mapping](../../game-art-3d/lessons/uv-mapping.md)
- mip bleeding between strips: [Trim sheets](../../game-art-3d/lessons/trim-sheets.md)

## Audio

- sounds behind walls sound like they are in the room: [Audio attenuation](../../game-audio/lessons/audio-attenuation.md)
- you hear enemies clearly through solid walls; a sound behind a pillar is as loud as one in plain view; sounds in another room seem to come through the wall instead of the doorway: [Sound occlusion and obstruction](../../game-audio/lessons/sound-occlusion.md)

## Collisions & queries

- raycasts miss thin or fast targets: [Raycasting](../../game-collision/lessons/raycasting.md)
- bullets or fast objects pass through walls; thin colliders are ignored at high speed: [Tunneling](../../game-collision/lessons/tunneling.md)

## AI & navigation

- enemies see me through walls: [Sense, think, act](../../game-ai/lessons/sense-think-act.md)
- enemies see me through walls; guards hear me through walls: [Perception and stealth](../../game-ai/lessons/perception-and-stealth.md)

## 3D graphics

- the camera sees through walls at certain angles (leaks): [BSP trees](../../game-rendering/lessons/bsp-trees.md)

## Textures & materials

- edges bleed neighboring sprites: [Texture atlas](../../game-textures/lessons/texture-atlas.md)
- neighboring glyphs leak into each other as faint lines: [Signed distance fields](../../game-textures/lessons/signed-distance-fields.md)

## Lighting & ray tracing

- light leaks through walls into a dark room: [Global illumination](../../game-lighting/lessons/global-illumination.md)
- dark lines or light leaks along mesh seams and corners: [Lightmaps (baked lighting)](../../game-lighting/lessons/lightmaps.md)
- indirect light leaks through a wall: [Dynamic bounce light with DDGI and Lumen](../../game-lighting/lessons/dynamic-gi.md)

## VR

- hands go through walls and tables; held weapons pass through shields and enemies: [Physics hands](../../game-vr/lessons/physics-hands.md)
