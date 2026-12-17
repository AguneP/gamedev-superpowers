---
name: game-textures
description: "Use when setting up materials, texture import settings, atlases, mipmaps, PBR or normal maps, or when colors look washed out or textures shimmer."
---

# Textures & materials

Pack, filter and combine textures to describe surface materials.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Texture atlas](lessons/texture-atlas.md) (sprite atlas, texture packing, texture packer, AtlasTexture, batching sprites, atlas bleeding) | hundreds of draw calls for sprites or UI; batches break between sprites; edges bleed neighboring sprites |
| [Texture filtering](lessons/texture-filtering.md) (texture_filter, point sampling, blurry pixel art, bilinear filtering, trilinear filtering, anisotropic filtering) | pixel art looks blurry; textures look blocky up close; floors smear at grazing angles |
| [Mipmaps](lessons/mipmaps.md) (mip maps, mip mapping, mip levels, mip bias, texture streaming, shimmering textures) | distant textures sparkle or shimmer; moire patterns on fences or tiles; UI looks blurry (mips on by mistake) |
| [Gamma and linear color](lessons/gamma-linear.md) (sRGB, linear color space, gamma correction, linear workflow, gamma 2.2, color space) | colors look washed out or too dark; lighting looks harsh with dark midtones and blown highlights; overlapping lights make a bright ring |
| [PBR maps](lessons/pbr-maps.md) (PBR, physically based rendering, metallic roughness, metallic smoothness, ORM texture, roughness map) | metal looks like plastic; materials look different under each light; baked shadows in textures |
| [Normal map](lessons/normal-map.md) (normal mapping, bump mapping, tangent space, DirectX vs OpenGL normal, green channel flip, Flip Green Channel) | bumps look inverted; seams visible on mirrored UVs; lighting looks wrong after baking |
| [Height maps](lessons/height-maps.md) (heightmap, terrain heightmap, displacement mapping, parallax occlusion mapping, POM, parallax mapping) | terrain looks like stair steps or terraces up close; lighting on terrain is flat or faceted along the triangle grid; bricks and cobbles look painted on at grazing angles |
| [Signed distance fields](lessons/signed-distance-fields.md) (SDF, distance field, SDF fonts, TextMesh Pro SDF, MSDF, multichannel signed distance field) | text looks blurry or blocky when the camera gets close; rounded corners on letters and icons that should be sharp; outlines that are cut off or uneven |
