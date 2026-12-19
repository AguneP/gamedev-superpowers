# Why PlayStation textures wobble

Also called: PlayStation 1, PS1, PSX, GTE, affine texture mapping, vertex snapping, ordering table.

Separate a bent checkerboard from a jumping corner. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/playstation-polygons/

## Symptoms

- A checkerboard bends at the triangle seam
- Vertices crawl during a slow pan
- Polygons pop through each other

## Use it when

Compare interpolation and vertex precision separately when texture details swim as the camera moves.

## Do not use it when

Avoid forcing a global painter sort for a retro effect. Keep hardware depth testing unless reproducing the ordering artifact itself.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Rasterize the same tilted quad with affine UVs and with interpolated UV over depth divided by interpolated reciprocal depth. Toggle vertex rounding independently. Subdivide in object space. Keep the comparison camera, texture and silhouette fixed apart from rounding. For crossing panels, compare far-to-near depth buckets against a per-pixel depth test and count mismatches.

- **Unity:** In a custom shader, snap projected XY to a virtual pixel grid and keep clip W for perspective interpolation.
- **Unreal:** Prototype a separate vertex-position effect in a material. Inspect the projected triangle edges before changing UVs.
- **Godot:** Use a spatial shader to quantize POSITION.xy after dividing by w, then multiply back by w.

## Check that it worked

Pan over a tilted checker. Toggle rounding without changing UV interpolation, then subdivide with rounding disabled. Cross two surfaces to isolate a separate draw-order error.

## In VR

Keep tracked geometry stable. Confine deliberate snapping to a flat display inside the scene.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Graphics Processing Unit (GPU)](https://psx-spx.consoledev.net/graphicsprocessingunitgpu/) (PSX-SPX, GPU Depth Ordering and GPU (MISC)). Details the absent depth buffer, ordering table and linear interpolation.
- [Geometry Transformation Engine (GTE)](https://psx-spx.consoledev.net/geometrytransformationenginegte/) (PSX-SPX, Screen coordinate FIFOs and AVSZ3). Shows where integer screen coordinates and an average depth for the ordering table come from.
- [PlayStation Architecture | A Practical Analysis](https://www.copetti.org/writings/consoles/playstation/) (Rodrigo Copetti, Model, memory and graphics). Explains the 1994 launch hardware, system RAM, vertex rounding and texture distortion.
