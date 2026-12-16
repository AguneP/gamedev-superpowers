# Integer pixel scaling

Nearest sampling keeps edges hard. It cannot divide a display pixel in half. At 2.5×, two source columns must share five output columns, so one gets two and the other three. The bar under each character shows the width of every column.

## When to use it

Use this for low-resolution sprites with deliberate one-pixel outlines.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Use nearest sampling. For a viewport that fits the base image, take the floor of the smaller width and height ratios, then center the integer-scaled result.

- **Unity:** Use a Pixel Perfect Camera and match the sprite pixels per unit.
- **Unreal:** Render to a fixed-size target and present with nearest sampling at whole multiples.
- **Godot:** Use viewport stretch mode and integer stretch scale mode.

## Symptoms

- Pixel art shimmers
- Sprite outlines have uneven widths

## Mistakes to avoid

Turning off filtering but still stretching to fill a fractional viewport.

## In VR

Check the final projected size. A tilted world-space panel cannot guarantee integer screen pixels.

## Sources

- [Multiple resolutions](https://docs.godotengine.org/en/stable/tutorials/rendering/multiple_resolutions.html) (Godot contributors, Integer scaling). See examples of uneven pixel sizes and integer scaling.
- [2D Pixel Perfect](https://docs.unity3d.com/Packages/com.unity.2d.pixel-perfect@latest) (Unity Technologies, Overview & Assets Pixels Per Unit). Walks through integer upscaling, snap-to-pixel cameras and avoiding sub-pixel shimmer.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Chapter 6, Magnification & Point Sampling). Explains nearest-neighbour sampling and why non-integer ratios produce uneven texel footprints.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/pixel-scaling
