---
name: game-environment
description: "Environment rendering: water, lakes, oceans and rivers, clouds and sky, foliage, grass, swaying trees, rain, snow and weather, with depth absorption, refraction, Fresnel, foam, Gerstner and FFT waves, flow maps, volumetric clouds and wind. Use when adding any of these to a game or three.js scene. Use it for small changes too: a flat tinted plane is the common wrong answer."
---

# Environment rendering

Wind, grass, weather, water, ocean, sky, fog, clouds, terrain and far forests: the big outdoor systems that make a world feel alive, and how games fit them into a frame.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [visual](../game-verify/visual.md), [performance](../game-verify/performance.md); per engine: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Foliage wind animation](lessons/foliage-wind.md) (vertex wind, WPO wind, World Position Offset wind, Pivot Painter, Pivot Painter 2, SpeedTree wind) | trees look stiff and dead; all the trees sway in sync; branches stretch or leaves detach when the wind is strong |
| [Rain, snow and wet weather](lessons/weather-effects.md) (rain system, rain particles, wetness, wet surfaces, puddles, rain ripples) | rain falls through the roof or inside buildings; rain looks like flat gray lines; the world does not look wet when it rains |
| [Grass rendering and interaction](lessons/grass-rendering.md) (GPU grass, instanced grass, procedural grass, grass blades, grass shader, interactive grass) | my grass looks flat and fake from the ground; grass costs too many milliseconds; grass disappears or turns see-through in the distance |
| [Flow maps](lessons/flow-maps.md) (flowmap, flow map, advected textures, texture distortion, UV distortion, river shader) | river water scrolls in one direction and ignores rocks and bends; scrolling texture looks like a sliding sheet, not flowing water; flowing texture visibly resets or pulses every few seconds |
| [Water shading: depth, refraction, foam and caustics](lessons/water-shading.md) (Single Layer Water, SingleLayerWater shading model, refraction, depth fade, Scene Depth node, Scene Color node) | water looks like a flat blue transparent plane; no color change with water depth; objects in front of the water get distorted by the refraction |
| [Vegetation impostors](lessons/vegetation-impostors.md) (impostor, octahedral impostor, billboard, billboard LOD, Impostor Baker, tree LOD) | distant trees look like flat cardboard cutouts; far trees swim or rotate as the camera moves; forests cost too many triangles |
| [Sky and atmospheric scattering](lessons/atmospheric-scattering.md) (Rayleigh scattering, Mie scattering, Physically Based Sky, SkyAtmosphere, procedural sky, sky shader) | the sky looks flat or painted and does not change with the time of day; sunsets look wrong or never turn red; distant mountains do not fade into haze |
| [Volumetric fog and light shafts](lessons/volumetric-fog.md) (god rays, crepuscular rays, volumetric lighting, froxel, froxels, light scattering) | i want visible light shafts through a window or trees; fog does not react to my lights or shadows; volumetric fog shows visible slices or flickers |
| [Ocean waves: Gerstner and FFT](lessons/ocean-waves.md) (Water plugin, Water Body Ocean, Water Waves Asset, HDRP Water System, FFT ocean, Tessendorf waves) | water looks flat or like a scrolling texture; waves look like smooth sine hills with no sharp crests; ocean tiling pattern is visible from far away |
| [Volumetric clouds](lessons/volumetric-clouds.md) (Volumetric Clouds (HDRP volume override), Volumetric Cloud component (Unreal), Volumetric Advanced Material Output, cloudscapes, Nubis, Perlin-Worley noise) | clouds look like flat cards or a painted skybox; clouds look like smoke or cotton wool, dark in the middle; no silver lining around the sun on the clouds |
| [Terrain clipmaps](lessons/terrain-clipmaps.md) (geometry clipmaps, terrain LOD, clipmap, CDLOD, nested grids, T-junction) | thin cracks appear between terrain LOD levels; terrain pops when the camera moves; terrain triangle count explodes with view distance |
