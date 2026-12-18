# CRT blending and composite video

Also called: CRT, composite video, dither transparency, CRT shader, scanlines, NTSC filter.

Artists drew for the blur of the television, not for sharp pixels. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/crt-blending/

## Symptoms

- dithered waterfall looks striped
- retro art looks harsher than on original hardware
- CRT filter blurs everything

## Use it when

When making retro-styled games, porting or emulating old games, or remastering art drawn for televisions. Choose deliberately; mixing art made for both models in one game looks inconsistent.

## Do not use it when

Do not apply a CRT filter to UI text or modern high-resolution art. Do not rely on dither blending if players can turn the filter off; provide a non-dithered alternative or accept that look.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Decide the target display model for pixel art before production: crisp (integer scale, nearest filtering) or CRT-like (horizontal blur, scanlines, mask). If CRT-like, ship a shader with a horizontal low-pass of about 0.5–1 source pixel, optional scanlines, and an off switch; author dithered transparency only on layers that will be shown through it. If crisp, replace checkerboard and stripe transparency with real alpha or palette blends.

- **Unity:** Render the game to a low-resolution RenderTexture and apply the CRT pass as a full-screen blit (URP Full Screen Pass Renderer Feature) sized to the source resolution.
- **Unreal:** Render at the art resolution with a SceneCapture or screen percentage and apply a post-process material that samples neighbors in source-pixel units.
- **Godot:** Use a SubViewport at native resolution shown through a TextureRect with a canvas_item shader that blurs horizontally in source pixels.

## Traps

Blurring both axes, which smears the art instead of mimicking a scanline display. Shipping only the filtered mode, which some players dislike. Using stripe or checkerboard transparency in a crisp-pixel game and calling it retro. Applying the filter at the output resolution instead of relative to source pixels, so the blur changes with window size.

## Check that it worked

Capture the dithered region with the filter on and measure the contrast of the stripe pattern (difference between neighboring columns divided by the mean); it should drop below about 10%. Toggle the filter and confirm the image without it still reads. Check that the blur width stays the same at 1×, 2× and 4× window scale.

## In VR

CRT filters on in-world screens in VR are a good touch; keep scanlines subtle because they alias with the headset's own pixel grid.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Transparency (A Guide to the Graphics of the Sega Mega Drive / Genesis)](https://rasterscroll.com/mdgraphics/graphical-effects/transparency/) (Raster Scroll, ongoing). How Mega Drive games faked transparency with dithering that composite video blended.
- [Developers Speak on Designing Game Artwork for CRTs](https://crtdatabase.com/articles/art-design) (CRT Database, ongoing). Quotes from artists of the era on drawing for televisions.
- [CRT shaders](https://docs.libretro.com/shader/crt/) (Libretro, docs). The shader families emulators use to model CRT blur, scanlines and masks.
- [slang-shaders](https://github.com/libretro/slang-shaders) (Libretro, GitHub). Source of widely used CRT and NTSC shaders to study or adapt.
