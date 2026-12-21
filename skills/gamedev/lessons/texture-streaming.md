# Texture streaming

Also called: mip streaming, residency budget, texture pool, texture pop-in.

Get the sharp copy to the camera before the player notices. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/texture-streaming/

## Symptoms

- blurry signs after a camera cut
- high resolution mips repeatedly evicted

## Not when

Keep critical UI resident and avoid streaming tiny assets whose metadata costs dominate.

## Targets and checks

Replay a camera cut cold and warm. Record frames to sharpness, peak bytes and repeated uploads. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Pin a coarse tail. Rank finer mip requests by projected footprint and priority. Cap uploads per frame, cancel stale work and preload known camera cuts. Log wanted versus resident mip and pool occupancy.

- **Unity:** Inspect requestedMipmapLevel and loadedMipmapLevel on streaming textures.
- **Unreal:** Compare wanted and resident mips in stat streaming.
- **Godot:** Prototype explicit low and high texture resources with threaded loading and a bounded cache.

## Traps

One 2048² BC1 top level needs 2 MiB. Two such requests cannot fit in 3 MiB even if reads are instantaneous. Repeatedly loading and evicting the same mip points to pressure, while idle room and a long queue point to latency.

## In VR

Rank by the larger footprint across both eyes.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [The Mipmap Streaming system](https://docs.unity3d.com/2022.3/Documentation/Manual/TextureStreaming.html) (Unity). Set priorities, a memory budget and cameras for preloading.
- [Texture Streaming Overview](https://dev.epicgames.com/documentation/en-us/unreal-engine/texture-streaming-overview-for-unreal-engine) (Epic Games). Follow the update cycle from wanted resolution to scheduled transfers.
- [Streaming Virtual Texturing](https://dev.epicgames.com/documentation/en-us/unreal-engine/streaming-virtual-texturing-in-unreal-engine) (Epic Games). Inspect feedback latency, tile borders and the page table.
