---
name: game-environment
description: "MUST read before adding water, a lake, ocean, river, clouds, sky, foliage, grass, swaying trees, rain, snow or weather to a game or three.js scene. Covers depth absorption, refraction, Fresnel, foam, Gerstner and FFT waves, flow maps, volumetric clouds and wind. Use even for simple requests."
---

# Environment rendering

Water, clouds, wind, grass and weather: the big outdoor systems that make a world feel alive, and how games fake them at 60 fps.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Volumetric clouds](lessons/volumetric-clouds.md) (Volumetric Clouds (HDRP volume override), Volumetric Cloud component (Unreal), Volumetric Advanced Material Output, cloudscapes, Nubis, Perlin-Worley noise) | clouds look like flat cards or a painted skybox; clouds look like smoke or cotton wool, dark in the middle; no silver lining around the sun on the clouds |
| [Ocean waves: Gerstner and FFT](lessons/ocean-waves.md) (Water plugin, Water Body Ocean, Water Waves Asset, HDRP Water System, FFT ocean, Tessendorf waves) | water looks flat or like a scrolling texture; waves look like smooth sine hills with no sharp crests; ocean tiling pattern is visible from far away |
| [Water shading: depth, refraction, foam and caustics](lessons/water-shading.md) (Single Layer Water, SingleLayerWater shading model, refraction, depth fade, Scene Depth node, Scene Color node) | water looks like a flat blue transparent plane; no color change with water depth; objects in front of the water get distorted by the refraction |
| [Flow maps](lessons/flow-maps.md) (flowmap, flow map, advected textures, texture distortion, UV distortion, river shader) | river water scrolls in one direction and ignores rocks and bends; scrolling texture looks like a sliding sheet, not flowing water; flowing texture visibly resets or pulses every few seconds |
| [Foliage wind animation](lessons/foliage-wind.md) (vertex wind, WPO wind, World Position Offset wind, Pivot Painter, Pivot Painter 2, SpeedTree wind) | trees look stiff and dead; all the trees sway in sync; branches stretch or leaves detach when the wind is strong |
| [Grass rendering and interaction](lessons/grass-rendering.md) (GPU grass, instanced grass, procedural grass, grass blades, grass shader, interactive grass) | my grass looks flat and fake from the ground; grass costs too many milliseconds; grass disappears or turns see-through in the distance |
| [Rain, snow and wet weather](lessons/weather-effects.md) (rain system, rain particles, wetness, wet surfaces, puddles, rain ripples) | rain falls through the roof or inside buildings; rain looks like flat gray lines; the world does not look wet when it rains |
