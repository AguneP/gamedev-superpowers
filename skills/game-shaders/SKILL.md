---
name: game-shaders
description: "Use when writing shaders or post effects: raymarching and SDFs, HDR and bloom, tone mapping, color grading LUTs, toon shading, outlines, volumetric fog, sky and atmosphere. Also when the image looks flat, washed out, banded, too dark or too bright."
---

# Shaders & post-processing

The look of the image: raymarched shapes, bloom, tone mapping, color grading, toon shading, outlines, fog and skies.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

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
