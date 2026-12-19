---
name: game-textures
description: "Textures: atlases, filtering, mipmaps, sRGB vs linear color, PBR and normal maps, height maps and signed distance fields. Use when importing textures or wiring materials to them, or when colors look washed out, textures shimmer or blur, or normal maps look wrong. Use it for small changes too: the lessons list import settings and engine traps. Not for pixel art scaling (use game-art-2d) or visible repetition across large surfaces (use game-materials)."
---

# Textures & materials

Sample an image, store surface detail and stream a world a tile at a time.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [visual](../game-verify/visual.md); per engine: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson. Not for pixel art scaling (use game-art-2d) or visible repetition across large surfaces (use game-materials).

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Texture filtering](lessons/texture-filtering.md) (texture_filter, point sampling, blurry pixel art, bilinear filtering, trilinear filtering, anisotropic filtering) | pixel art looks blurry; textures look blocky up close; floors smear at grazing angles |
| [Texture atlas](lessons/texture-atlas.md) (sprite atlas, texture packing, texture packer, AtlasTexture, batching sprites, atlas bleeding) | hundreds of draw calls for sprites or UI; batches break between sprites; edges bleed neighboring sprites |
| [Mipmaps](lessons/mipmaps.md) (mip maps, mip mapping, mip levels, mip bias, texture streaming, shimmering textures) | distant textures sparkle or shimmer; moire patterns on fences or tiles; UI looks blurry (mips on by mistake) |
| [Gamma and linear color](lessons/gamma-linear.md) (sRGB, linear color space, gamma correction, linear workflow, gamma 2.2, color space) | colors look washed out or too dark; lighting looks harsh with dark midtones and blown highlights; overlapping lights make a bright ring |
| [PBR maps](lessons/pbr-maps.md) (PBR, physically based rendering, metallic roughness, metallic smoothness, ORM texture, roughness map) | metal looks like plastic; materials look different under each light; baked shadows in textures |
| [Normal map](lessons/normal-map.md) (normal mapping, bump mapping, tangent space, DirectX vs OpenGL normal, green channel flip, Flip Green Channel) | bumps look inverted; seams visible on mirrored UVs; lighting looks wrong after baking |
| [Height maps](lessons/height-maps.md) (heightmap, terrain heightmap, displacement mapping, parallax occlusion mapping, POM, parallax mapping) | terrain looks like stair steps or terraces up close; lighting on terrain is flat or faceted along the triangle grid; bricks and cobbles look painted on at grazing angles |
| [Texture block compression](lessons/texture-compression.md) (BC1, BC5, BC7, DXT1, ASTC, block compression) | four by four color blocks in gradients; normal map looks worse after compression |
| [Texture streaming](lessons/texture-streaming.md) (mip streaming, residency budget, texture pool, texture pop-in) | blurry signs after a camera cut; high resolution mips repeatedly evicted |
| [Signed distance fields](lessons/signed-distance-fields.md) (SDF, distance field, SDF fonts, TextMesh Pro SDF, MSDF, multichannel signed distance field) | text looks blurry or blocky when the camera gets close; rounded corners on letters and icons that should be sharp; outlines that are cut off or uneven |
| [Virtual texturing](lessons/virtual-texturing.md) (sparse virtual textures, MegaTexture, page table, tile residency) | terrain pages flash old data; virtual texture cache thrashes after a teleport |
