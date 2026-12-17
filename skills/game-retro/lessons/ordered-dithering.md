# Dithering: ordered, error diffusion and blue noise

Also called: Bayer matrix, Bayer dithering, Floyd-Steinberg, error diffusion, blue noise, dither pattern, dither, screen-door transparency, alpha hash, color banding, debanding, Return of the Obra Dinn.

Dithering lets a few colors pass for many. You cannot show 40% gray with black and white alone, but you can show a pattern of pixels whose average is 40% gray, and the eye does the mixing. There are three families. Ordered dithering compares each pixel with a threshold map tiled across the screen; a Bayer matrix makes a regular crosshatch that is cheap, parallel and identical every frame. Error diffusion, such as Floyd-Steinberg, rounds one pixel and pushes the leftover error onto its unvisited neighbours; it looks best on still images, but every pixel depends on the ones before it, so it is serial and a small change anywhere ripples onward. Blue noise is also a threshold map, with its energy pushed to high frequencies, so it shows no grid and no clumps. Dithering is not only for 1-bit art. A little noise added before rounding hides banding in 8-bit gradients and HDR skies, and comparing alpha with a threshold gives sort-free screen-door transparency. The hard part in games is stability: if the pattern is glued to the screen while objects move, it swims. Return of the Obra Dinn solved that with several tuned patterns, which is why it is the reference to read.

**Read first** [Ditherpunk: the article I wish I had about monochrome image dithering](https://surma.dev/things/ditherpunk/) by Surma. The clearest walk through thresholding, white noise, Bayer, blue noise and error diffusion with working code and side-by-side images, built around how Obra Dinn does it.

## When to use it

Use it for hard color limits (1-bit, 4-bit, CGA or Game Boy looks), to hide banding in dark gradients, fog and HDR output (noise of about one step before rounding to 8 bits), and for cheap transparency or LOD cross-fades with no sorting. Do NOT use ordered or error-diffusion dithering to get smooth shades on a high-resolution display that moves: it shimmers when the camera pans, and temporal anti-aliasing then smears it. For banding, add blue noise of about one least-significant bit, or render in higher precision. Run Floyd-Steinberg only on baked images, never per frame.

## When not to use it

Do not dither to get smooth shading on a modern display: it adds a pattern that shimmers when the camera moves and fights temporal anti-aliasing. If the goal is only to hide banding, add blue or triangular noise of about one step before the final 8-bit rounding, or render in higher precision. If the goal is transparency, try alpha blending with a sort or order-independent technique first. Choose visible dithering only when it is part of the art direction, such as a 1-bit or retro look, and budget time for making it stable.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Write a dither post-process with a mode switch: off, Bayer 4x4, Bayer 8x8, blue noise (a tileable 64x64 or 128x128 texture) and, for stills only, Floyd-Steinberg. Input is a float image in 0..1, output is quantized to N levels per channel (N from 2 to 16). Ordered form: out = floor(v * (N - 1) + threshold[x mod S, y mod S]) / (N - 1), with the threshold map in 0..1. Add a toggle that anchors the map to screen pixels or offsets it by an object or world coordinate. Add two debug views: the quantization error, and the difference between two frames with the camera moved by one pixel.

- **Unity:** Shader Graph has a Dither node (screen-space Bayer) for alpha clip and screen-door fades. In Unity 6 URP, the camera Dithering option adds noise before the 8-bit output to reduce banding, and the URP asset Quality section has LOD Cross Fade with a Bayer or Blue Noise dithering type. Dithered looks need Point filtering and a pixel-perfect render scale or the pattern blurs.
- **Unreal:** Materials have the DitherTemporalAA node and a Dithered LOD Transition option, and Masked materials can use dithered opacity; these only look smooth with TAA or TSR running, and look grainy with anti-aliasing off. A 1-bit or palette-dither look is a post process material that thresholds against a Bayer or blue noise texture sampled at screen pixel coordinates.
- **Godot:** BaseMaterial3D Transparency > Alpha Hash is dithered transparency, and Distance Fade has Pixel Dither and Object Dither modes. Project Settings > Rendering > Anti Aliasing > Quality > Use Debanding (Viewport.use_debanding) adds dither to hide banding. For stylized 1-bit looks, run a canvas_item or spatial post-process shader on the screen texture, with the viewport scaled by whole numbers.

## Symptoms

- gradients show visible bands in fog, sky or dark scenes
- want a 1-bit or limited-palette look in a 3D game
- dither pattern swims or shimmers when the camera moves
- alpha transparency needs sorting and looks wrong
- LOD switch pops and needs a cross-fade without blending

## Mistakes to avoid

Dithering in the wrong space: thresholds applied to sRGB-encoded values make the pattern's average brightness wrong, so work in linear light and encode afterwards, or accept the shift on purpose. Using white noise (a fresh random number per pixel) where Bayer or blue noise would do: it clumps and, if redrawn every frame, it twinkles. Scaling a dithered image with filtering or by a fractional factor, which turns the pattern into mush; render at low resolution and upscale by whole numbers with nearest sampling. Running error diffusion every frame: its serial dependency is slow on a GPU and any change boils the whole image after it. Using a blue noise texture that does not tile, which leaves a visible seam every 64 pixels. Adding the noise before tone mapping or before sRGB encoding instead of as the very last step before rounding to the display format.

## Check that it worked

Render two frames with the camera panned by one pixel and count the output pixels that changed. For an anchored pattern on a flat shaded wall, the changed fraction should be near the fraction of source pixels that changed; a swimming pattern changes most of the dithered pixels (log the fraction, and treat under 5% on a flat wall as a pass). To check banding, render a black-to-white gradient across 1024 pixels at 8 bits with and without noise and print the longest run of identical values; dithering should break runs down to 1 or 2 pixels. Average a 64x64 dithered gray patch and assert it is within 1% of the input value.

## Variants

Dither methods, oldest or simplest first.

- **Ordered (Bayer matrix)** (1973): Compare each pixel with a small tiled threshold matrix. Cost: One lookup per pixel, fully parallel. Good: Stable between frames, fast, looks deliberate. Watch out: A visible crosshatch, repetitive at low levels.
- **Error diffusion (Floyd-Steinberg)** (1976): Round a pixel and push the error to its unvisited neighbours. Cost: Serial pass over the image. Good: Best look on still images. Watch out: Boils when the image changes; cannot run per pixel in parallel.
- **Blue noise mask** (1993): Compare with a precomputed texture whose noise has no low frequencies. Cost: One texture read. Good: No grid, no clumps, as cheap as ordered. Watch out: Needs a tileable texture; looks grainy at low levels.
- **Arbitrary-palette ordered dither** (2011): Mix the two or three nearest palette colors with a threshold map when levels are not evenly spaced. Cost: A few palette searches per pixel. Good: Works with fixed console palettes and stays stable. Watch out: Slower than uniform quantization.

## In VR

A pattern fixed to the display swims against the world every time the head moves, and the dots are tiny in a headset. Anchor the pattern to the world or the object, keep dots at least 2 to 3 pixels apart, and prefer dithered transparency only with MSAA or TAA on, since stereo shimmer is very visible.

## Sources

- [Ditherpunk: the article I wish I had about monochrome image dithering](https://surma.dev/things/ditherpunk/) (Surma, 2021). The clearest walk through thresholding, white noise, Bayer, blue noise and error diffusion with working code and side-by-side images, built around how Obra Dinn does it.
- [Return of the Obra Dinn devlog: dithering](https://forums.tigsource.com/index.php?topic=40832.msg1363742#msg1363742) (Lucas Pope, 2017). The game developer's own account: an 8x8 Bayer matrix and a 128x128 blue noise field, why a fixed screen pattern swims under camera motion, and the compromises made to hold it still. The forum may refuse automated fetches; it opens in a normal browser.
- [Free blue noise textures](https://momentsingraphics.de/BlueNoise.html) (Christoph Peters, 2016). Ready-made tileable blue noise textures, the void-and-cluster method that makes them, and where they help in a renderer.
- [Banding in Games: A Noisy Rant](http://loopit.dk/banding_in_games.pdf) (Mikkel Gjoel, 2016). Where banding in 8-bit games comes from and how a small triangular noise before the final rounding removes it.
- [Dithering part three: real world 2D quantization dithering](https://www.bartwronski.com/2016/10/30/dithering-part-three-real-world-2d-quantization-dithering/) (Bart Wronski, 2016). Compares ordered, blue-noise and error-diffusion dithers for real image quantization, with the cost and the artefacts of each.
- [Joel Yliluoma's arbitrary-palette positional dithering algorithm](https://bisqwit.iki.fi/story/howto/dither/jy/) (Joel Yliluoma, 2011). How to do ordered dithering when the palette is not evenly spaced, such as the fixed colors of old consoles, and why it stays stable between frames.
- [Dither node](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.0/manual/Dither-Node.html) (Unity Technologies, 2024). The built-in screen-space Bayer dither, used both to hide banding and to fake transparency on opaque objects.
- [Standard Material 3D and ORM Material 3D: Alpha Hash](https://docs.godotengine.org/en/stable/tutorials/3d/standard_material_3d.html) (Godot contributors, 2025). Godot's dithered transparency mode, which is all-or-nothing per pixel but needs no sorting and still casts shadows.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/ordered-dithering

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
