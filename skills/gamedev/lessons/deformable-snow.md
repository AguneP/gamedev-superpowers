# Deformable snow and mud

Also called: trail map, heightmap deformation, displacement, relief mapping, orthographic capture, render target accumulation, snow deformation, mud deformation.

Keep a small picture of what pressed into the ground, and let the snow read it. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/deformable-snow/

## Symptoms

- footprints are decals that repeat and ignore how the character moves
- trails slide or jump when the player moves
- snow trails look flat or cannot be seen
- a character's whole body prints into the snow while only the feet touch it
- trails disappear behind the player

## Use it when

Use it when characters, vehicles or objects spend time on a soft surface that the camera sees up close, and the trail says something: where an enemy went, where the player has been. Use decals when only boots touch the ground and prints can be alike, and a normal map alone when the camera is far. A game that keeps the whole world's tracks forever needs a different design with saved tiles.

## Not when

Do not build it when the camera is far enough that a normal map reads the same, or when only boots touch snow and decals are enough. Do not use a world-sized texture at trail resolution: keep a window around the player, or tiles that are saved. Do not read the trail map back to the CPU each frame to drive gameplay; stamp the same events into a small CPU grid for that.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Texel size of the trail map: how small a detail a print can hold, and how much ground fits
- Mesh density or tessellation factor: whether the dent is real geometry or only shading
- Normal reconstruction: whether the dent is visible under flat or low light
- Refill rate: how long the past stays readable
- Packed-snow material: color and roughness contrast that shows a trail at a distance
- Raised rim: the light and shadow pair that makes a print read as a print
- Sun angle and shadows: a trail can be correct and still invisible at noon

## Shipping bar

What a shipped version does that a first working version leaves out: Batman: Arkham Origins captured any snow-affecting object from below, blurred the result, added it to the previous height map and subtracted a little for new snowfall, gave height maps only to surfaces that needed them, updated two surfaces per frame, and blended the normals of the deformed and clean snow with reoriented normal mapping.

Signs of the first-try version, to look for in a render or a run:
- Prints are a binary mask with a hard edge
- The same footprint stamp everywhere
- The dent has the lighting of flat snow

Measured cost: Height map updates under 1 ms of GPU time on PS3 and Xbox 360, and about 2 MB of memory on PS3, Xbox 360 and Wii U, for the rooftop surfaces in the talk.

From [Deformable Snow Rendering in Batman: Arkham Origins (talk video)](https://www.youtube.com/watch?v=87rg95XBalE).

## Targets and checks

Walk a straight line, stop, and pan the camera: prints stay fixed in the world. Walk out of the window and back and confirm no old trail reappears at another place. Drop a sphere and a box: only the parts below the surface leave marks. With refill on, a trail fades in the time you set, at 30 and at 120 frames per second. Capture the GPU time of the capture plus accumulation passes and the texture memory, and compare with your budget. Runnable recipes: [visual](../../game-verify/visual.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Make characters and physics objects leave trails in snow or mud. Keep one trail texture (start with 512 x 512 around the player, about 5 cm a texel) holding pressed depth 0..1, double buffered. Each update: render only the pressers with an orthographic camera placed below the surface looking up, turn depth under the surface into press amount, blur it lightly, combine with the previous map using max, and subtract a refill rate times dt. Anchor the map to world space: move it in whole texels and clear the texels that newly came into range. In the snow material, lower vertices by depth times snow height where the mesh is dense enough (tessellation or a dense patch that follows the player), recompute normals from height differences, and blend to a packed-snow material. Add a raised rim only after the dent reads well. Show the trail texture on screen as a debug view.

- **Unity:** An orthographic Camera with a culling mask for the pressers renders into a RenderTexture; accumulate in a Custom Render Texture with Double Buffered enabled, or in a compute shader with two textures. HDRP has a Lit Tessellation shader; elsewhere displace a dense patch in the vertex stage.
- **Unreal:** A SceneCaptureComponent2D set to orthographic writes a mask into a Render Target; accumulate between two targets and sample in the landscape material. Nanite Tessellation can displace a Nanite landscape from the material; Runtime Virtual Texturing caches landscape material layers.
- **Godot:** A SubViewport with an orthogonal Camera3D (PROJECTION_ORTHOGONAL, cull_mask set to the pressers) feeds the accumulation; a SubViewport with render_target_clear_mode set to CLEAR_MODE_NEVER keeps its content, or use a compute shader through RenderingDevice. Displace a dense MeshInstance3D grid in a spatial shader's vertex function.

## Traps

Looking down from above, so a wide torso or a sphere prints its whole outline even where only a little of it touches. Moving the capture area without shifting the stored trail, so every print slides along with the player. Clearing the map each frame, which leaves marks only under objects that are there now. Sinking a mesh with too few vertices, so trails turn into jagged triangles. Leaving the normals flat, so the dent cannot be seen under a low sun. Gameplay that depends on the trail reading it back from the GPU every frame and stalling.

## In VR

Players look down at their own hands and feet from close by, so parallax or relief tricks that pass on a third-person camera look flat in a headset. Displace real geometry near the player and keep the capture and accumulation out of the per-eye passes: one update serves both eyes.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Deformable Snow Rendering in Batman: Arkham Origins (talk video)](https://www.youtube.com/watch?v=87rg95XBalE) (Colin Barré-Brisebois (WB Games Montréal), 2014). The whole shipped method in 24 minutes: capture from below (9:10), accumulate and refill (12:13 to 13:00), and the tessellated PC version (17:56).
- [Deformable Snow Rendering in Batman: Arkham Origins (slides)](https://www.slideshare.net/colinbb/gdc2014-deformable-snow-rendering-in-batman-arkham-origins) (Colin Barré-Brisebois, 2014). The update loop, the height map size rule, memory and timing numbers and the normal blending code.
- [The Rendering Techniques of Deus Ex: Mankind Divided and Rise of the Tomb Raider](https://www.slideshare.net/EidosMontreal/labs-siggraph15trxno-videos) (Eidos Montréal Labs, 2015). The snow part compares Assassin's Creed III and Arkham Origins and introduces deferred deformation for slopes and open terrain.
- [Creating Snow Deformation System For Large Terrains In Godot](https://80.lv/articles/creating-snow-deformation-system-for-large-terrains-in-godot) (80 Level, with Fabian of Studio Flugmaschine, 2025). An indie version that wraps one trail map over a large world, refills from timestamps and names what made it slow.
- [Realtime realistic snow deformation](https://pappaniels.github.io/posts/2025/01/23/Snow-Deformation.html) (Niels, 2025). Depth capture over uneven ground, smoothing, normal reconstruction in compute and tessellation.
- [Creating Snow Trails in Unreal Engine 4](https://www.kodeco.com/5760-creating-snow-trails-in-unreal-engine-4) (Tommy Tran (Kodeco), 2018). Shows why a top-down capture prints too much and a capture from below does not.
- [Custom Render Textures](https://docs.unity3d.com/Manual/class-CustomRenderTexture.html) (Unity Technologies, 2026). The double-buffered texture that lets a shader read the previous trail.
- [SubViewport](https://docs.godotengine.org/en/stable/classes/class_subviewport.html) (Godot Engine contributors, 2026). Clear and update modes for a texture that keeps what was drawn into it.
