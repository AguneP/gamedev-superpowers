# ReSTIR for many lights

Also called: ReSTIR DI, reservoir resampling, RTXDI, RIS.

Reuse promising light samples without counting them twice. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/restir/

## Symptoms

- too many shadow rays for thousands of lights
- reservoir reuse changes brightness

## Do not use it when

Sum a short culled light list exactly when it costs less than reuse and validation.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Use candidate weight target / proposal. Store winner, weight sum and M. Re-evaluate the target at the destination before merging compatible reservoirs. Normalize by M times the selected target and test final visibility. Reject stale light IDs and invalid reprojections.

- **Unity:** Prototype reservoirs in compute buffers and reset on camera cuts.
- **Unreal:** Validate a custom direct-light pass against the path tracer.
- **Godot:** Use ping-pong storage buffers in RenderingDevice and compare with a small exhaustive loop.

## Traps

A retained winner represents many draws. Counting it once while keeping its full weight brightens the frame. Reusing an old shadow decision can also leave light behind moving blockers. Compare the time average against exhaustive direct lighting before adding a denoiser.

## Check that it worked

Freeze a small light set. Compare long-run means with exhaustive shading and check brightness after changing the number of candidates.

## In VR

Keep screen history separate per eye and check binocular noise.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Spatiotemporal reservoir resampling for real-time ray tracing with dynamic direct lighting](https://research.nvidia.com/publication/2020-07_spatiotemporal-reservoir-resampling-real-time-ray-tracing-dynamic-direct) (Bitterli et al., 2020). Check reservoir normalization, reuse and bias in direct lighting.
- [RTXDI](https://github.com/NVIDIA-RTX/RTXDI) (NVIDIA). Trace the initial, temporal and spatial passes in a real implementation.
- [ReSTIR GI: Path Resampling for Real-Time Path Tracing](https://doi.org/10.1111/cgf.14378) (Y. Ouyang, S. Liu, M. Kettunen, M. Pharr, J. Pantaleoni, 2021). Extends ReSTIR from direct light to indirect bounces by reusing secondary path samples.
