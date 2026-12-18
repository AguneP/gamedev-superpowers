---
name: game-shaders
description: "Shaders and post-processing: HDR bloom, tone mapping, color grading, toon shading, outlines, volumetric fog, sky and atmosphere, raymarching and SDFs. Use when writing these, or when the whole image looks flat, washed out, banded, too dark or too bright. Use it for small changes too: the lessons list starting values and engine traps."
---

# Shaders & post-processing

The look of the image: raymarched shapes, bloom, tone mapping, color grading, toon shading, outlines, fog and skies.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". Runnable recipes: [visual](../game-verify/visual.md); per engine: [godot](../game-verify/godot.md), [unity](../game-verify/unity.md), [unreal](../game-verify/unreal.md), [web](../game-verify/web.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Raymarching signed distance fields](lessons/raymarching-sdf.md) (sphere tracing, ray marching, Shadertoy, distance function, SDF shapes, Inigo Quilez) | i want a blobby shape that blends smoothly into another; need a shape that triangles cannot make without huge meshes; i want soft shadows or ao from a procedural shape |
| [HDR rendering and bloom](lessons/hdr-bloom.md) (glow, HDR, high dynamic range, Kawase blur, emissive glow, bloom threshold) | bright lights and the sun do not glow; bloom makes the whole image washed out or foggy; bright pixels flicker or sparkle with bloom on |
| [Tone mapping and exposure](lessons/tone-mapping.md) (ACES, AgX, Reinhard, Filmic, Khronos PBR Neutral, auto exposure) | bright areas are blown out to flat white; the image looks washed out and gray; bright blue or red lights change color when they get brighter |
| [Color grading with LUTs](lessons/color-grading.md) (LUT, lookup table, 3D LUT, color correction, Lift Gamma Gain, Color Lookup) | i want a cold teal look or a warm look for one level without changing every material; colors change when i apply a lut; lut makes dark areas band |
| [Toon and cel shading](lessons/toon-shading.md) (cel shading, NPR, non-photorealistic rendering, anime shading, ramp texture, toon ramp) | i want my 3d game to look like a hand-drawn cartoon or anime; toon shadow edges are jagged or noisy on a character's face; the shadow color looks dirty or muddy |
| [Outlines](lessons/outline-rendering.md) (inverted hull, outline shader, edge detection, Sobel, jump flood, JFA) | i want an ink outline around my 3d characters; inverted hull outline has gaps at hard edges; screen-space outline draws lines across the floor at grazing angles |
| [Volumetric fog and light shafts](lessons/volumetric-fog.md) (god rays, crepuscular rays, volumetric lighting, froxel, froxels, light scattering) | i want visible light shafts through a window or trees; fog does not react to my lights or shadows; volumetric fog shows visible slices or flickers |
| [Sky and atmospheric scattering](lessons/atmospheric-scattering.md) (Rayleigh scattering, Mie scattering, Physically Based Sky, SkyAtmosphere, procedural sky, sky shader) | the sky looks flat or painted and does not change with the time of day; sunsets look wrong or never turn red; distant mountains do not fade into haze |
