---
name: game-rendering
description: "MUST read before working on 3D cameras, transforms, quaternions, depth precision, culling or anti-aliasing in a game. Also for flicker, z-fighting, jagged edges, rotations that flip and broken shadows. Use even for simple requests."
---

# 3D graphics

Depth, normals, rotations, shadows and edges.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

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
