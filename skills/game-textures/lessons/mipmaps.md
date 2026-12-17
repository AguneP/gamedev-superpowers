# Mipmaps

Also called: mip maps, mip mapping, mip levels, mip bias, texture streaming, shimmering textures, sparkling distant textures, texture aliasing, Mipmap Streaming, mip chain, texture memory, mipmapping.

A floor tile far away may cover one pixel of the screen while its texture has thousands. The GPU reads a few of them and ignores the rest, and as the camera moves it reads different ones, so the floor sparkles. Mipmaps are ready-made smaller copies: half size, quarter size, and so on down to one pixel. The GPU picks the copy that matches. The full set of smaller copies costs only a third more memory.

**Read first** [Pyramidal Parametrics](https://doi.org/10.1145/964967.801126) by Lance Williams. The paper that introduced mipmaps ('multum in parvo') and trilinear interpolation between levels.

## When to use it

Use them for nearly everything in a 3D scene. Turn them off for interface art, pixel art and lookup tables. Besides looking better, they are faster, because the GPU reads small textures that fit its cache.

## When not to use it

Do not turn on mipmaps for UI, pixel art, lookup or data textures, or a 2D game with a fixed camera where textures are always seen at 1:1: they cost about a third more memory for nothing. If a road looks blurry at a low angle, turn on anisotropic filtering first rather than removing mipmaps or using a negative bias. Shimmer on geometry edges or specular highlights is aliasing, not a mipmap problem. For cutout leaves and fences, preserve coverage or they thin out with distance.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Generate mipmaps for every texture on a 3D surface. Blend between levels with trilinear filtering. Turn on anisotropic filtering, 4x or 8x, for floors, roads and walls seen at an angle. Average color textures in linear light, and renormalize the normal maps at each level.

- **Unity:** Import: Generate Mip Maps, Mip Maps Preserve Coverage for alpha-tested, Aniso Level; Mipmap Streaming to save memory.
- **Unreal:** Mip Gen Settings per texture; Texture Streaming pool (r.Streaming.PoolSize); 'Required Texture Resolution' view mode.
- **Godot:** Import > Mipmaps > Generate; Texture filter *_MIPMAPS_ANISOTROPIC on the material.

## Symptoms

- distant textures sparkle or shimmer
- moire patterns on fences or tiles
- UI looks blurry (mips on by mistake)

## Mistakes to avoid

Blaming mipmaps for a blurry road; turn on anisotropic filtering first. Forcing sharper levels with a negative bias, which brings the sparkle back. Using them on leaves and fences without care: the cutout gets thinner at each level and trees go bald in the distance. Packing an atlas with tight gaps, so neighbors mix at small sizes.

## Check that it worked

Move the camera slowly along a floor for 2 s, capture frames, and compute the frame-to-frame pixel difference over a distant region: it should drop sharply with mipmaps on compared to off. Print texture memory and assert it grows by about 1.33x with the full chain. Use the engine's mip view (Unity Scene view Mipmaps, Unreal Required Texture Resolution) to see that textures pick sensible levels. For foliage, count opaque pixels at 1 m and at 100 m and assert coverage is within about 10%.

## In VR

Aliasing and shimmer are far more noticeable in a headset because the head never stops moving. Always mip world textures, preserve alpha coverage for foliage, and use a slight negative mip bias only if you also have MSAA/TAA.

## Sources

- [Pyramidal Parametrics](https://doi.org/10.1145/964967.801126) (Lance Williams, 1983). The paper that introduced mipmaps ('multum in parvo') and trilinear interpolation between levels.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, §6.2.2 Minification (mipmapping, anisotropic filtering)). How the GPU picks a mip level from screen-space derivatives and what anisotropic filtering adds.
- [Computing Alpha Mipmaps](http://the-witness.net/news/2010/09/computing-alpha-mipmaps/) (Ignacio Castaño, 2010). Why foliage and fences disappear in the distance and how to preserve alpha coverage per mip.
- [Ray Tracing Gems: High-Quality and Real-Time Rendering with DXR and Other APIs](https://link.springer.com/book/10.1007/978-1-4842-4427-2) (Eric Haines, Tomas Akenine-Möller (eds.), 2019, Ch. 20 Texture Level of Detail Strategies for Real-Time Ray Tracing). Ray cones and ray differentials pick a mip level when there are no screen-space derivatives.
- [Ray Tracing Gems II: Next Generation Real-Time Rendering with DXR, Vulkan, and OptiX](https://link.springer.com/book/10.1007/978-1-4842-7185-8) (Adam Marrs, Peter Shirley, Ingo Wald (eds.), 2021, Ch. 7 Texture Coordinate Gradients Estimation for Ray Cones; Ch. 10 Refraction Ray Cones for Texture Level of Detail). Getting texture gradients, and so a mip level, for rays that do not come from the camera.
- [GPU Gems 2: Programming Techniques for High-Performance Graphics and General-Purpose Computation](https://developer.nvidia.com/gpugems/gpugems2/copyright) (Matt Pharr (ed.), 2005, Ch. 28 Mipmap-Level Measurement). A way to measure which mip levels are actually sampled, so you can size textures to what is seen.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/mipmaps

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
