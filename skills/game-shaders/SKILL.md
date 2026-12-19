---
name: game-shaders
description: "Shaders and post-processing: HDR bloom, tone mapping, color grading, toon shading, outlines, volumetric fog, sky and atmosphere, raymarching and SDFs. Use when writing these, or when the whole image looks flat, washed out, banded, too dark or too bright. Use it for small changes too: the lessons list starting values and engine traps."
---

# Shaders & post-processing

The image after the image: the post stack, bloom, tone mapping, grading, lens effects, depth of field, motion blur, screen-space reflections, toon looks and raymarched shapes.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [visual](../game-verify/visual.md); per engine: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [The post-processing stack](lessons/post-stack.md) (post-processing, post stack, post-process volume, uber pass, full-screen pass, Volume override) | the game looks flat and gray compared with screenshots from the engine; lights clip to flat white blobs; the UI glows or has grain on it |
| [HDR rendering and bloom](lessons/hdr-bloom.md) (glow, HDR, high dynamic range, Kawase blur, emissive glow, bloom threshold) | bright lights and the sun do not glow; bloom makes the whole image washed out or foggy; bright pixels flicker or sparkle with bloom on |
| [Tone mapping and exposure](lessons/tone-mapping.md) (ACES, AgX, Reinhard, Filmic, Khronos PBR Neutral, auto exposure) | bright areas are blown out to flat white; the image looks washed out and gray; bright blue or red lights change color when they get brighter |
| [Color grading with LUTs](lessons/color-grading.md) (LUT, lookup table, 3D LUT, color correction, Lift Gamma Gain, Color Lookup) | i want a cold teal look or a warm look for one level without changing every material; colors change when i apply a lut; lut makes dark areas band |
| [Sharpening after TAA](lessons/contrast-adaptive-sharpening.md) (contrast adaptive sharpening, CAS, FidelityFX CAS, sharpen filter, unsharp mask, TAA blur) | the image looks soft after turning on temporal anti-aliasing; sharpening makes bright and dark rims around edges; fine textures, wires and text look smeared |
| [Lens effects: chromatic aberration, vignette and grain](lessons/lens-effects.md) (chromatic aberration, color fringing, vignette, film grain, lens distortion, camera effects) | players complain the image looks blurry or broken at the edges; colored fringes on UI text; grain looks like dirt stuck on the screen |
| [Toon and cel shading](lessons/toon-shading.md) (cel shading, NPR, non-photorealistic rendering, anime shading, ramp texture, toon ramp) | i want my 3d game to look like a hand-drawn cartoon or anime; toon shadow edges are jagged or noisy on a character's face; the shadow color looks dirty or muddy |
| [Outlines](lessons/outline-rendering.md) (inverted hull, outline shader, edge detection, Sobel, jump flood, JFA) | i want an ink outline around my 3d characters; inverted hull outline has gaps at hard edges; screen-space outline draws lines across the floor at grazing angles |
| [Depth of field and bokeh](lessons/depth-of-field.md) (DOF, bokeh, circle of confusion, CoC, f-stop, aperture) | sharp character has a blurry halo around it; out-of-focus foreground has a hard cut-out edge; focus pumps or flickers when the camera moves |
| [Motion blur](lessons/motion-blur.md) (motion blur, velocity buffer, motion vectors, shutter angle, per-object motion blur, camera motion blur) | motion blur stops at the edge of moving objects; the whole screen smears for one frame after a camera cut; characters blur when they walk on the spot |
| [Screen-space reflections](lessons/screen-space-reflections.md) (SSR, screen-space reflections, stochastic SSR, SSSR, Hi-Z tracing, reflection probe fallback) | reflections disappear when looking down; reflections cut off at the screen edge; black holes in floor reflections |
| [Raymarching signed distance fields](lessons/raymarching-sdf.md) (sphere tracing, ray marching, Shadertoy, distance function, SDF shapes, Inigo Quilez) | i want a blobby shape that blends smoothly into another; need a shape that triangles cannot make without huge meshes; i want soft shadows or ao from a procedural shape |
