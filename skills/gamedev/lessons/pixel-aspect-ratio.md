# Pixel aspect ratio

Also called: pixel aspect ratio, PAR, 8:7, display aspect ratio, non-square pixels.

Old consoles did not draw square pixels. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/pixel-aspect-ratio/

## Symptoms

- circles look squashed in emulator
- retro art looks too wide
- uneven pixel columns after stretching

## Use it when

When porting, emulating or remastering console or computer art from the CRT era, when capturing footage of old games, and when designing a new game that imitates one console's output exactly.

## Not when

Do not apply non-square pixels to a new game drawn on square pixels just to look authentic; it costs integer scaling and gains nothing.

## Targets and checks

Draw a circle sprite and display it at both ratios; measure its width-to-height ratio on screen: 1.00 with square pixels, 1.14 at 8:7. With nearest filtering, check every source column renders the same width; after the sharp-bilinear pass the widths differ by at most a blended edge pixel. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Decide the target pixel aspect ratio before drawing. For new games use square pixels and integer scaling. When emulating or remastering, offer both 1:1 and the console's documented ratio (for example 8:7 for NTSC NES and SNES), draw each source pixel 8 wide and 7 high when the window is at least 2048 x 1568, and otherwise apply the horizontal stretch with a sharp-bilinear filter to avoid uneven columns, and keep UI and collision in source pixels.

- **Unity:** Render to a RenderTexture at the source resolution, then draw it into a viewport whose width is multiplied by the pixel aspect ratio, using point filtering to an integer multiple followed by one bilinear pass.
- **Unreal:** Render at native resolution into a render target and stretch it in a UMG image with the aspect applied; keep input mapping in source pixels.
- **Godot:** Use a SubViewport at the source size and a TextureRect stretched horizontally by the ratio, with a sharp-bilinear shader for the final scale.

## Traps

Stretching with nearest filtering at a non-integer factor, so some columns are one pixel wider than others. Correcting the aspect of a game whose art was drawn for square pixels, which squashes circles. Applying the stretch to collision or UI coordinates. Assuming every console used the same ratio.

## In VR

Not relevant for headset rendering; it matters only for virtual retro screens inside a VR scene.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Superauthenticity: NES aspect ratios](https://datadrivengamer.blogspot.com/2025/11/superauthenticity-nes-aspect-ratios.html) (Data Driven Gamer, 2025). Comparisons of NES games at square and 8:7 pixels, and whether artists drew for the stretch.
- [Overscan](https://www.nesdev.org/wiki/Overscan) (NESdev Wiki, wiki). NES output geometry and the pixel aspect ratio of NTSC and PAL machines.
- [Developers Speak on Designing Game Artwork for CRTs](https://crtdatabase.com/articles/art-design) (CRT Database, ongoing). What artists of the era say about drawing for televisions.
- [Multiple resolutions](https://docs.godotengine.org/en/stable/tutorials/rendering/multiple_resolutions.html) (Godot Engine, stable). Aspect handling and stretch modes for low-resolution games.

Shipped games:

- **Streets of Rage 2**: The design documents told artists to draw 107×100 pixels to get a square. Spotlights are a checkerboard of solid and clear pixels that a television blends into a see-through beam, and bold colors plus that bleed gave the picture contrast. [3Dベア・ナックルＩＩ配信記念特別企画【パート１】](http://ancgames.blog28.fc2.com/blog-entry-55.html)
