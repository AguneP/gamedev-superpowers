# Mode 7 and the road to the horizon

Also called: SNES Mode 7, HDMA, affine background, F-Zero.

Turn a flat track into a road by changing the scale between rows. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/mode-7/

## Symptoms

- Make a track like F-Zero or Super Mario Kart
- A rotated track still looks like a flat map
- Road shimmers at the horizon
- Karts slide over the ground when the camera turns

## Use it when

Use row transforms for a flat track or floor when the camera stays level across the screen.

## Not when

In a 3D engine, a textured plane under a normal perspective camera gives the same picture with mipmaps and real objects on it, so start there. Write the row method for a 2D renderer or for the exact look of the console. Use geometry when hills, banking or stacked roads need true parallax.

## Targets and checks

Freeze heading and compare two equal road markings. Their screen separation should fall toward the horizon: twice the rows below the horizon, twice the width. Two marks 20 units apart under a camera 20 units high are 40 pixels apart at row 40 below the horizon and 10 at row 10. Disable row scaling and verify parallel edges stay parallel.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

For each screen row below the horizon take r = row + 0.5 - horizon row, in pixels. The ground there lies at depth = focal * camera height / r, and one pixel covers step = camera height / r map units. For column x sample the map at camera position + forward * depth + right * (x + 0.5 - width / 2) * step, with forward and right turned by the heading. Repeat the map at its edges. Draw sky from the horizon up and start the ground one row below it, so r is never zero. Pick the texture's smaller copy from step, or blend the last rows into haze, because the far checks sparkle once a pixel covers more than one check. Place cars and trees by the same numbers: their feet at row = horizon + focal * camera height / depth, their size times focal / depth, drawn from far to near. Keep a switch that uses one step for all rows, to compare.

- **Unity:** Use a full-screen material and sample the road from screen UV and row depth.
- **Unreal:** Build the row scale from ScreenPosition and use it to sample a tiled road texture.
- **Godot:** Use SCREEN_UV in a canvas_item shader and enable repeating on the road sampler.

## In VR

Use a world-space mesh for a road in stereo so the horizon follows each eye.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [SNES Background Mode 7 - Super Nintendo Entertainment System Features Pt. 05](https://www.youtube.com/watch?v=3FVN_Ze7bzw) (Retro Game Mechanics Explained, 2018). Every number of the matrix moved by hand, so you see what turning, scaling and shearing do to the picture.
- [Mode7Perspective.c](https://alekmaul.github.io/pvsneslib/api/graphics_2_backgrounds_2_mode7_perspective_2_mode7_perspective_8c-example.html) (mills32 and alekmaul, setMode7_HdmaPerspective). See a ground layer and sky combined with register changes during horizontal blanking.
- [examples/mode7/perspective_rotate/main.c](https://k0b3n4irb.github.io/opensnes/mode7_2perspective__rotate_2main_8c.html) (OpenSNES, File description and HDMA tables). Shows how per-line matrix entries combine heading with distance.
- [Super Nintendo / Famicom Architecture | A Practical Analysis](https://www.copetti.org/writings/consoles/super-nintendo/) (Rodrigo Copetti, Model, WRAM and graphics). Dates the Super Famicom, documents its work RAM and breaks down the F-Zero track effect.

Shipped games:

- **F-Zero**: Rotate the Mode 7 track in the bottom four-fifths of the screen and show distant scenery in the top fifth. Design around what is missing: a course floating above a city needs no building shadows, and round guard beams look the same from every angle. [Nintendo Classic Mini: SNES developer interview – Volume 2: F-ZERO](https://www.nintendo.co.uk/News/2017/September/Nintendo-Classic-Mini-SNES-developer-interview-Volume-2-F-ZERO-1277331.html)
