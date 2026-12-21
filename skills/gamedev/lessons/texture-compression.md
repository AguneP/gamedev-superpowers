# Texture block compression

Also called: BC1, BC5, BC7, DXT1, ASTC, block compression.

Find the four-by-four squares hiding in a damaged gradient. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/texture-compression/

## Symptoms

- four by four color blocks in gradients
- normal map looks worse after compression

## Not when

Keep small precision lookup tables uncompressed when block errors change the algorithm.

## Targets and checks

Count ceil(width/blockWidth) × ceil(height/blockHeight) blocks per level and inspect worst-error crops. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Inspect target GPU support. Compare an opaque BC1 encode against the uncompressed source, evaluate BC5 for paired normal channels and sweep supported ASTC footprints. Report padded bytes for every mip.

- **Unity:** Set platform overrides in Texture Import Settings and inspect the build format.
- **Unreal:** Check cooked texture format and resident size on target hardware.
- **Godot:** Test VRAM Compressed imports on each export target.

## In VR

Check high-contrast icons and normal highlights in both eyes at headset resolution.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Block Compression](https://learn.microsoft.com/en-us/windows/win32/direct3d10/d3d10-graphics-programming-guide-resources-block-compression) (Microsoft). Choose a block layout for color, alpha or two independent signals.
- [ASTC Format Overview](https://github.com/ARM-software/astc-encoder/blob/main/Docs/FormatOverview.md) (Arm). Compare footprints, weights and partitions in one 128-bit block.
- [Block compression](https://learn.microsoft.com/en-us/windows/win32/direct2d/block-compression) (Microsoft). Work through endpoints and selectors in a BC1 block.
