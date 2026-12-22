# ReSTIR for many lights

Also called: ReSTIR DI, reservoir resampling, RTXDI, RIS.

Reuse promising light samples without counting them twice. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/restir/

## Symptoms

- too many shadow rays for thousands of lights
- reservoir reuse changes brightness

## Not when

Sum a short culled light list exactly when it costs less than reuse and validation.

## Targets and checks

Freeze a small light set. Compare long-run means with exhaustive shading and check brightness after changing the number of candidates. Runnable recipes: [visual](../../game-verify/visual.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Offer fresh candidates with weight target / proposal and increment M for each draw, including zero weights. Replace the winner with probability weight / updated sum when positive. Merge compatible history with weight currentTarget(oldWinner) × oldW × oldM and add oldM to M. Reject invalid reprojections, stale IDs and changes in sampling support. Return zero for an empty reservoir. Otherwise multiply the winner’s current visible contribution by W = sum / (M × selectedTarget).

- **Unity:** Prototype reservoirs in compute buffers and reset on camera cuts.
- **Unreal:** Validate a custom direct-light pass against the path tracer.
- **Godot:** Use ping-pong storage buffers in RenderingDevice and compare with a small exhaustive loop.

## Traps

A retained winner represents many draws. Counting it once while keeping its full weight brightens the frame. Reusing an old shadow decision can also leave light behind moving blockers. Compare the time average against exhaustive direct lighting before adding a denoiser.

## In VR

Keep screen history separate per eye and check binocular noise.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Spatiotemporal reservoir resampling for real-time ray tracing with dynamic direct lighting](https://research.nvidia.com/publication/2020-07_spatiotemporal-reservoir-resampling-real-time-ray-tracing-dynamic-direct) (Bitterli et al., 2020). Check reservoir normalization, reuse and bias in direct lighting.
- [RTXDI](https://github.com/NVIDIA-RTX/RTXDI) (NVIDIA). Trace the initial, temporal and spatial passes in a real implementation.
- [ReSTIR GI: Path Resampling for Real-Time Path Tracing](https://doi.org/10.1111/cgf.14378) (Y. Ouyang, S. Liu, M. Kettunen, M. Pharr, J. Pantaleoni, 2021). Extends ReSTIR from direct light to indirect bounces by reusing secondary path samples.

Shipped games:

- **Cyberpunk 2077**: A translation pass maps light indices from one frame to the next. Primitive lights go through ReSTIR with uniform sampling, emissive surfaces and the sky use BRDF sampling, and spatial samples are not fed back into the temporal loop. [Cyberpunk 2077 – Ray Tracing: Overdrive, ReSTIR Integration](https://intro-to-restir.cwyman.org/presentations/2023ReSTIR_Course_Cyberpunk_2077_Integration.pdf)
