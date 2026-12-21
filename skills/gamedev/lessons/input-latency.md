# From click to photon

Also called: NVIDIA Reflex, click to photon, render queue.

Find the delay hidden behind a high frame rate. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/input-latency/

## Symptoms

- A queue limiter saves 15 ms in click-to-flash tests at unchanged FPS
- Aim lags behind the mouse when the GPU queue fills

## Not when

Avoid using reciprocal FPS as click-to-photon latency.

## Targets and checks

Report median and 95th percentile over 100 trials with and without queue limiting. Record display position and refresh rate. Runnable recipes: [feel](../../game-verify/feel.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Attach a frame ID to input, simulation, submission and completion markers. Compare queue depths at fixed GPU cost and measure the same flash externally.

- **Unity:** Associate input events with profiler frame IDs.
- **Unreal:** Correlate input and render markers in Unreal Insights.
- **Godot:** Log event receipt and frame submission separately.

## Traps

A timestamp after presenting can mark a submission well before the pixels change. Label the endpoints on every trace.

## In VR

Measure controller response separately from head motion reprojection.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Understanding and Measuring PC Latency](https://developer.nvidia.com/blog/understanding-and-measuring-pc-latency/) (NVIDIA). Distinguish instrumented PC latency from an end-to-end display measurement.
- [NVIDIA Ada Science](https://images.nvidia.com/aem-dam/Solutions/geforce/ada/ada-lovelace-architecture/nvidia-ada-gpu-science.pdf#page=9) (NVIDIA). Compare the queued and just-in-time Reflex pipelines in figure 8 on page 9.
- [Introducing NVIDIA Reflex: Optimize and Measure Latency in Competitive Games](https://www.nvidia.com/en-us/geforce/news/reflex-low-latency-platform/) (NVIDIA). Trace the path from mouse to pixels and see how the render queue contributes.
- [Reflex SDK](https://developer.nvidia.com/performance-rendering-tools/reflex) (NVIDIA). Check which timing markers and low-latency controls an integration can expose.
