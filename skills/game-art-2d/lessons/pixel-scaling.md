# Integer pixel scaling

Also called: pixel perfect, Pixel Perfect Camera, integer scaling, nearest neighbor scaling, uneven pixels, pixel art scaling, non-integer scaling, pixel shimmer, integer stretch scale, crisp pixels, viewport stretch mode, pixel snapping.

Keep every texel the same width on screen. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/pixel-scaling/

## Symptoms

- Pixel art shimmers
- Sprite outlines have uneven widths

## Use it when

Use this for low-resolution sprites with deliberate one-pixel outlines.

## Do not use it when

Don't force integer scaling for games that are not pixel art (filtered 3D, high-resolution or vector art). Don't force it when window sizes are unknown and the black bars would be large, as on many phones and ultrawide monitors. Rotated or smoothly scaled sprites and sub-pixel camera moves are part of some looks and conflict with it. In those cases scale to fit with filtering, or render at a larger internal resolution.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Use nearest sampling. For a viewport that fits the base image, take the floor of the smaller width and height ratios, then center the integer-scaled result.

- **Unity:** Use a Pixel Perfect Camera and match the sprite pixels per unit.
- **Unreal:** Render to a fixed-size target and present with nearest sampling at whole multiples.
- **Godot:** Use viewport stretch mode and integer stretch scale mode.

## Traps

Turning off filtering but still stretching to fill a fractional viewport.

## Check that it worked

Write a function that picks the scale and assert the results for a 320×180 base across common window sizes: 1280×720 gives 4, 1366×768 gives 4, 1920×1080 gives 6, 2560×1440 gives 8, 3440×1440 gives 8. Assert the centred image's offsets are whole pixels. Screenshot a one-pixel-wide line at each size and print the output width of every source column; they must all equal the scale factor. Move the camera by fractional amounts and check nothing shimmers, snapping the camera to whole source pixels if it does.

## In VR

Check the final projected size. A tilted world-space panel cannot guarantee integer screen pixels.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Multiple resolutions](https://docs.godotengine.org/en/stable/tutorials/rendering/multiple_resolutions.html) (Godot contributors, Integer scaling). See examples of uneven pixel sizes and integer scaling.
- [2D Pixel Perfect](https://docs.unity3d.com/Packages/com.unity.2d.pixel-perfect@latest) (Unity Technologies, Overview & Assets Pixels Per Unit). Walks through integer upscaling, snap-to-pixel cameras and avoiding sub-pixel shimmer.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Chapter 6, Magnification & Point Sampling). Explains nearest-neighbour sampling and why non-integer ratios produce uneven texel footprints.
- [Choosing the resolution of your 2D art assets](https://unity.com/blog/engine-platform/choosing-the-resolution-of-your-2d-art-assets) (Unity, blog). Reference resolutions, pixels per unit and scaling for 2D games.
