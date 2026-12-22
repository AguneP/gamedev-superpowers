## Why naive hemisphere path tracing explodes into snow

The Rendering Equation is deceptively short: outgoing radiance equals emitted light plus the integral of incoming light times surface reflectance (`BRDF`) times `cos(θ)` over the hemisphere. The naive Monte Carlo estimator shoots a ray from the camera, picks a cosine-weighted random direction on the hemisphere at every bounce, and adds light whenever a ray happens to strike an emissive surface.

Plug in real numbers for an indoor room with a `0.2 m × 0.2 m` ceiling lamp `4 m` above the floor:

- Solid angle subtended by the lamp from the floor: `Ω ≈ A / d² = 0.04 / 16 = 0.0025 steradians`.
- A cosine-weighted ray straight up has density near `1/π` per steradian. Directly under the lamp the hit probability is about `0.0025/π`, or **one ray in 1,257**. A uniform hemisphere sampler would hit about half as often.

Most single samples miss this direct contribution. With independent paths of finite variance, reducing standard error tenfold takes about a hundred times as many samples. Sample the lamp deliberately to reduce variance. Use multiple importance sampling to combine the two estimates and Russian roulette to limit work on long paths.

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

- **Rough surface + small light:** Light sampling (`p_light`) targets the lamp directly, though another object can block it; BSDF sampling (`p_bsdf`) almost always misses.
- **Glossy mirror + large area light:** BSDF sampling hits the exact reflected sliver; light sampling sprays rays across the whole lamp and misses the mirror lobe.

If you simply add both strategies together, you **double-count** direct lighting. Eric Veach's **Multiple Importance Sampling (MIS)** weights each sample by the **power heuristic** `w_a = p_a² / (p_a² + p_b²)`:

- Both PDFs **must be in the same units** (solid angle, `sr⁻¹`). Converting an area-sampled light PDF `p_A = P(select light) / Area` into solid angle uses the geometric Jacobian: `p_ω = p_A · dist² / dot(lightNormal, -dirToLight)` for a front-facing one-sided light. Reject nonpositive cosines.
- Whenever one strategy is good (`p_a >> p_b`), its weight approaches `1.0` and the noisy strategy's weight drops near `0.0` — automatically giving you the best of both worlds with **zero bias**.

Finally, instead of cutting paths off at a hard bounce limit (which darkens glass and white rooms), **Russian Roulette** randomly terminates low-throughput paths with survival probability `q = clamp(maxChannel(throughput), 0.05, 0.95)` and divides surviving paths by `q` (`throughput /= q`), keeping the expected value mathematically exact.

---

## Diffuse C++17 path tracer loop (NEE + MIS + Russian Roulette)

Supply the Scene methods below with at least one uniformly sampled, one-sided area light, opaque diffuse surfaces with unit normals and a black sky. Return the same selection and area density from both light methods. The example uses small offsets for room-scale geometry. A finite bounce limit cuts off longer paths.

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
        return float(((word >> 22u) ^ word) >> 8u) * (1.0f / 16777216.0f);
    }
};

struct Ray { Vec3 origin, dir; };

struct Hit {
    bool valid;
    float t;
    Vec3 pos, normal;
    Vec3 albedo, emission;
    float lightArea;   // > 0 if hit surface is an emissive area light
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
    double a2 = double(pdfA) * pdfA;
    double b2 = double(pdfB) * pdfB;
    return a2 > 0 ? float(a2 / (a2 + b2)) : 0.0f;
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

    for (int bounce = 0; bounce <= maxBounces; ++bounce) {
        Hit hit = scene.trace(ray);
        if (!hit.valid) break;

        // 1. Account for hitting an emissive surface (BSDF-sampled light hit).
        if (hit.emission.x > 0.0f || hit.emission.y > 0.0f || hit.emission.z > 0.0f) {
            if (dot(hit.normal, ray.dir) >= 0.0f) break;
            if (bounce == 0) {
                radiance += throughput * hit.emission;
            } else {
                // Convert light area PDF to solid-angle PDF for MIS against prevBsdfPdf.
                float cosLight = std::max(dot(hit.normal, ray.dir * -1.0f), 0.0f);
                if (cosLight > 0.0f) {
                    float lightPdfOmega = scene.lightPdfArea(hit) * (hit.t * hit.t) / cosLight;
                    float wBsdf = misPowerWeight(prevBsdfPdf, lightPdfOmega);
                    radiance += throughput * hit.emission * wBsdf;
                }
            }
            break; // Emissive light terminates path (or continue if light also reflects)
        }

        if (bounce == maxBounces) break;

        // Offset origin slightly along normal to prevent self-intersection acne.
        Vec3 safeOrigin = hit.pos + hit.normal * 1e-4f;

        // 2. Next Event Estimation (explicit shadow ray toward a sampled light).
        {
            AreaLightSample ls = scene.sampleUniformLight(rng);
            Vec3 toLight = ls.pos - safeOrigin;
            float dist2 = dot(toLight, toLight);
            float dist = std::sqrt(dist2);
            Vec3 wi = (dist > 0) ? toLight / dist : Vec3{};

            float cosSurface = dot(hit.normal, wi);
            float cosLight   = dot(ls.normal, wi * -1.0f);

            if (cosSurface > 0 && cosLight > 0 && ls.pdfArea > 0) {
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
        if (bsdfPdf <= 0.0f) break;

        // For cosine-weighted Lambertian: (albedo/pi) * cos(theta) / (cos(theta)/pi) = albedo.
        throughput = throughput * hit.albedo;
        prevBsdfPdf = bsdfPdf;
        ray = {safeOrigin, nextDir};

        // 4. Unbiased Russian Roulette termination after bounce 2.
        if (bounce >= 2) {
            float maxT = std::max({throughput.x, throughput.y, throughput.z});
            float survive = std::clamp(maxT, 0.05f, 0.95f);
            if (rng.nextFloat() >= survive) break;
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

Those counts assume every path reaches both bounces. Time primary visibility, secondary traversal, shading and denoising separately on the target scene. Neighboring rays can diverge after a bounce. If material work dominates, try grouping active rays by material and measure the queue cost as well.

---

## Common failure modes and when NOT to use path tracing

- **Double-counting direct light:** Adding `hit.emission` unconditionally while also running NEE doubles direct illumination (looks twice as bright and shifts shadows). Gate emissive hits with MIS (or skip only paths already fully covered by an explicit estimator).
- **Forgetting `ReSTIR` with many lights:** Uniformly picking `1` light out of `10,000` streetlamps gives `1 / 10,000` probability of hitting the lamp right overhead — you are right back to firefly snow. Use a light BVH or **ReSTIR DI** (reservoir resampling) when uniform selection wastes samples on distant lights.
- **Clamping fireflies blindly:** Hard-clamping sample radiance (`min(L, 10.0)`) removes bright speckles, but permanently darkens glossy reflections and small bright sun highlights. Prefer better sampling (MIS + ReSTIR) and reserve gentle clamping only for diffuse bounce `>= 2`.
- **Specular-Diffuse-Specular (SDS) caustics:** Standard unidirectional path tracing cannot connect a shadow ray through refractive glass onto a floor (light behind glass is occluded to straight NEE rays). Pool caustics need photon mapping, manifold exploration, or dedicated fake caustic projection.
- **When NOT to use path tracing:** Do not use full path tracing for competitive `240 Hz` esports titles, mobile/integrated GPUs without hardware ray tracing, or stylized games whose look depends on hand-authored non-physical lighting. Measure rasterization with baked lighting and probes as a baseline.
