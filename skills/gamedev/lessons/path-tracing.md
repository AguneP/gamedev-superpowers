# Path tracing

Also called: Monte Carlo path tracing, Monte Carlo rendering, unbiased rendering, RTXDI, ReSTIR, ReSTIR GI, RTX Remix, offline renderer, progressive rendering, reference renderer, ground truth rendering, Path Tracer viewport.

Random paths, averaged until the noise goes away. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/path-tracing/

## Symptoms

- image is grainy and only clears up when the camera stops
- bright single-pixel fireflies sparkle
- small bright lights are lost in noise
- frame time is fine but the denoised image is blurry or smeared
- scenes with many lights are much noisier than scenes with one

## Use it when

As a ground-truth reference to tune raster lighting against, for photo modes, and for high-end PC 'full RT' modes with a strong denoiser. Not for consoles' main mode or VR unless the scene is tiny.

## Not when

Don't ship a path tracer as the main real-time mode, and don't write one in-house when the engine has one (Unreal Path Tracer, Unity HDRP Path Tracing, Blender Cycles); HDRP is in maintenance mode, so don't expect new features. Use it as a reference for tuning raster or baked lighting, and for photo modes. It is out of reach for VR and consoles' main mode.

## Targets and checks

Run a convergence test: render at 16, 64, 256 and 1024 samples and measure error against a 4096-sample reference; use independent seeds and compare RMS errors over many trials. Expect about half the standard error per quadrupling with finite variance, until reference noise matters. Compare mean brightness with and without explicit light sampling. Run a white-furnace test: a white diffuse sphere in a uniform white environment must render as 1.0 within 0.01. Assert that accumulation resets when the camera or a light moves, and count fireflies (pixels over 10x the median). Runnable recipes: [visual](../../game-verify/visual.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Write a path tracer for the reference/photo mode: per pixel, trace a camera ray, at each hit do next-event estimation to one light chosen by power (including selection probability in the solid-angle PDF, the surface cosine in the numerator and complementary MIS weights for light samples and BRDF hits on emitters), sample the next direction from the BRDF, apply Russian roulette after 3 bounces, accumulate progressively while the camera is still, and reset on any change. For real-time, use ReSTIR DI for direct lighting with temporal and spatial reuse at 1 spp, and feed the result plus albedo, normal, depth and motion vectors to a denoiser.

- **Unity:** HDRP Path Tracing override: progressive, accumulates while the camera is still; intended for reference and cinematics, with the OptiX/OIDN denoisers available.
- **Unreal:** The Path Tracer viewport/MRQ mode is an offline-quality reference that accumulates samples; real-time games instead use Lumen or RTXDI/ReSTIR via the NVIDIA plugins.
- **Godot:** No built-in path tracer; bake references with LightmapGI or an external renderer, and compare screenshots.

## Traps

Uniform hemisphere sampling, which wastes most rays on dark directions. Picking lights uniformly in scenes with one sun and 500 dim lamps. Fireflies from rare high-energy paths that the denoiser smears into blobs. Forgetting to reset accumulation when the camera or lights change. Comparing a 1 spp path tracer to raster without a denoiser and concluding it cannot work.

## In VR

Real-time path tracing is out of reach for standalone VR and impractical for PC VR and PSVR2 at 90-120 Hz stereo. Use a path tracer offline to bake lightmaps and probes, or as a reference to check that baked VR lighting matches.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [The rendering equation](https://doi.org/10.1145/15886.15902) (James T. Kajiya, 1986). Defines the integral every path tracer estimates, and introduces path tracing itself.
- [Physically Based Rendering: From Theory to Implementation (4th ed.)](https://pbr-book.org/4ed/contents) (Matt Pharr, Wenzel Jakob, Greg Humphreys, 2023). The standard reference on Monte Carlo integration, importance sampling, MIS and path tracing, with full source code. Free online.
- [Spatiotemporal reservoir resampling for real-time ray tracing with dynamic direct lighting](https://research.nvidia.com/publication/2020-07_spatiotemporal-reservoir-resampling-real-time-ray-tracing-dynamic-direct) (Benedikt Bitterli, Chris Wyman, Matt Pharr, Peter Shirley, Aaron Lefohn, Wojciech Jarosz, 2020). ReSTIR: reservoir-based resampling with temporal and spatial reuse, making scenes with millions of dynamic lights feasible at 1 spp.
- [ReSTIR GI: Path Resampling for Real-Time Path Tracing](https://doi.org/10.1111/cgf.14378) (Y. Ouyang, S. Liu, M. Kettunen, M. Pharr, J. Pantaleoni, 2021). Extends ReSTIR from direct light to indirect bounces by reusing secondary path samples.
- [Optimally combining sampling techniques for Monte Carlo rendering](https://doi.org/10.1145/218380.218498) (Eric Veach, Leonidas J. Guibas, 1995). Multiple importance sampling: the balance and power heuristics used in nearly every path tracer.
- [Ray Tracing: The Rest of Your Life](https://raytracing.github.io/books/RayTracingTheRestOfYourLife.html) (Peter Shirley, Trevor David Black, Steve Hollasch, 2025). Short, hands-on introduction to Monte Carlo, PDFs and importance sampling in a toy path tracer.
- [RT: Overdrive in Cyberpunk 2077 Ultimate Edition - Pushing Path Tracing One Step Further](https://www.nvidia.com/en-us/on-demand/session/gdc24-gdc1002/) (NVIDIA, CD PROJEKT RED, 2024). A shipped real-time path tracer: ReSTIR GI, radiance caching and DLSS Ray Reconstruction in an open-world game.

Shipped games:

- **Cyberpunk 2077**: Path tracing lets every light, sometimes hundreds, cast shadows with NVIDIA's RTXDI, and adds indirect diffuse and specular light without a probe grid. Two bounces were chosen as the balance between quality and performance. [Cyberpunk 2077 Ray Tracing: Overdrive Mode - CD PROJEKT RED, RTX Inside The Game Interview](https://www.nvidia.com/en-us/geforce/news/cyberpunk-2077-ray-tracing-overdrive-mode-interview/)
