# Frame pacing and present modes

Also called: VSync, FIFO, mailbox, swapchain.

See which finished picture reaches the screen. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/frame-pacing/

## Symptoms

- Three frames finish before the next refresh
- The camera tears during fast pans with VSync disabled

## Do not use it when

Avoid mailbox for sequences where every frame must be shown.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Replay timestamped image completions against refresh events. Track queued, replaced and displayed IDs separately and query supported present modes.

- **Unity:** Record presentation intervals alongside vSyncCount.
- **Unreal:** Trace present waits alongside frame time in Insights.
- **Godot:** Compare supported VSync modes on the target display.

## Traps

A full FIFO queue can stall the producer. Treating it as unlimited predicts impossible delays and hides back-pressure.

## Check that it worked

Submit three images before one refresh with room for all three. Assert FIFO selects the oldest and mailbox the latest.

## In VR

Leave headset presentation scheduling to the XR compositor.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [VkPresentModeKHR](https://docs.vulkan.org/refpages/latest/refpages/source/VkPresentModeKHR.html) (Khronos Group). Read exactly when FIFO, mailbox and immediate modes replace an image.
- [Frame Pacing library](https://developer.android.com/games/sdk/frame-pacing) (Android Developers). See how presentation timestamps and fences address uneven delivery and queue buildup.
- [Myths and Misconceptions of Frame Pacing](https://www.youtube.com/watch?v=n0zT8YSSFzw) (Alen Ladavac (Croteam), 2019). Why a steady average frame time can still stutter: present timing, frame pacing and what to measure. From Croteam, who studied it in depth.
