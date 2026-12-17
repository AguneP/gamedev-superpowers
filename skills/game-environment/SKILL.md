---
name: game-environment
description: "MUST read before writing or changing game code for: water, lake, ocean, river, clouds, sky, foliage, grass, trees swaying, rain, snow, weather. Do not skip because the task looks simple or familiar; default code misses what this holds. Read before adding water, oceans, rivers, clouds, sky, foliage, grass, rain, snow or weather to a game, in any engine (Godot, Unity, Unreal, three.js, custom), even when the request looks simple. A transparent blue plane is not water: covers depth absorption, refraction, Fresnel and foam, Gerstner and FFT waves, flow maps, volumetric clouds, foliage wind and grass at scale."
---

# Environment rendering

Water, clouds, wind, grass and weather: the big outdoor systems that make a world feel alive, and how games fake them at 60 fps.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user names a fix ("add pooling", "bump the iterations"), compare it with the lesson's "When not to use it" section first. When it fits, build it. When a smaller change fixes the real cause, say so, make that change and offer their fix as a next step. If the user states a goal or a target instead ("5000 units on screen", "make the water look real"), build what that target needs now. Don't stop at the first step to ask for numbers you can work out from the code.

When you reply, pass on what the lesson gave you:
- the technique you used and where it comes from: a shipped game, talk or paper from its "Shipped games" or "Sources" sections, named correctly;
- what it costs in this project: draw calls, milliseconds, memory or extra passes;
- how to check it: the specific measurement or debug view from "Check that it worked", not only "run it and see".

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
