## Why naive hemisphere path tracing explodes into snow

The Rendering Equation is deceptively short: outgoing radiance equals emitted light plus the integral of incoming light times surface reflectance (`BRDF`) times `cos(θ)` over the hemisphere. The naive Monte Carlo estimator shoots a ray from the camera, picks a cosine-weighted random direction on the hemisphere at every bounce, and adds light whenever a ray happens to strike an emissive surface.

Plug in real numbers for an indoor room with a `0.2 m × 0.2 m` ceiling lamp `4 m` above the floor:

- Solid angle subtended by the lamp from the floor: `Ω ≈ A / d² = 0.04 / 16 = 0.0025 steradians`.
- Total hemisphere solid angle: `2π ≈ 6.283 steradians`.
- Probability that a random diffuse bounce ray hits the lamp: `0.0025 / 6.283 ≈ 0.04%` (**1 in 2,513 rays**).

At `1 sample per pixel (spp)`, `99.96%` of pixels miss the lamp completely (pitch black), while the `0.04%` that hit receive a massive `2,500×` spike ("fireflies"). Because Monte Carlo standard error converges at **`O(1 / √N)`**, reducing noise by `10×` requires **`100×` more samples** — you would need roughly **`250,000 spp`** just to match a clean direct shadow!

Real path tracers never rely on blind random walks to find lights. They combine three variance-reduction techniques: **Next Event Estimation (NEE)**, **Multiple Importance Sampling (MIS)**, and **Russian Roulette**.

---

## The geometric mental model: NEE + Veach MIS

At every surface hit, there are two complementary ways to sample direct illumination from a light source:

```text
  Strategy A: Light Sampling (NEE)            Strategy B: BSDF Sampling
  Pick random point on light, cast            Pick direction from surface BSDF
  shadow ray toward it.                       lobe, check if ray hits light.

         [Small Light]                               [Huge Softbox]
           ▲   ▲   ▲                                  ▲    ▲    ▲
          /    │    \                                  \   │   /
         /  p_light   \                              narrow mirror lobe
        /   is HIGH    \                                 \ │ /
  ═════●═════════════════                      ═══════════●══════════════
    Rough floor: NEE wins!                       Glossy metal: BSDF wins!
```

- **Rough surface + small light:** Light sampling (`p_light`) hits the light 100% of the time; BSDF sampling (`p_bsdf`) almost always misses.
- **Glossy mirror + large area light:** BSDF sampling hits the exact reflected sliver; light sampling sprays rays across the whole lamp and misses the mirror lobe.

If you simply add both strategies together, you **double-count** direct lighting. Eric Veach's **Multiple Importance Sampling (MIS)** weights each sample by the **power heuristic** `w_a = p_a² / (p_a² + p_b²)`:

- Both PDFs **must be in the same units** (solid angle, `sr⁻¹`). Converting an area-sampled light PDF `p_A = 1 / Area` into solid angle uses the geometric Jacobian: `p_ω = p_A · dist² / max(dot(lightNormal, -dirToLight), ε)`.
- Whenever one strategy is good (`p_a >> p_b`), its weight approaches `1.0` and the noisy strategy's weight drops near `0.0` — automatically giving you the best of both worlds with **zero bias**.

Finally, instead of cutting paths off at a hard bounce limit (which darkens glass and white rooms), **Russian Roulette** randomly terminates low-throughput paths with survival probability `q = clamp(maxChannel(throughput), 0.05, 0.95)` and divides surviving paths by `q` (`throughput /= q`), keeping the expected value mathematically exact.

---

## Complete C++ path tracer loop (NEE + MIS + Russian Roulette)

Below is a complete, compilable path-integrator core showing the exact area-to-solid-angle conversion, Veach power heuristic, MIS bookkeeping across bounces, and Russian Roulette termination.

```cpp
#include <algorithm>
#include <cmath>
#include <cstdint>

static constexpr float PI = 3.14159265359f;
static constexpr float INV_PI = 0.31830988618f;

struct Vec3 {
    float x, y, z;
    Vec3 operator+(Vec3 o) const { return {x + o.x, y + o.y, z + o.z}; }
    Vec3 operator-(Vec3 o) const { return {x - o.x, y - o.y, z - o.z}; }
    Vec3 operator*(float s) const { return {x * s, y * s, z * s}; }
    Vec3 operator*(Vec3 o) const { return {x * o.x, y * o.y, z * o.z}; }
    Vec3 operator/(float s) const { return {x / s, y / s, z / s}; }
    Vec3& operator+=(Vec3 o) { x += o.x; y += o.y; z += o.z; return *this; }
};

inline float dot(Vec3 a, Vec3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline Vec3 cross(Vec3 a, Vec3 b) {
    return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x};
}
inline Vec3 normalize(Vec3 v) {
    float len = std::sqrt(dot(v, v));
    return (len > 1e-8f) ? (v / len) : Vec3{0, 1, 0};
}

// Fast PCG hash RNG for per-pixel sampling.
struct RNG {
    uint32_t state;
    float nextFloat() {
        state = state * 747796405u + 2891336453u;
        uint32_t word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
        return float((word >> 22u) ^ word) * (1.0f / 4294967296.0f);
    }
};

struct Ray { Vec3 origin, dir; };

struct Hit {
    bool valid;
    float t;
    Vec3 pos, normal;
    Vec3 albedo, emission;
    float lightArea;   // > 0 if hit surface is an emissive area light
    bool isDelta;      // True for pure mirror/glass (zero solid-angle PDF)
};

struct AreaLightSample {
    Vec3 pos, normal, emission;
    float pdfArea;     // 1 / (lightCount * lightArea)
};

struct Scene {
    Hit trace(Ray r) const;
    bool occluded(Vec3 p, Vec3 dir, float maxDist) const;
    AreaLightSample sampleUniformLight(RNG& rng) const;
    float lightPdfArea(const Hit& lightHit) const;
};

// Veach power heuristic (beta = 2).
inline float misPowerWeight(float pdfA, float pdfB) {
    float a2 = pdfA * pdfA;
    float b2 = pdfB * pdfB;
    return a2 / std::max(a2 + b2, 1e-12f);
}

// Duff et al. (2017) branchless orthonormal basis from unit normal n.
inline void buildONB(Vec3 n, Vec3& t, Vec3& b) {
    float sign = std::copysign(1.0f, n.z);
    float a = -1.0f / (sign + n.z);
    float d = n.x * n.y * a;
    t = {1.0f + sign * n.x * n.x * a, sign * d, -sign * n.x};
    b = {d, sign + n.y * n.y * a, -n.y};
}

inline Vec3 sampleCosineHemisphere(Vec3 n, RNG& rng, float& outPdf) {
    float u1 = rng.nextFloat();
    float u2 = rng.nextFloat();
    float r = std::sqrt(u1);
    float phi = 2.0f * PI * u2;
    Vec3 local{r * std::cos(phi), r * std::sin(phi), std::sqrt(std::max(0.0f, 1.0f - u1))};
    Vec3 t, b;
    buildONB(n, t, b);
    outPdf = local.z * INV_PI;
    return normalize(t * local.x + b * local.y + n * local.z);
}

Vec3 tracePath(const Scene& scene, Ray ray, RNG& rng, int maxBounces) {
    Vec3 radiance{0, 0, 0};
    Vec3 throughput{1, 1, 1};
    float prevBsdfPdf = 0.0f;
    bool prevWasDelta = true; // Camera ray acts like a delta event (no prior NEE)

    for (int bounce = 0; bounce < maxBounces; ++bounce) {
        Hit hit = scene.trace(ray);
        if (!hit.valid) break;

        // 1. Account for hitting an emissive surface (BSDF-sampled light hit).
        if (hit.emission.x > 0.0f || hit.emission.y > 0.0f || hit.emission.z > 0.0f) {
            if (bounce == 0 || prevWasDelta) {
                radiance += throughput * hit.emission;
            } else {
                // Convert light area PDF to solid-angle PDF for MIS against prevBsdfPdf.
                float cosLight = std::max(dot(hit.normal, ray.dir * -1.0f), 0.0f);
                if (cosLight > 1e-6f) {
                    float lightPdfOmega = scene.lightPdfArea(hit) * (hit.t * hit.t) / cosLight;
                    float wBsdf = misPowerWeight(prevBsdfPdf, lightPdfOmega);
                    radiance += throughput * hit.emission * wBsdf;
                }
            }
            break; // Emissive light terminates path (or continue if light also reflects)
        }

        // Offset origin slightly along normal to prevent self-intersection acne.
        Vec3 safeOrigin = hit.pos + hit.normal * 1e-4f;

        // 2. Next Event Estimation (explicit shadow ray toward a sampled light).
        if (!hit.isDelta) {
            AreaLightSample ls = scene.sampleUniformLight(rng);
            Vec3 toLight = ls.pos - safeOrigin;
            float dist2 = dot(toLight, toLight);
            float dist = std::sqrt(dist2);
            Vec3 wi = toLight / dist;

            float cosSurface = dot(hit.normal, wi);
            float cosLight   = dot(ls.normal, wi * -1.0f);

            if (cosSurface > 1e-5f && cosLight > 1e-5f) {
                if (!scene.occluded(safeOrigin, wi, dist - 2e-4f)) {
                    float lightPdfOmega = ls.pdfArea * dist2 / cosLight;
                    float bsdfPdf       = cosSurface * INV_PI; // Lambertian cosine PDF
                    Vec3  brdf          = hit.albedo * INV_PI;

                    float wLight = misPowerWeight(lightPdfOmega, bsdfPdf);
                    radiance += throughput * brdf * ls.emission * (cosSurface * wLight / lightPdfOmega);
                }
            }
        }

        // 3. Sample next bounce direction from surface BSDF.
        float bsdfPdf = 0.0f;
        Vec3 nextDir = sampleCosineHemisphere(hit.normal, rng, bsdfPdf);
        if (bsdfPdf < 1e-7f) break;

        // For cosine-weighted Lambertian: (albedo/pi) * cos(theta) / (cos(theta)/pi) = albedo.
        throughput = throughput * hit.albedo;
        prevBsdfPdf = bsdfPdf;
        prevWasDelta = hit.isDelta;
        ray = {safeOrigin, nextDir};

        // 4. Unbiased Russian Roulette termination after bounce 2.
        if (bounce >= 2) {
            float maxT = std::max({throughput.x, throughput.y, throughput.z});
            float survive = std::clamp(maxT, 0.05f, 0.95f);
            if (rng.nextFloat() > survive) break;
            throughput = throughput / survive;
        }
    }
    return radiance;
}
```

> [!IMPORTANT] Never mix area PDFs and solid-angle PDFs in MIS
> Feeding `p_area` directly into `misPowerWeight(p_area, p_bsdf)` is the single most common path-tracer bug. `p_area` has units `m⁻²` while `p_bsdf` has units `sr⁻¹`. The ratio changes with scene scale, silently biasing brightness by orders of magnitude.

---

## Real-time hardware budgets and why secondary rays hurt

At `1920×1080` (`2.07 million` pixels) and `60 fps` (`16.67 ms`), tracing just `1 spp` with `2` bounces plus `2` NEE shadow rays executes **`~10.3 million rays per frame`** (`~620 million rays/sec`).

Modern RT hardware (RTX 40-series / RDNA 3) traces `5–15 Grays/sec` on coherent primary rays, yet real-time path tracing still runs right at the `8–12 ms` limit. Two hardware bottlenecks dominate:

| Stage | Typical 1080p GPU cost | Primary bottleneck |
| --- | --- | --- |
| Primary rays / G-Buffer | `0.5–1.2 ms` | Rasterizing primary hits is 3–5× faster than ray-tracing them |
| Incoherent bounce + NEE rays | `3.5–7.0 ms` | **Divergence**: 32/64 warp threads hit different BVH nodes & materials |
| Spatiotemporal denoiser (NRD / SVGF) | `1.5–3.0 ms` | Fullscreen bilateral filter bandwidth + history reprojection |
| ReSTIR DI / GI reservoir pass | `1.0–2.0 ms` | Necessary when scenes have `1,000+` lights (uniform NEE breaks down) |

Because incoherent bounce threads scatter across the BVH and material shaders, modern real-time path tracers use **Shader Execution Reordering (SER)** or **wavefront path tracing** (sorting active rays into per-material/direction bins in compute queues) to recover **`1.5×–2.5×`** throughput.

---

## Common failure modes and when NOT to use path tracing

- **Double-counting direct light:** Adding `hit.emission` unconditionally while also running NEE doubles direct illumination (looks twice as bright and shifts shadows). Gate emissive hits with MIS (or zero them when `bounce > 0` if using NEE-only).
- **Forgetting `ReSTIR` with many lights:** Uniformly picking `1` light out of `10,000` streetlamps gives `1 / 10,000` probability of hitting the lamp right overhead — you are right back to firefly snow. Use a light BVH or **ReSTIR DI** (reservoir resampling) once a scene exceeds ~16 active area lights.
- **Clamping fireflies blindly:** Hard-clamping sample radiance (`min(L, 10.0)`) removes bright speckles, but permanently darkens glossy reflections and small bright sun highlights. Prefer better sampling (MIS + ReSTIR) and reserve gentle clamping only for diffuse bounce `>= 2`.
- **Specular-Diffuse-Specular (SDS) caustics:** Standard unidirectional path tracing cannot connect a shadow ray through refractive glass onto a floor (light behind glass is occluded to straight NEE rays). Pool caustics need photon mapping, manifold exploration, or dedicated fake caustic projection.
- **When NOT to use path tracing:** Do not use full path tracing for competitive `240 Hz` esports titles, mobile/integrated GPUs without hardware ray tracing, or stylized games whose look depends on hand-authored non-physical lighting. Rasterization + baked lightmaps / probe GI still wins by `5×–10×` in raw performance per watt.
