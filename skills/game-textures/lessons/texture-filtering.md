# Texture filtering

Also called: texture_filter, point sampling, blurry pixel art, bilinear filtering, trilinear filtering, anisotropic filtering, AF, nearest vs linear, sampler state, pixelated textures, Filter Mode Point, nearest neighbor.

Draw a 16 pixel robot at 80 pixels and the GPU has to invent the rest. Nearest filtering repeats the closest pixel and keeps hard squares. Linear filtering mixes the four closest and gives a soft picture. Pixel art wants the first and photos want the second. Trouble starts at sizes such as 5.5 times, where nearest makes some squares 5 wide and others 6, and they crawl as the robot moves. The demo starts at 5.5. Look at the eyes, then try 5.

**Read first** [Fundamentals of Texture Mapping and Image Warping](https://www.cs.cmu.edu/~ph/texfund/texfund.pdf) by Paul S. Heckbert. Why texture sampling is a resampling problem, and how point, bilinear and elliptical filters (the basis of anisotropic filtering) relate.

## When to use it

Check it on every import, because most engines default to linear and turn pixel art into a blur. Use nearest also for textures that store data, such as IDs or lookup tables, where a mix of two values means nothing.

## When not to use it

Do not change filter settings on textures that already look right. Check them where they are wrong: pixel art often arrives with the default linear filter and goes blurry, so set point (nearest) with no mipmaps and no compression. Do not use nearest for painted or photographic 3D textures; distant shimmer there is a mipmap and anisotropic filtering job, not a filter-mode job. Do not blame the filter for pixel art that shimmers while moving; snap the position to the art grid. For a fractional scale, draw at the whole number below with nearest, then stretch.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Choose the filter per texture. For pixel art use nearest, no mipmaps, no compression, and scale by whole numbers. For painted or photographed textures use linear with mipmaps. When pixel art must scale by a fraction, draw it at the whole number below with nearest, then stretch the result with linear.

- **Unity:** Texture import: Filter Mode Point / Bilinear / Trilinear, Aniso Level; for pixel art also Compression None and mips off.
- **Unreal:** Texture Group '2D Pixels (unfiltered)' or Filter = Nearest; anisotropy via r.MaxAnisotropy and the sampler.
- **Godot:** CanvasItem.texture_filter = NEAREST (project default under rendering/textures/canvas_textures); 3D: BaseMaterial3D.texture_filter.

## Symptoms

- pixel art looks blurry
- textures look blocky up close
- floors smear at grazing angles

## Mistakes to avoid

Mixing pixel art of different scales on one screen. Moving the sprite by fractions of a pixel and blaming the filter for the shimmer; round the position to the art's own grid. Expecting linear filtering to calm a distant floor, when that is the job of mipmaps. Compressing pixel art as if it were a photo, which adds colored dirt around edges.

## Check that it worked

Print the filter mode, mipmap and compression setting of each pixel-art texture and assert point, off, none. Screenshot the sprite at 5x and at 5.5x and assert at 5x each source pixel is a block of equal size and the set of colors in the screenshot is a subset of the source palette (no blended colors). Move the sprite in 0.1 px steps for 2 s and assert no new colors appear.

## In VR

Floors and walls are seen at grazing angles all the time in VR; use anisotropic filtering (8x–16x) on them. Nearest filtering shimmers badly with head motion.

## Shipped games

- **Half-Life 2 (2004)**: Valve stored a distance field in a texture's alpha and alpha-tested it, getting sharp text and decals from tiny textures. Outlines and glows cost almost nothing, and it runs on any GPU that supports alpha testing. [Improved Alpha-Tested Magnification for Vector Textures and Special Effects](https://cdn.fastly.steamstatic.com/apps/valve/2007/SIGGRAPH2007_AlphaTestedMagnification.pdf)

## Sources

- [Fundamentals of Texture Mapping and Image Warping](https://www.cs.cmu.edu/~ph/texfund/texfund.pdf) (Paul S. Heckbert, 1989). Why texture sampling is a resampling problem, and how point, bilinear and elliptical filters (the basis of anisotropic filtering) relate.
- [Survey of Texture Mapping](https://doi.org/10.1109/MCG.1986.276672) (Paul S. Heckbert, 1986). Short overview of the mapping and filtering choices.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, §6.2.1 Magnification, §6.2.2 Minification). Nearest, bilinear, trilinear and anisotropic filtering, with images.
- [Physically Based Rendering, 4th ed.](https://pbr-book.org/) (Pharr, Jakob, Humphreys, 2023, Texture sampling and antialiasing (Ch. 10 Textures and Materials)). Rigorous treatment of filter footprints and ray differentials.
- [Improved Alpha-Tested Magnification for Vector Textures and Special Effects](https://cdn.fastly.steamstatic.com/apps/valve/2007/SIGGRAPH2007_AlphaTestedMagnification.pdf) (Chris Green, 2007). Store a distance field in a low-res texture's alpha, then alpha-test it: sharp text and decals from tiny textures, plus cheap outlines and glows.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/texture-filtering

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
