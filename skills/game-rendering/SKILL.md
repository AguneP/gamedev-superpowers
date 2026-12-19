---
name: game-rendering
description: "3D rendering basics: cameras, transforms, normals, fragment shaders, quaternions, billboards, depth precision, BSP trees, anti-aliasing and shadow maps. Use when working on any of these, or for flicker, z-fighting, jagged edges, rotations that flip and broken shadows. Use it for small changes too: the lessons list starting values and engine traps."
---

# 3D graphics

Follow a triangle through a camera, test its depth and recover its surface.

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
| [From triangle to pixel](lessons/triangle-to-pixel.md) (graphics pipeline, clip space, depth test, rasterizer) | triangles pop at the edge of the viewport; hidden surfaces draw through opaque meshes |
| [Cameras and projection](lessons/camera-projection.md) (FOV, orthographic camera, perspective projection, frustum) | map tiles shrink in the distance; matching vertical field of view across cameras |
| [Coordinate spaces](lessons/coordinate-spaces.md) (model matrix, local to world, view matrix, socket transform) | attached effects drift on turns; a socket moves twice with its parent |
| [Normals](lessons/normals.md) (surface normal, normal vector, face normal, slope limit, floor angle, ground check) | bounces go the wrong way; character can walk up walls or slides off gentle slopes; lighting looks faceted or inverted |
| [Billboarding](lessons/billboarding.md) (billboard, billboard sprites, camera-facing, face camera, look at camera, Y-axis billboard) | health bars or name tags unreadable from some angles; trees made of quads look flat or turn edge-on; sprites roll strangely |
| [Fragment shader](lessons/fragment-shader.md) (pixel shader, Shader Graph, ShaderLab, HLSL, GLSL, spatial shader) | effect needs per-pixel animation (dissolve, scrolling, tint); GPU time dominated by pixel cost; effect looks different at other resolutions |
| [Shadow maps](lessons/shadow-maps.md) (shadow acne, peter panning, cascaded shadow maps, CSM, PCF, PCSS) | stripes or moiré on lit surfaces (shadow acne); shadows float away from objects (peter-panning); blocky, jagged shadow edges |
| [Quaternions](lessons/quaternions.md) (slerp, gimbal lock, Euler angles, rotation interpolation, FQuat, FRotator) | rotation flips or spins the long way when interpolating; gimbal lock at ±90° pitch; accumulated rotations drift and skew |
| [Anti-aliasing](lessons/anti-aliasing.md) (AA, MSAA, FXAA, SMAA, TAA, SSAA) | jagged, crawling edges when the camera moves; thin wires and fences flicker; image is blurry or ghosts behind moving objects |
| [Rasterization and barycentric coordinates](lessons/rasterization.md) (barycentrics, edge functions, top-left rule, perspective-correct interpolation) | double coverage on shared edges; textures warp across a slanted triangle |
| [Z-fighting](lessons/z-fighting.md) (depth fighting, z fighting, flickering surfaces, coplanar, reversed-Z, depth precision) | two surfaces flicker where they overlap; decals or coplanar faces flicker in stripes; distant geometry shimmers when the camera moves |
| [The visibility buffer](lessons/visibility-buffer.md) (primitive ID, deferred texturing, visibility pass, material resolve) | G-buffer bandwidth dominates; material resolve shows blurry seams |
| [BSP trees](lessons/bsp-trees.md) (BSP, binary space partitioning, BSP tree, Doom renderer, Quake BSP, painter's algorithm) | level compile takes minutes and the polygon count doubles after building; thin cracks or 'hall of mirrors' smearing where walls meet; moving doors or platforms need special-case code to draw and collide |
