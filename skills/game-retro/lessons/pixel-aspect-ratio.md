# Pixel aspect ratio

Also called: pixel aspect ratio, PAR, 8:7, display aspect ratio, non-square pixels.

Old consoles did not draw square pixels. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/pixel-aspect-ratio/

## Symptoms

- circles look squashed in emulator
- retro art looks too wide
- uneven pixel columns after stretching

## Use it when

When porting, emulating or remastering console or computer art from the CRT era, when capturing footage of old games, and when designing a new game that imitates one console's output exactly.

## Do not use it when

Do not apply non-square pixels to a new game drawn on square pixels just to look authentic; it costs integer scaling and gains nothing.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Decide the target pixel aspect ratio before drawing. For new games use square pixels and integer scaling. When emulating or remastering, offer both 1:1 and the console's documented ratio (for example 8:7 for NTSC NES and SNES), apply the horizontal stretch at a high internal resolution or with a sharp-bilinear filter to avoid uneven columns, and keep UI and collision in source pixels.

- **Unity:** Render to a RenderTexture at the source resolution, then draw it into a viewport whose width is multiplied by the pixel aspect ratio, using point filtering to an integer multiple followed by one bilinear pass.
- **Unreal:** Render at native resolution into a render target and stretch it in a UMG image with the aspect applied; keep input mapping in source pixels.
- **Godot:** Use a SubViewport at the source size and a TextureRect stretched horizontally by the ratio, with a sharp-bilinear shader for the final scale.

## Traps

Stretching with nearest filtering at a non-integer factor, so some columns are one pixel wider than others. Correcting the aspect of a game whose art was drawn for square pixels, which squashes circles. Applying the stretch to collision or UI coordinates. Assuming every console used the same ratio.

## Check that it worked

Draw a circle sprite and display it at both ratios; measure its width-to-height ratio on screen. With nearest filtering, check every source column renders the same width; after the sharp-bilinear pass the widths differ by at most a blended edge pixel.

## In VR

Not relevant for headset rendering; it matters only for virtual retro screens inside a VR scene.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Superauthenticity: NES aspect ratios](https://datadrivengamer.blogspot.com/2025/11/superauthenticity-nes-aspect-ratios.html) (Data Driven Gamer, 2025). Comparisons of NES games at square and 8:7 pixels, and whether artists drew for the stretch.
- [Overscan](https://www.nesdev.org/wiki/Overscan) (NESdev Wiki, wiki). NES output geometry and the pixel aspect ratio of NTSC and PAL machines.
- [Developers Speak on Designing Game Artwork for CRTs](https://crtdatabase.com/articles/art-design) (CRT Database, ongoing). What artists of the era say about drawing for televisions.
- [Multiple resolutions](https://docs.godotengine.org/en/stable/tutorials/rendering/multiple_resolutions.html) (Godot Engine, stable). Aspect handling and stretch modes for low-resolution games.
