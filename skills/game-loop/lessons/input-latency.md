# From click to photon

Also called: NVIDIA Reflex, click to photon, render queue.

Find the delay hidden behind a high frame rate. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/input-latency/

## Symptoms

- A queue limiter saves 15 ms in click-to-flash tests at unchanged FPS
- Aim lags behind the mouse when the GPU queue fills

## Do not use it when

Avoid using reciprocal FPS as click-to-photon latency.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Attach a frame ID to input, simulation, submission and completion markers. Compare queue depths at fixed GPU cost and measure the same flash externally.

- **Unity:** Associate input events with profiler frame IDs.
- **Unreal:** Correlate input and render markers in Unreal Insights.
- **Godot:** Log event receipt and frame submission separately.

## Traps

A timestamp after presenting can mark a submission well before the pixels change. Label the endpoints on every trace.

## Check that it worked

Report median and 95th percentile over 100 trials with and without queue limiting. Record display position and refresh rate.

## In VR

Measure controller response separately from head motion reprojection.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Understanding and Measuring PC Latency](https://developer.nvidia.com/blog/understanding-and-measuring-pc-latency/) (NVIDIA). Distinguish instrumented PC latency from an end-to-end display measurement.
- [NVIDIA Ada Science](https://images.nvidia.com/aem-dam/Solutions/geforce/ada/ada-lovelace-architecture/nvidia-ada-gpu-science.pdf#page=9) (NVIDIA). Compare the queued and just-in-time Reflex pipelines in figure 8 on page 9.
- [Introducing NVIDIA Reflex: Optimize and Measure Latency in Competitive Games](https://www.nvidia.com/en-us/geforce/news/reflex-low-latency-platform/) (NVIDIA). Trace the path from mouse to pixels and see how the render queue contributes.
- [Reflex SDK](https://developer.nvidia.com/performance-rendering-tools/reflex) (NVIDIA). Check which timing markers and low-latency controls an integration can expose.
