# Frame pacing and present modes

Also called: VSync, FIFO, mailbox, swapchain.

See which finished picture reaches the screen. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/frame-pacing/

## Symptoms

- Three frames finish before the next refresh
- The camera tears during fast pans with VSync disabled

## Not when

Avoid mailbox for sequences where every frame must be shown.

## Targets and checks

Submit three images before one refresh with room for all three. Assert FIFO selects the oldest and mailbox the latest. Runnable recipes: [feel](../../game-verify/feel.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Replay timestamped image completions against refresh events. Track queued, replaced and displayed IDs separately and query supported present modes.

- **Unity:** Record presentation intervals alongside vSyncCount.
- **Unreal:** Trace present waits alongside frame time in Insights.
- **Godot:** Compare supported VSync modes on the target display.

## Traps

A full FIFO queue can stall the producer. Treating it as unlimited predicts impossible delays and hides back-pressure.

## In VR

Leave headset presentation scheduling to the XR compositor.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [VkPresentModeKHR](https://docs.vulkan.org/refpages/latest/refpages/source/VkPresentModeKHR.html) (Khronos Group). Read exactly when FIFO, mailbox and immediate modes replace an image.
- [Frame Pacing library](https://developer.android.com/games/sdk/frame-pacing) (Android Developers). See how presentation timestamps and fences address uneven delivery and queue buildup.
- [Myths and Misconceptions of Frame Pacing](https://www.youtube.com/watch?v=n0zT8YSSFzw) (Alen Ladavac (Croteam), 2019). Why a steady average frame time can still stutter: present timing, frame pacing and what to measure. From Croteam, who studied it in depth.
