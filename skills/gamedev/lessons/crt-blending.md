# CRT blending and composite video

Also called: CRT, composite video, dither transparency, CRT shader, scanlines, NTSC filter.

Artists drew for the blur of the television, not for sharp pixels. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/crt-blending/

## Symptoms

- dithered waterfall looks striped
- retro art looks harsher than on original hardware
- CRT filter blurs everything

## Use it when

When making retro-styled games, porting or emulating old games, or remastering art drawn for televisions. Choose deliberately; mixing art made for both models in one game looks inconsistent.

## Not when

Do not apply a CRT filter to UI text or modern high-resolution art. Do not rely on dither blending if players can turn the filter off; provide a non-dithered alternative or accept that look.

## Targets and checks

Capture the dithered region with the filter on and measure the contrast of the stripe pattern (difference between neighboring columns divided by the mean); it should drop below about 10%. Toggle the filter and confirm the image without it still reads. Check that the blur width stays the same at 1×, 2× and 4× window scale. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Decide the target display model for pixel art before production: crisp (integer scale, nearest filtering) or CRT-like (horizontal blur, scanlines, mask). If CRT-like, ship a shader with a horizontal Gaussian low-pass with a sigma of about 1 source pixel (0.5 leaves the stripes clearly visible), optional scanlines, and an off switch; author dithered transparency only on layers that will be shown through it. If crisp, replace checkerboard and stripe transparency with real alpha or palette blends.

- **Unity:** Render the game to a low-resolution RenderTexture and apply the CRT pass as a full-screen blit (URP Full Screen Pass Renderer Feature) sized to the source resolution.
- **Unreal:** Render at the art resolution with a SceneCapture or screen percentage and apply a post-process material that samples neighbors in source-pixel units.
- **Godot:** Use a SubViewport at native resolution shown through a TextureRect with a canvas_item shader that blurs horizontally in source pixels.

## Traps

Blurring both axes, which smears the art instead of mimicking a scanline display. Shipping only the filtered mode, which some players dislike. Using stripe or checkerboard transparency in a crisp-pixel game and calling it retro. Applying the filter at the output resolution instead of relative to source pixels, so the blur changes with window size.

## In VR

CRT filters on in-world screens in VR are a good touch; keep scanlines subtle because they alias with the headset's own pixel grid.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Transparency (A Guide to the Graphics of the Sega Mega Drive / Genesis)](https://rasterscroll.com/mdgraphics/graphical-effects/transparency/) (Raster Scroll, ongoing). How Mega Drive games faked transparency with dithering that composite video blended.
- [Developers Speak on Designing Game Artwork for CRTs](https://crtdatabase.com/articles/art-design) (CRT Database, ongoing). Quotes from artists of the era on drawing for televisions.
- [CRT shaders](https://docs.libretro.com/shader/crt/) (Libretro, docs). The shader families emulators use to model CRT blur, scanlines and masks.
- [slang-shaders](https://github.com/libretro/slang-shaders) (Libretro, GitHub). Source of widely used CRT and NTSC shaders to study or adapt.

Shipped games:

- **Streets of Rage 2**: The design documents told artists to draw 107×100 pixels to get a square. Spotlights are a checkerboard of solid and clear pixels that a television blends into a see-through beam, and bold colors plus that bleed gave the picture contrast. [3Dベア・ナックルＩＩ配信記念特別企画【パート１】](http://ancgames.blog28.fc2.com/blog-entry-55.html)
