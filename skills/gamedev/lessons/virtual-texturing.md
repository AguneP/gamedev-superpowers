# Virtual texturing

Also called: sparse virtual textures, MegaTexture, page table, tile residency.

Bring in just the tiles under the camera. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/virtual-texturing/

## Symptoms

- terrain pages flash old data
- virtual texture cache thrashes after a teleport

## Not when

Use whole mips when most of each texture is visible together.

## Targets and checks

Teleport across the map. Verify zero invalid reads, bounded cache size and fallback coverage during every miss. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Build a tiled mip pyramid with filter borders and a pinned root. Deduplicate feedback, prioritize visible parents, upload within budget and publish mappings only after their data is ready. Invalidate old mappings before reusing slots.

- **Unity:** Compare Streaming Virtual Texturing with ordinary mip streaming in a supported HDRP project.
- **Unreal:** Inspect tile borders and page requests with the virtual texture stats.
- **Godot:** Prototype an indirection texture and physical atlas in a spatial shader.

## In VR

Combine requests from both eyes before choosing evictions.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Sparse Virtual Textures](https://silverspaceship.com/src/svt/) (Sean Barrett, 2008). Follow a sparse lookup through an indirection texture and a physical cache.
- [id Tech 5 Challenges: From Texture Virtualization to Massive Parallelization](https://notkyon.moe/vt/05-JP_id_Tech_5_Challenges.pdf) (J.M.P. van Waveren). Study the page feedback and streaming pipeline for a world with unique texture detail.
- [Streaming Virtual Texturing](https://dev.epicgames.com/documentation/en-us/unreal-engine/streaming-virtual-texturing-in-unreal-engine) (Epic Games). Inspect feedback latency, tile borders and the page table.

Shipped games:

- **DOOM (2016)**: A frame-by-frame breakdown of a 60 fps renderer: clustered forward lighting, shadow atlas, megatexture, TAA and post-processing. [DOOM (2016) - Graphics Study](https://www.adriancourreges.com/blog/2016/09/09/doom-2016-graphics-study/)
