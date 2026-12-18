# Texture streaming

Also called: mip streaming, residency budget, texture pool, texture pop-in.

Get the sharp copy to the camera before the player notices. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/texture-streaming/

## Symptoms

- blurry signs after a camera cut
- high resolution mips repeatedly evicted

## Do not use it when

Keep critical UI resident and avoid streaming tiny assets whose metadata costs dominate.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Pin a coarse tail. Rank finer mip requests by projected footprint and priority. Cap uploads per frame, cancel stale work and preload known camera cuts. Log wanted versus resident mip and pool occupancy.

- **Unity:** Inspect requestedMipmapLevel and loadedMipmapLevel on streaming textures.
- **Unreal:** Compare wanted and resident mips in stat streaming.
- **Godot:** Prototype explicit low and high texture resources with threaded loading and a bounded cache.

## Traps

One 2048² BC1 top level needs 2 MiB. Two such requests cannot fit in 3 MiB even if reads are instantaneous. Repeatedly loading and evicting the same mip points to pressure, while idle room and a long queue point to latency.

## Check that it worked

Replay a camera cut cold and warm. Record frames to sharpness, peak bytes and repeated uploads.

## In VR

Rank by the larger footprint across both eyes.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [The Mipmap Streaming system](https://docs.unity3d.com/2022.3/Documentation/Manual/TextureStreaming.html) (Unity). Set priorities, a memory budget and cameras for preloading.
- [Texture Streaming Overview](https://dev.epicgames.com/documentation/en-us/unreal-engine/texture-streaming-overview-for-unreal-engine) (Epic Games). Follow the update cycle from wanted resolution to scheduled transfers.
- [Streaming Virtual Texturing](https://dev.epicgames.com/documentation/en-us/unreal-engine/streaming-virtual-texturing-in-unreal-engine) (Epic Games). Inspect feedback latency, tile borders and the page table.
