# Flow maps

Also called: flowmap, flow map, advected textures, texture distortion, UV distortion, river shader, lava shader, current map, Water Body River velocity.

A flow map is a texture whose pixels store a 2D direction instead of a color. The shader reads the direction at each point of a river, lava pool or storm cloud and slides the detail texture along it, so water goes around rocks instead of sliding one way across the whole surface. Sliding forever stretches the texture into streaks, so you slide for a short stretch only (Valve found the distortion looks right for about the first third of the texture), then snap back to the start. The snap would show, so you sample twice with the second copy half a cycle behind, and fade between the two with a triangle wave. Each copy is invisible at its own reset. Two problems remain. The whole surface pulses in step, which a per-pixel noise offset on the time fixes. And the same pattern keeps passing the same point, which a different UV jump on every cycle fixes. Valve's version added 2 texture fetches and 21 instructions over scrolling two normal maps. It shipped in Left 4 Dead 2 and Portal 2, and in playtests of the swamp levels players took 17 percent fewer wrong turns. The map itself is low resolution (about 4 texels per meter there) and is authored with tools, not by hand.

**Read first** [Water Flow in Portal 2](https://cdn.cloudflare.steamstatic.com/apps/valve/2010/siggraph2010_vlachos_waterflow.pdf) by Alex Vlachos (Valve). The original two-layer flow shader: distort only the first third of UV space, blend two half-phase layers, fix pulsing with noise and repetition with offsets, scale the normal by flow speed, and flow color maps with a different range. Costs, authoring in Houdini and the 17 percent playtest result are in the slides.

## When to use it

Use it where the direction of motion matters and varies: rivers around rocks, streams, waterfalls pools, lava, mud, oil, drifting cloud layers (HDRP's Cloud Layer takes a flowmap), energy fields. Valve also used it as a gameplay hint, because players follow the current. Do not use it for open sea, where the surface needs real wave geometry (see ocean waves), or for a uniform current, where plain scrolling is enough. A flow map is baked, so it does not react to a boat or a player: for wakes use a dynamic simulation or a render-to-texture of disturbance. If objects float on the water, sample the same data in gameplay code, as Unity's current maps and Unreal's river velocity do, or the surface and the boat disagree.

## When not to use it

Do not use a flow map for open sea (use real wave geometry), for a uniform current (scroll the UV), for water the player disturbs (a baked map cannot react: use a render-to-texture ripple or a wake simulation on top), or when the surface is seen from so far away that scrolling normals look identical. A single scrolled normal map is the smaller thing to try first; reach for flow when the direction changes across the surface and the player notices it.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Write a flow shader. Flow map: R and G hold the direction (decode × 2 - 1), A holds low-frequency noise; import it linear (not sRGB) and uncompressed. t = time × speed + noise. For phase p in {0, 0.5}: progress = frac(t + p), cycle = floor(t + p), uv_p = uv × tiling - flow × strength × progress + p + jump × cycle, weight_p = 1 - |1 - 2 × progress|. Blend the two samples by weight (the weights sum to 1). For normal maps, unpack, blend, renormalize, and scale the bump by flow speed. For debris or color, shift progress by -0.5. Keep the largest distortion near a third of a tile. Debug views: flow arrows, weights A and B, noise, strength 0.

- **Unity:** HDRP: the Water System has current maps for rivers and seas (Simulation > Current Map; R and G are the direction, B the influence, linear import, neutral value (1, 0.5, 1)); they differ from flow maps in that the current cannot stop and has constant speed. The Cloud Layer override has a Flowmap distortion mode for 2D clouds. For everything else (lava, mud, custom water) build the shader in Shader Graph with a Sample Texture 2D, Fraction, Absolute and Lerp, or write HLSL; import the flow map with sRGB off.
- **Unreal:** Water Body River actors have no waves: the velocity on each spline point is written to a flow map that drives the surface, and Visualize Water Velocity shows it. For lava, mud or custom materials I found no general flow-map node in the docs, so build it in the Material Editor with TexCoord, Frac, Floor, Abs, Lerp and a linear (sRGB off) texture, or a material function of your own; use a Panner only for the uniform-current case.
- **Godot:** No flow-map node. Write a spatial shader: uniform sampler2D flow_map (without source_color, so it stays linear), the ripple texture with hint_normal and repeat_enable, TIME for the clock, and the two-phase blend from this lesson. Set the flow map's import to no compression or VRAM compressed with care, since block artifacts show in the distortion.

## Symptoms

- river water scrolls in one direction and ignores rocks and bends
- scrolling texture looks like a sliding sheet, not flowing water
- flowing texture visibly resets or pulses every few seconds
- texture gets stretched and smeared when i distort it with a flow map
- lava or mud needs to flow around obstacles

## Mistakes to avoid

Importing the flow map as sRGB or with strong block compression: the direction is data, so it must be linear, and DXT1 blockiness turns into visible blocks in the distortion; use an uncompressed or high-quality format. Forgetting to decode × 2 - 1, so every direction points up and right and the water slides one way. A visible reset: the two weights do not sum to 1, the phase offset is not exactly half a cycle, or you blended unpacked normals without renormalizing. Log wA + wB over random times and check it stays at 1. Strength too high, so the texture smears into streaks. Keep the largest distortion near a third of a tile; if you need faster flow, raise the speed or lower the tiling instead. No noise and no jump: all pixels reset on the same frame, which shows as a pulse, and the same pattern repeats at every point. Put noise in the map's alpha and a small jump per cycle. A flow map that is too coarse or has a seam where two tiles meet, so the direction steps at texel edges; paint or generate it at 4 texels per meter or more, and let the speed fall to zero at banks.

## Check that it worked

Set the flow strength to 0 and the surface must show a static, non-popping texture. Log wA + wB for 1,000 random times and check they stay within 0.001 of 1. Capture frames just before and after a reset, with noise off: the mean absolute difference should be under 2 percent of the full range. With the noise off, all pixels reset together, so a plot of the mean brightness over time should show a peak at 1 / cycle; with noise on, that peak should drop. Draw the flow vectors as arrows over the surface and check they follow the banks and go around obstacles.

## Variants

Ways to make a surface look as if it moves, simplest first.

- **Scrolling UVs** (classic): Add time to the UV, in one direction for the whole surface. Cost: Free.. Good: Fine for a uniform current or a conveyor.. Watch out: Moves like a rigid sheet; ignores rocks and bends; the tile repeats..
- **Single-layer flow map** (1995): Offset the UV by the flow vector times a repeating progress value. Cost: One fetch for the map and one for the texture.. Good: Direction varies across the surface.. Watch out: A visible snap at every reset; the texture smears as the distortion grows..
- **Two-phase flow map** (2010): Blend two layers half a cycle apart with a triangle-wave weight; add noise to the time and offsets per cycle. Cost: Two extra fetches and about 21 instructions compared with scrolling two normal maps.. Good: No visible reset; water flows around obstacles; shipped at 360 and low-end PC cost.. Watch out: Pulsing and repetition unless the noise and the jump are added; distortion limited to about a third of a tile..
- **Flow with jump, offset and derivative maps** (2018): Add a UV jump per cycle, flow strength and flow offset controls, and bumps from height-derivative maps. Cost: The same two phases; derivative maps replace normal maps.. Good: Longer apparent loop time, tunable look, good bump filtering.. Watch out: More parameters to tune; Unity tutorial code, not an engine feature..
- **Engine current maps and spline velocity** (2022): The engine owns the vector field and uses it for the surface, floating objects and effects. Cost: Part of the engine's water simulation cost.. Good: The same data moves the water and the boats.. Watch out: Engine-specific; HDRP's current cannot stop and has constant speed..

## In VR

Flow-map distortion works in the pixel shader and is the same for both eyes, so it is stereo-safe and cheap. Watch parallax: flat flowing normals on a flat surface read as a painted texture up close, so add height or small waves where the player can lean over the water.

## Sources

- [Water Flow in Portal 2](https://cdn.cloudflare.steamstatic.com/apps/valve/2010/siggraph2010_vlachos_waterflow.pdf) (Alex Vlachos (Valve), 2010). The original two-layer flow shader: distort only the first third of UV space, blend two half-phase layers, fix pulsing with noise and repetition with offsets, scale the normal by flow speed, and flow color maps with a different range. Costs, authoring in Houdini and the 17 percent playtest result are in the slides.
- [Texture Distortion (Flow, part 2)](https://catlikecoding.com/unity/tutorials/flow/texture-distortion/) (Jasper Flick (Catlike Coding), 2018). A complete Unity implementation step by step: the flow map in RG, the sawtooth and triangle weight, two phases, noise in the alpha channel, UV jump, tiling, flow strength and flow offset, then derivative maps for bumps.
- [Water Technology of Uncharted](https://gdcvault.com/play/1015517/Water-Technology-of) (Carlos Gonzalez-Ochoa (Naughty Dog), 2012). How a console series used flow maps in production: the water shader (normal mapping, refraction, reflection, flow), flow-based displacement of the surface, the mesh LOD system, and the ocean built for Uncharted 3. The GDC Vault page has the abstract; third-party copies of the slides are on SlideShare.
- [Create a current in the water system (HDRP)](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.0/manual/water-create-a-current-in-the-water-system.html) (Unity Technologies, 2025). Unity's version: a current map with direction in R and G and influence in B, neutral value (1, 0.5, 1), linear import, and the rule that a current can't stop and keeps a constant speed, unlike a general flow map.
- [Cloud Layer Volume Override reference (HDRP)](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.0/manual/cloud-layer-volume-override-reference.html) (Unity Technologies, 2025). Distortion modes None, Horizontal and Flowmap: a texture that moves a 2D cloud layer, the same technique applied to the sky.
- [Water Body Actors in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/water-body-actors-in-unreal-engine) (Epic Games, 2025). Rivers have no waves; velocity values on the spline are written to a flow map that drives the surface, and you can query depth and flow from gameplay. Visualize Water Velocity shows the arrows.
- [Godot shading language](https://docs.godotengine.org/en/stable/tutorials/shaders/shader_reference/shading_language.html) (Godot Engine contributors, 2025). Uniform hints you need for a flow shader: a sampler2D without source_color stays linear data, hint_normal for the ripple texture, repeat_enable and filter modes, and TIME.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/flow-maps

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
