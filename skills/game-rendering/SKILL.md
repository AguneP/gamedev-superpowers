---
name: game-rendering
description: "Use when writing shaders, cameras or 3D transforms, or fixing flickering surfaces, wrong lighting, jagged edges, gimbal lock or bad shadows."
---

# 3D graphics

Depth, normals, rotations, shadows and edges.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Normals](lessons/normals.md) (surface normal, normal vector, face normal, slope limit, floor angle, ground check) | bounces go the wrong way; character can walk up walls or slides off gentle slopes; lighting looks faceted or inverted |
| [Fragment shader](lessons/fragment-shader.md) (pixel shader, Shader Graph, ShaderLab, HLSL, GLSL, spatial shader) | effect needs per-pixel animation (dissolve, scrolling, tint); GPU time dominated by pixel cost; effect looks different at other resolutions |
| [Quaternions](lessons/quaternions.md) (slerp, gimbal lock, Euler angles, rotation interpolation, FQuat, FRotator) | rotation flips or spins the long way when interpolating; gimbal lock at ±90° pitch; accumulated rotations drift and skew |
| [Billboarding](lessons/billboarding.md) (billboard, billboard sprites, camera-facing, face camera, look at camera, Y-axis billboard) | health bars or name tags unreadable from some angles; trees made of quads look flat or turn edge-on; sprites roll strangely |
| [Z-fighting](lessons/z-fighting.md) (depth fighting, z fighting, flickering surfaces, coplanar, reversed-Z, depth precision) | two surfaces flicker where they overlap; decals or coplanar faces flicker in stripes; distant geometry shimmers when the camera moves |
| [Anti-aliasing](lessons/anti-aliasing.md) (AA, MSAA, FXAA, SMAA, TAA, SSAA) | jagged, crawling edges when the camera moves; thin wires and fences flicker; image is blurry or ghosts behind moving objects |
| [Shadow maps](lessons/shadow-maps.md) (shadow acne, peter panning, cascaded shadow maps, CSM, PCF, PCSS) | stripes or moiré on lit surfaces (shadow acne); shadows float away from objects (peter-panning); blocky, jagged shadow edges |
| [BSP trees](lessons/bsp-trees.md) (BSP, binary space partitioning, BSP tree, Doom renderer, Quake BSP, painter's algorithm) | level compile takes minutes and the polygon count doubles after building; thin cracks or 'hall of mirrors' smearing where walls meet; moving doors or platforms need special-case code to draw and collide |
