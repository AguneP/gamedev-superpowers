# Tile-based GPUs: what to load and store

Also called: tile-based rendering, TBDR, tile memory, gmem, load action, store action, loadOp, storeOp, transient attachment, lazily allocated, subpass.

On a phone, say what each pass needs to read and keep, or pay for whole screens nobody looks at. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/tile-based-gpus/

## Symptoms

- Game is slow on a phone or Quest although the scene is simple
- Adding one post effect costs several milliseconds on mobile
- MSAA is very expensive on mobile
- Phone gets hot and battery drains quickly while playing

## Use it when

Check load and store actions on any game that runs on phones, standalone headsets or other tile-based hardware, and again whenever you add a camera, a render texture or a post-processing pass.

## Not when

Do not carry these rules to desktop cards as tuning; measure there. Do not discard an attachment a later pass or the headset's reprojection reads, which shows as garbage or as a broken effect on some devices only.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Load actions: reading the previous image costs a full-screen read
- Store actions: writing an unused image costs a full-screen write
- Pass count: every break flushes and refetches tiles
- Attachment size and sample count: smaller tiles mean more of them
- Resolution and overdraw: shading cost that load and store flags do not touch

## Shipping bar

What a shipped version does that a first working version leaves out: Every pass names what it loads and stores, depth and multisampled images never reach main memory unless something reads them, and MSAA resolves inside the pass.

Signs of the first-try version, to look for in a render or a run:
- A trace shows color or depth loads at the start of the main pass
- Depth or stencil stores after the last pass that used them
- A separate resolve or screen copy in the middle of the frame
- A second pass for a tone curve that only reads the same pixel

Measured cost: Meta's example profile of a 1216 x 1344 eye buffer shows about 1.5 ms in unneeded color and depth loads and 0.9 ms in the depth and stencil store, of 10.6 ms.

From [Advanced GPU Pipelines and Loads, Stores, and Passes](https://developers.meta.com/horizon/documentation/unity/po-advanced-gpu-pipelines/).

## Targets and checks

Capture before and after on the device. Every unneeded load and store should be gone from the trace, external bandwidth should fall by about width x height x bytes per sample x samples x frames per second for each one, and the picture should match on at least two GPU families. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Audit every render pass on the target device before changing anything. From a capture (Arm Performance Studio, the vendor's render stage trace, RenderDoc or Xcode), list for each pass its attachments, sizes, sample count, load action and store action. Then: 1) set load to clear or don't care unless the pass reads the old contents; 2) set store to don't care for depth, stencil and multisampled attachments that no later pass samples; 3) resolve MSAA through the pass's resolve attachment, not a later resolve or blit; 4) make attachments that never leave the tile transient and lazily allocated (memoryless on Metal); 5) merge passes where the second reads only the same pixel of the first, using subpasses or framebuffer fetch; 6) on OpenGL ES call glInvalidateFramebuffer before the framebuffer is unbound. Change one thing at a time and measure external read and write bytes and GPU time.

- **Unity:** In URP with the Render Graph, check that passes merge into native render passes in the Render Graph Viewer. In custom code set RenderBufferLoadAction and RenderBufferStoreAction on the render target. Turn off the URP asset's Depth Texture and Opaque Texture when nothing reads them.
- **Unreal:** Use the mobile renderer and choose the path with r.Mobile.ShadingPath. Each scene capture and full-screen effect adds passes, so profile them on the device.
- **Godot:** Use the Mobile renderer (or Compatibility) on tile-based hardware, and avoid screen and depth texture reads in shaders that force the frame out of tile memory.

## Traps

Leaving depth set to store because it is the default. Resolving MSAA as its own pass. Copying the screen mid-frame for one effect, which forces a store and a load. Keeping a transient image as a real allocation in memory.

## In VR

Standalone headsets are tilers with a tight budget. Use multiview, resolve in the pass, discard depth unless the runtime is given it for reprojection, and keep full-screen passes out.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [The Mali GPU: An Abstract Machine, Part 2 - Tile-based Rendering](https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/the-mali-gpu-an-abstract-machine-part-2---tile-based-rendering) (Peter Harris (Arm), 2014, Whole post). The model of tiles and local memory, what it saves and what geometry costs in return.
- [Appropriate use of render pass attachments](https://docs.vulkan.org/samples/latest/samples/performance/render_passes/README.html) (Khronos Vulkan Samples, Load and store operations, best practice summary). Measured bandwidth for right and wrong load and store choices.
- [Enabling AFBC and MSAA resolve (MSAA sample)](https://docs.vulkan.org/samples/latest/samples/performance/msaa/README.html) (Khronos Vulkan Samples, Color and depth resolve). What a separate resolve costs on a phone, with counters.
- [Advanced GPU Pipelines and Loads, Stores, and Passes](https://developers.meta.com/horizon/documentation/unity/po-advanced-gpu-pipelines/) (Meta, Load and store operations). The same ideas on Quest, with a profiler output that shows the wasted stages.
- [glInvalidateFramebuffer](https://registry.khronos.org/OpenGL-Refpages/es3.0/html/glInvalidateFramebuffer.xhtml) (Khronos, Description). The call that says an attachment's contents need not be kept.
- [Introduction to the render graph system](https://docs.unity3d.com/6000.0/Documentation/Manual/urp/render-graph-introduction.html) (Unity, How the render graph optimizes rendering). How Unity merges passes to keep images in tile memory.
