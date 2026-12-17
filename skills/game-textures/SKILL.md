---
name: game-textures
description: "MUST read before importing game textures, setting up atlases or mipmaps, or wiring PBR and normal maps. Also when colors look washed out (sRGB vs linear), textures shimmer, blur or tile visibly. Use even for simple requests."
---

# Textures & materials

Pack, filter and combine textures to describe surface materials.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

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
