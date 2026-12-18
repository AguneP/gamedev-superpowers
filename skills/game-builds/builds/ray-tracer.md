# A ray tracer and path tracer

*light bouncing around a scene, by following rays backward from the camera* · intermediate · a week

Path tracing is the simplest correct model of light in a renderer, and you can write the first version in an afternoon. It gives you the vocabulary (albedo, importance sampling, noise) that real-time ray tracing and denoising lessons assume, and a reference to check every faster approximation against.

**You end up with:** A path tracer that renders spheres, glass, a Cornell box with a light, and a bounding volume hierarchy for about 1,000 objects, with a measured noise curve.

**Build first:** [software-rasterizer](software-rasterizer.md)

## 1. Rays, camera and a sphere

Write a vector type, a ray, a camera and ray-sphere intersection. Color the image by the surface normal.

**Check:** The normal-colored sphere matches the book's figure. The center pixel is about (128, 128, 255).

**Lessons:** [Real-time ray tracing](../../game-lighting/lessons/ray-tracing.md), [Normals](../../game-rendering/lessons/normals.md)

- [Ray Tracing in One Weekend](https://raytracing.github.io/books/RayTracingInOneWeekend.html) (Peter Shirley, Trevor David Black, Steve Hollasch, 2025). Builds exactly this in its first chapters, with the image to compare.

## 2. Diffuse bounces and gamma

Sample antialiasing within each pixel. Scatter diffuse rays in a cosine-weighted way, limit depth, apply a small minimum distance and gamma correct on output.

**Check:** Shadow acne is gone with your minimum distance (test with 0 and 0.001 and see both). A 50% gray sphere under a uniform sky has the same color as the book's figure.

**Lessons:** [Gamma and linear color](../../game-textures/lessons/gamma-linear.md), [Path tracing](../../game-lighting/lessons/path-tracing.md)

- [Ray Tracing in One Weekend](https://raytracing.github.io/books/RayTracingInOneWeekend.html) (Peter Shirley, Trevor David Black, Steve Hollasch, 2025). Diffuse materials, shadow acne and gamma in order.

## 3. Metal, glass and a camera

Add reflection, refraction with Schlick's reflectance and a camera with field of view and defocus blur.

**Check:** A white furnace test: a diffuse sphere with albedo 1 inside a uniform white sky is invisible against the sky (pixel difference under 1%). A glass sphere shows an upside-down image.

**Lessons:** [Reflections](../../game-lighting/lessons/reflections.md), [Real-time ray tracing](../../game-lighting/lessons/ray-tracing.md)

- [Ray Tracing in One Weekend](https://raytracing.github.io/books/RayTracingInOneWeekend.html) (Peter Shirley, Trevor David Black, Steve Hollasch, 2025). Metals, dielectrics and camera models.
- [Physically Based Rendering: From Theory to Implementation](https://pbr-book.org/) (Matt Pharr, Wenzel Jakob, Greg Humphreys). The background on why these formulas are physically right.

## 4. Speed up with a BVH

Put objects into a bounding volume hierarchy and test rays against boxes first.

**Check:** A scene of 500 spheres renders at least 5 times faster than the brute-force version and the images are identical (difference 0).

**Lessons:** [Spatial partitioning](../../game-collision/lessons/spatial-partitioning.md), [Profiling and instrumentation](../../game-performance/lessons/profiling-instrumentation.md)

- [Ray Tracing: The Next Week](https://raytracing.github.io/books/RayTracingTheNextWeek.html) (Peter Shirley, Trevor David Black, Steve Hollasch, 2025). Builds the BVH and shows the speed-up on a large scene.

## 5. Textures, lights and the Cornell box

Add image and noise textures, emissive materials, quads and the Cornell box.

**Check:** Render the Cornell box with 10, 40, 160 and 640 samples per pixel and compute the error against a very high sample reference. The error falls roughly as 1 divided by the square root of the sample count: each 4x in samples roughly halves it.

**Lessons:** [Path tracing](../../game-lighting/lessons/path-tracing.md), [Global illumination](../../game-lighting/lessons/global-illumination.md)

- [Ray Tracing: The Next Week](https://raytracing.github.io/books/RayTracingTheNextWeek.html) (Peter Shirley, Trevor David Black, Steve Hollasch, 2025). Covers textures, lights and the Cornell box scene.

## 6. Sample the lights

Replace purely random bounces with importance sampling toward the light and combine the two with the correct weights.

**Check:** The Cornell box with light sampling reaches the same error as the unbiased version with at least 4 times fewer samples. The average image brightness is unchanged (within 1%), which shows no bias.

**Lessons:** [Path tracing](../../game-lighting/lessons/path-tracing.md), [Ray tracing denoisers](../../game-lighting/lessons/denoising.md)

- [Ray Tracing: The Rest of Your Life](https://raytracing.github.io/books/RayTracingTheRestOfYourLife.html) (Peter Shirley, Trevor David Black, Steve Hollasch, 2025). Introduces probability density functions and sampling toward lights.
- [Coding Adventure: Ray Tracing](https://www.youtube.com/watch?v=Qz0KTGYJtUk) (Sebastian Lague, 2023). A visual build of a path tracer from scratch, good to see the same ideas run live.

## Go further

- Add a spatial denoiser and compare it with more samples at equal time.
- Render triangle meshes and loaded OBJ files with the BVH.
- Move the tracer to WebGPU compute and compare the speed.
- Add a physically based microfacet material from the book's chapters.

Background for people: https://gamedevsuperpowers.com/build/ray-tracer/
