---
name: game-textures
description: "MUST read before writing or changing game code for: textures, import settings, normal maps, mipmaps, atlases, sRGB. Do not skip because the task looks simple or familiar; default code misses what this holds. Read before importing textures, setting up materials, atlases or mipmaps, or wiring PBR and normal maps, in any engine (Godot, Unity, Unreal, three.js, custom), even when the request looks simple. Also when colors look washed out (sRGB vs linear), textures shimmer, blur or tile visibly."
---

# Textures & materials

Pack, filter and combine textures to describe surface materials.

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
| [Texture atlas](lessons/texture-atlas.md) (sprite atlas, texture packing, texture packer, AtlasTexture, batching sprites, atlas bleeding) | hundreds of draw calls for sprites or UI; batches break between sprites; edges bleed neighboring sprites |
| [Texture filtering](lessons/texture-filtering.md) (texture_filter, point sampling, blurry pixel art, bilinear filtering, trilinear filtering, anisotropic filtering) | pixel art looks blurry; textures look blocky up close; floors smear at grazing angles |
| [Mipmaps](lessons/mipmaps.md) (mip maps, mip mapping, mip levels, mip bias, texture streaming, shimmering textures) | distant textures sparkle or shimmer; moire patterns on fences or tiles; UI looks blurry (mips on by mistake) |
| [Gamma and linear color](lessons/gamma-linear.md) (sRGB, linear color space, gamma correction, linear workflow, gamma 2.2, color space) | colors look washed out or too dark; lighting looks harsh with dark midtones and blown highlights; overlapping lights make a bright ring |
| [PBR maps](lessons/pbr-maps.md) (PBR, physically based rendering, metallic roughness, metallic smoothness, ORM texture, roughness map) | metal looks like plastic; materials look different under each light; baked shadows in textures |
| [Normal map](lessons/normal-map.md) (normal mapping, bump mapping, tangent space, DirectX vs OpenGL normal, green channel flip, Flip Green Channel) | bumps look inverted; seams visible on mirrored UVs; lighting looks wrong after baking |
| [Height maps](lessons/height-maps.md) (heightmap, terrain heightmap, displacement mapping, parallax occlusion mapping, POM, parallax mapping) | terrain looks like stair steps or terraces up close; lighting on terrain is flat or faceted along the triangle grid; bricks and cobbles look painted on at grazing angles |
| [Signed distance fields](lessons/signed-distance-fields.md) (SDF, distance field, SDF fonts, TextMesh Pro SDF, MSDF, multichannel signed distance field) | text looks blurry or blocky when the camera gets close; rounded corners on letters and icons that should be sharp; outlines that are cut off or uneven |
