# Why PlayStation textures wobble

Also called: PlayStation 1, PS1, PSX, GTE, affine texture mapping, vertex snapping, ordering table.

Separate a bent checkerboard from a jumping corner. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/playstation-polygons/

## Symptoms

- A checkerboard bends at the triangle seam
- Vertices crawl during a slow pan
- Polygons pop through each other

## Use it when

Compare interpolation and vertex precision separately when texture details swim as the camera moves.

## Not when

Avoid forcing a global painter sort for a retro effect. Keep hardware depth testing unless reproducing the ordering artifact itself.

## Targets and checks

Pan over a tilted checker. Toggle rounding without changing UV interpolation, then subdivide with rounding disabled. Cross two surfaces to isolate a separate draw-order error.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Rasterize the same tilted quad with affine UVs and with interpolated UV over depth divided by interpolated reciprocal depth. Toggle vertex rounding independently. Subdivide in object space. Keep the comparison camera, texture and silhouette fixed apart from rounding. For crossing panels, compare far-to-near depth buckets against a per-pixel depth test and count mismatches.

- **Unity:** In a custom shader, snap projected XY to a virtual pixel grid and keep clip W for perspective interpolation.
- **Unreal:** Prototype a separate vertex-position effect in a material. Inspect the projected triangle edges before changing UVs.
- **Godot:** Use a spatial shader to quantize POSITION.xy after dividing by w, then multiply back by w.

## In VR

Keep tracked geometry stable. Confine deliberate snapping to a flat display inside the scene.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Graphics Processing Unit (GPU)](https://psx-spx.consoledev.net/graphicsprocessingunitgpu/) (PSX-SPX, GPU Depth Ordering and GPU (MISC)). Details the absent depth buffer, ordering table and linear interpolation.
- [Geometry Transformation Engine (GTE)](https://psx-spx.consoledev.net/geometrytransformationenginegte/) (PSX-SPX, Screen coordinate FIFOs and AVSZ3). Shows where integer screen coordinates and an average depth for the ordering table come from.
- [PlayStation Architecture | A Practical Analysis](https://www.copetti.org/writings/consoles/playstation/) (Rodrigo Copetti, Model, memory and graphics). Explains the 1994 launch hardware, system RAM, vertex rounding and texture distortion.
