# Memory bandwidth budgets

Also called: memory bandwidth, bandwidth bound, GB/s, render target format, G-buffer size, bytes per pixel, R11G11B10F, delta color compression, DCC, tile memory, transient attachment, visibility buffer, DRAM traffic.

Count the bytes every full-screen pass reads and writes, before you count instructions. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/memory-bandwidth/

## Symptoms

- a simple post effect got much slower at 4K
- the game is slow on handhelds or phones but fine on desktop
- GPU time does not drop when shaders get cheaper
- G-buffer pass is expensive
- profiler shows high DRAM traffic or memory-bound passes

## Use it when

Use a bandwidth budget whenever resolution goes up, when you target handhelds, phones or standalone VR, and whenever a pass got slower after a format or resolution change with no shader change. It matters most for deferred renderers and long post stacks, where whole-screen images are read and written many times per frame.

## Not when

Do not upgrade every target to RGBA16F or RGBA32F by default. Do not add a full-screen pass for an effect that can be merged into an existing one. Do not store transient attachments on tile-based GPUs. Do not judge a pass by instruction count when its counters show it is memory-bound.

## Targets and checks

Write the bytes-per-frame table and compare it with DRAM read and write counters from the vendor profiler (RGP, Nsight, Arm Performance Studio, Xcode). After each change, confirm DRAM traffic dropped and the pass time fell; on tile GPUs, confirm no unexpected loads or stores per render pass. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Build a bandwidth budget before tuning shaders. 1) List every full-screen pass with its input and output targets, their formats (bytes per pixel) and resolution. 2) Compute bytes per frame = sum over passes of pixels x (bytes read + bytes written), with G-buffer writes multiplied by measured overdraw. 3) Estimate transfer time from bytes per frame and target bandwidth. Compare against measured external traffic before calling a pass bandwidth-bound. 4) Cut bytes: use R11G11B10F or RGBA8 where precision allows, pack normals into two channels (octahedral), merge adjacent full-screen passes (tone map, grade, vignette, grain in one), run blur and bloom chains at half resolution. 5) On tile-based GPUs, put G-buffer passes in one render pass with subpasses or framebuffer fetch, use LOAD_OP_CLEAR or DONT_CARE and STORE_OP_DONT_CARE for transient attachments (lazily allocated memory). 6) On supported hardware, prefer fast clear values such as 0 or 1 when a clear is needed, write all channels, avoid UAV/storage usage and typeless formats on render targets where practical, then check compression on the target. 7) Confirm with the profiler's DRAM read/write counters before and after each change.

- **Unity:** In URP use the Rendering Debugger and Frame Debugger to see target formats; pick HDR precision (32-bit R11G11B10 vs 64-bit) in the URP asset, enable Native RenderPass in the Universal Renderer for tile GPUs, and set Depth Texture / Opaque Texture only when needed, since each is an extra copy.
- **Unreal:** r.SceneColorFormat and r.GBufferFormat choose target precision; Unreal Insights and stat gpu show per-pass cost, and the mobile renderer keeps the G-buffer on tile with r.Mobile.ShadingPath and framebuffer fetch where supported.
- **Godot:** Godot 4's Mobile renderer uses fewer and smaller targets and subpasses for tile GPUs; Compatibility is lighter still. Disable unused screen-space effects in the Environment, each of which adds full-screen passes.

## Traps

Measuring shader instruction counts while the pass is waiting on memory. RGBA16F or RGBA32F for every intermediate target out of habit. One full-screen pass per small effect, each reading and writing the whole image. Storing transient attachments on mobile (STORE_OP_STORE on a depth buffer nobody reads), which writes megabytes per frame for nothing. Partial-channel writes, storage usage or typeless formats on render targets, which silently disable framebuffer compression.

## In VR

Standalone VR runs two high-resolution eyes on a phone-class tile GPU, so bandwidth dominates: keep everything in one render pass, avoid full-screen post effects, use foveated rendering and MSAA resolved on tile, never read back depth or color mid-frame.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [The Visibility Buffer: A Cache-Friendly Approach to Deferred Shading](https://jcgt.org/published/0002/02/04/) (Christopher A. Burns and Warren A. Hunt, 2013). Counts the bytes of a deferred G-buffer (16 to 32 bytes per sample, tens of GB/s at 60 Hz with MSAA) and replaces it with a buffer of triangle and instance IDs, shading later from cache. The idea behind Nanite-style visibility buffers.
- [The Mali GPU: An Abstract Machine, Part 2 - Tile-based Rendering](https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/the-mali-gpu-an-abstract-machine-part-2---tile-based-rendering) (Peter Harris (Arm), 2014). Why mobile GPUs render in 16x16 tiles: external DRAM costs around 120 mW per GB/s, a 1080p framebuffer working set is 16 MB and 4K is 64 MB, and keeping a tile on chip avoids most of that traffic.
- [Getting the Most Out of Delta Color Compression](https://gpuopen.com/dcc-overview/) (Chris Brennan (AMD), 2016). How fast clear colors, resource flags and formats affect compression and bandwidth on AMD hardware.
- [RDNA Performance Guide](https://gpuopen.com/learn/rdna-performance-guide/) (AMD GPUOpen, 2023). Current render-target advice: avoid storage usage and typeless or mutable formats on render targets, write all channels because partial writes disable compression, and keep mipmapped render-target arrays in mind.
- [Vulkan Multipass at GDC 2017](https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/vulkan-multipass-at-gdc-2017) (Arm, 2017). Deferred shading with Vulkan subpasses on a tile-based GPU: the G-buffer stays in tile memory and is never written to DRAM, with transient attachments and lazily allocated memory.
- [Steam Deck tech specs](https://steamdeck.com/en/tech/deck) (Valve, 2022). Memory of a handheld PC: 5500 MT/s over four 32-bit channels, which is 88 GB/s for CPU and GPU together.
- [Compare GeForce graphics cards](https://www.nvidia.com/en-us/geforce/graphics-cards/compare/) (NVIDIA, 2025). Memory bandwidth of every recent GeForce card in one table, from the RTX 5060 (448 GB/s) to the RTX 5090 (1,792 GB/s).
