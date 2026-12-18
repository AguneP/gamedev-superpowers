# Palette ramps and hue shifting

Also called: color ramp, hue shifting, palette, pixel art shading, chroma.

Shade by turning the hue, not only by adding black. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/palette-ramps/

## Symptoms

- shadows look gray and muddy
- sprites look flat
- palette keeps growing
- objects look lit by different lights

## Use it when

For any limited-palette art: pixel art, low-poly with flat colors, UI icons, and lookup-table color grading. Use a larger shift for hard, shiny materials and a smaller one for soft materials like skin and cloth.

## Do not use it when

Do not hue-shift a deliberately monochrome style (Game Boy greens, 1-bit) or a photographic look. Avoid big shifts on skin tones, which turn ill quickly.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Build each material ramp with 4–6 steps at least 10 L* apart. Rotate hue 10–20° per step: darker steps toward blue or violet, lighter steps toward yellow or orange; keep chroma higher in the midtones than at the ends. Share dark and light steps between ramps where possible to keep the palette small. Store the palette as data (an image strip or JSON) and validate every sprite against it in the import step.

- **Unity:** Import sprites with Filter Mode Point and Compression None so ramp colors stay exact; keep the master palette as a small texture and check it with a validation script in an AssetPostprocessor.
- **Unreal:** Use Paper2D with texture filter Nearest and compression set to UserInterface2D (RGBA) so colors are not shifted by compression.
- **Godot:** Import pixel art with Filter off and lossless compression; store palettes as small images and recolor with a shader that reads them by index.

## Traps

Shifting the hue in the wrong direction (shadows toward yellow) and getting sickly results. Making steps so close in value that two of them merge at 1× zoom. Picking colors per sprite instead of from shared ramps, so objects never look like they share a light. Saturating every step to the maximum.

## Check that it worked

For each ramp, convert to CIELAB and assert neighboring steps differ by at least 10 L*, the darkest step keeps chroma above about 15, and hue rotates monotonically. Run a script over every sprite and fail the import on any pixel not in the palette.

## In VR

Pixel art in VR is usually shown on large in-world panels; hue-shifted ramps help it read at a distance where single pixels blur together.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Pixelblog 1: Color Palettes](https://www.slynyrd.com/blog/2018/1/10/pixelblog-1-color-palettes) (Raymond Schlitter (Slynyrd), 2018). Building palettes from crossing hue-shifted ramps, with worked examples.
- [8 Bit & '8 Bitish' Graphics-Outside the Box](https://www.youtube.com/watch?v=aMcJ1Jvtef0) (Mark Ferrari, GDC 2016). How a professional pixel artist plans palettes and ramps for limited hardware.
- [Palette List](https://lospec.com/palette-list) (Lospec, ongoing). Hundreds of published game palettes to study how ramps are shared.
- [Pixel Art Tutorials](https://lospec.com/pixel-art-tutorials) (Lospec, ongoing). Index of ramp, shading and palette tutorials by working pixel artists.
- [Color and Light: A Guide for the Realist Painter](https://gurneyjourney.blogspot.com/) (James Gurney, 2010, Warm light, cool shadow). Why light and shadow shift in hue in the real world.
