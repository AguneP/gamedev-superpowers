# Line and column scroll on the Mega Drive

Also called: line scroll, raster scroll, column scroll, H-scroll table, VSRAM, Mega Drive, Genesis.

Give each line its own offset, and two background planes turn into a floor, a tunnel or a lake. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/line-and-column-scroll/

## Symptoms

- A floor or road in a 2D game looks flat
- Make water or heat haze wobble in a 2D game
- Make parallax like a Mega Drive or Genesis game
- Too many parallax layers to draw

## Use it when

Use per-line offsets when many depths or a wobble share one picture: floors, water, heat haze, a logo that ripples in. Use separate layers when things at different depths overlap on the same line.

## Not when

Skip it when a few ordinary layers already read well, and when gameplay objects must line up exactly with the warped floor: collision does not bend with the picture unless you apply the same offsets to it.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Offset per line: how deep a floor looks and how water moves
- Offset per column: vertical waves and rotation-like bends, in wide steps
- Number of planes: what can overlap at different depths
- Art in the source picture: converging lines and row spacing sell the depth that offsets alone cannot
- Sprites on top: objects that must move by their own amount

## Targets and checks

Stand still and confirm the source picture is unchanged while the screen waves. Move the camera a known distance and measure the shift of the top, middle and bottom lines of the floor against the formula. Step the camera one pixel at a time and watch for lines that jitter or for a seam at the wrap point.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Draw each background plane once and move only the read position. Keep one horizontal offset per screen row in an array, rebuilt each frame from the camera: for a floor, offset(row) = round(camera_x * (row - horizon) / (bottom - horizon)) below the horizon, and add round(amplitude * sin(row * frequency + time * speed)) for water or heat. Upload the array as a one-pixel-wide texture or a uniform buffer and sample source.x = screen.x + offset[row], wrapping at the picture's width, with nearest filtering. For vertical bending keep a second array, one value per column of 16 pixels. To imitate the Mega Drive, offer whole-plane, 8-row and per-line modes horizontally, whole-plane and 16-pixel-column modes vertically, two planes, and a 320 x 224 picture. Show a debug view with the source picture beside the screen.

- **Unity:** A full-screen or sprite shader that looks up the offset by screen row in a one-pixel-wide texture with point filtering, updated with Texture2D.SetPixels and Apply.
- **Unreal:** A material that reads ScreenPosition, looks up the row offset in a small texture and adds it to the texture coordinate.
- **Godot:** Parallax2D for whole layers. For per-line offsets, a canvas_item shader that reads an offset texture by FRAGCOORD.y or SCREEN_UV.y and shifts UV.x.

## Traps

Offsetting screen rows by a sine without snapping to whole pixels makes pixel art shimmer. Scrolling a repeating strip whose two edges do not match shows a seam that jumps from line to line.

## In VR

Screen rows have no depth in stereo and a wobbling background can cause discomfort. Keep the effect on a screen or a distant surface inside the world.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Mega Drive / Genesis Architecture | A Practical Analysis](https://www.copetti.org/writings/consoles/mega-drive-genesis/) (Rodrigo Copetti, Graphics: Background and Foreground). The two scrolling planes, the scroll memory and how offsets per line simulate perspective.
- [Line Scrolling](https://rasterscroll.com/mdgraphics/graphical-effects/line-scrolling/) (Raster Scroll Books, Whole page). Frames from released games with the planes pulled apart: floors, water, tunnels and ripples.
- [VDP](https://md.railgun.works/index.php?title=VDP) (Sega development wiki contributors, Register $0B, Horizontal Scrolling and Vertical Scrolling). The exact scroll modes, the table sizes and why games keep a copy in work RAM and transfer it during blanking.
- [SGDK vdp_bg.h](https://raw.githubusercontent.com/Stephane-D/SGDK/master/inc/vdp_bg.h) (Stephane Dallongeville, VDP_setHorizontalScrollLine and VDP_setVerticalScrollTile). The calls a homebrew game makes for per-line and per-column scrolling.
- [Setting up the VDP](https://plutiedev.com/vdp-setup) (Plutiedev, Registers and video memory sizes). Where the scroll table and the 80 bytes of vertical scroll memory sit in the machine.
