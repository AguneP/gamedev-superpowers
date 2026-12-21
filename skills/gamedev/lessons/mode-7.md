# Mode 7 and the road to the horizon

Also called: SNES Mode 7, HDMA, affine background, F-Zero.

Turn a flat track into a road by changing the scale between rows. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/mode-7/

## Symptoms

- A rotated track still looks like a flat map
- Road shimmers at the horizon

## Use it when

Use row transforms for a flat track or floor when the camera stays level across the screen.

## Not when

Use geometry when hills, banking or stacked roads need true parallax.

## Targets and checks

Freeze heading and compare two equal road markings. Their screen separation should fall toward the horizon. Disable row scaling and verify parallel edges stay parallel.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Sample a flat road with a row origin and a constant UV step per row. Rotate the steps with heading. Compare constant scale against scale proportional to camera height divided by distance below the horizon. Clamp the horizon and wrap the source coordinates.

- **Unity:** Use a full-screen material and sample the road from screen UV and row depth.
- **Unreal:** Build the row scale from ScreenPosition and use it to sample a tiled road texture.
- **Godot:** Use SCREEN_UV in a canvas_item shader and enable repeating on the road sampler.

## In VR

Use a world-space mesh for a road in stereo so the horizon follows each eye.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Mode7Perspective.c](https://alekmaul.github.io/pvsneslib/api/graphics_2_backgrounds_2_mode7_perspective_2_mode7_perspective_8c-example.html) (mills32 and alekmaul, setMode7_HdmaPerspective). See a ground layer and sky combined with register changes during horizontal blanking.
- [examples/mode7/perspective_rotate/main.c](https://k0b3n4irb.github.io/opensnes/mode7_2perspective__rotate_2main_8c.html) (OpenSNES, File description and HDMA tables). Shows how per-line matrix entries combine heading with distance.
- [Super Nintendo / Famicom Architecture | A Practical Analysis](https://www.copetti.org/writings/consoles/super-nintendo/) (Rodrigo Copetti, Model, WRAM and graphics). Dates the Super Famicom, documents its work RAM and breaks down the F-Zero track effect.
