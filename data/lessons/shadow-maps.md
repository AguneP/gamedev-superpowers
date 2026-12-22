## Why a single shadow map fails on every outdoor scene

Shadow mapping is conceptually trivial: render the scene's depth from the light's point of view into a texture, then during the main pass transform each pixel into light space and check whether it lies farther than the stored depth.

Try that naively on a `500 m × 500 m` outdoor level with a `2048 × 2048` orthographic directional shadow map, and three artifacts destroy the image immediately:

1. **Extreme perspective aliasing:** Each shadow texel covers `500 / 2048 = 24.4 cm` of world space! A `10 cm` fence post or character weapon disappears between texel centers, and near the camera every shadow edge looks like giant Minecraft stair-steps.
2. **Shadow acne:** A shadow texel stores one flat depth sample perpendicular to the light ray. On a sloped surface at angle `θ` to the light, half of the triangle lying inside that texel sits *behind* the texel center by `Δz ≈ 0.5 · texelSize · tan(θ)` — causing the surface to self-shadow in ugly zebra stripes.
3. **Peter-panning:** Adding a big constant depth bias (`0.05`) to erase acne on steep slopes pushes shadows off flat ground, detaching characters' feet and wall bases from their shadows so everything looks like it is floating.

Fixing shadow maps permanently requires tackling **resolution allocation** (Cascaded Shadow Maps + texel snapping) and **bias geometry** (normal-offset bias) together.

---

## The geometric mental model: CSM + texel snapping + normal bias

First, why does a single map waste resolution? A perspective camera concentrates pixels near the camera and stretches them over hundreds of meters in the distance. **Cascaded Shadow Maps (CSM)** slice the view frustum into `3–4` depth ranges (blending logarithmic and linear splits, Zhang et al.) and give each slice its own `2048 × 2048` shadow map:

```text
  Camera ──►│ C0 (0–12m) │   C1 (12–40m)   │     C2 (40–130m)     │   C3 (130–400m)   │
  Texel size:   ~1.5 cm        ~4.8 cm              ~16 cm               ~48 cm
  (2048 map, 60° vertical field of view, 16:9, bounding-sphere fit)

  Normal-offset bias vs constant depth bias on a sloped surface:

     Light ray ▼                Texel flat depth step
         │  ───[ texel ]───     (half the slope sits below the texel depth!)
         │        ╱ ↖
         │      ╱     N (normal offset shifts sample OUT along N by texelSize * filter * sin(θ))
         ▼    ╱
```

Second, why do shadows crawl and shimmer ("shadow swimming") when the camera moves or rotates? Two subtle bugs cause it:

- **Fitting the ortho box to the camera frustum's tight AABB:** Rotating the camera changes the light-space AABB width/height every frame, resizing every shadow texel continuously. Fix: fit each cascade's ortho box to the frustum's **bounding sphere** (rotation-invariant radius `R`!).
- **Unaligned ortho origin:** Translating the camera by `0.3` texels shifts the entire shadow grid by `0.3` texels, causing every shadow edge to crawl. Fix: **snap** the light-space ortho center `(cx, cy)` to exact multiples of `worldUnitsPerTexel = (2 * R) / shadowMapRes`.

---

## Complete C++ CSM texel-snapping builder + GLSL normal-bias PCF

First, the CPU side that guarantees rock-solid, zero-shimmer cascade matrices (standard `[0, 1]` clip depth, 0 near the light and 1 far from it):

```cpp
#include <algorithm>
#include <array>
#include <cmath>

struct Vec3 { float x, y, z; };
struct Vec4 { float x, y, z, w; };
struct Mat4 { float m[16]; }; // Column-major

// Helpers assumed from your math library:
Mat4 inverse(const Mat4& a);
Mat4 lookAt(Vec3 eye, Vec3 target, Vec3 up);
Mat4 orthoZO(float l, float r, float b, float t, float zNear, float zFar);
Mat4 mul(const Mat4& a, const Mat4& b);
Vec3 transformPoint(const Mat4& m, Vec3 p);

struct Cascade {
    Mat4 lightViewProj;
    float splitDepth;        // Far clip of this cascade in positive view-space Z
    float worldUnitsPerTexel;
};

// Practical split scheme (Zhang et al. 2006): blend log and linear splits.
void computeCascadeSplits(float camNear, float camFar, float lambda,
                          int count, float* outSplits) {
    float ratio = camFar / camNear;
    float range = camFar - camNear;
    for (int i = 0; i < count; ++i) {
        float p = float(i + 1) / float(count);
        float zLog = camNear * std::pow(ratio, p);
        float zLin = camNear + range * p;
        outSplits[i] = lambda * zLog + (1.0f - lambda) * zLin;
    }
}

Cascade buildStabilizedCascade(const Mat4& invCamViewProj,
                               float sliceNear01, float sliceFar01,
                               Vec3 lightDirUnit,
                               int shadowRes,
                               float casterPullback) {
    // 1. Unproject the 8 NDC corners of this frustum slice into world space.
    std::array<Vec3, 8> corners{};
    int idx = 0;
    for (int z = 0; z < 2; ++z) {
        float ndcZ = (z == 0) ? sliceNear01 : sliceFar01;
        for (int y = 0; y < 2; ++y) {
            for (int x = 0; x < 2; ++x) {
                Vec3 ndc{x ? 1.0f : -1.0f, y ? 1.0f : -1.0f, ndcZ};
                corners[idx++] = transformPoint(invCamViewProj, ndc);
            }
        }
    }

    // 2. Compute rotation-invariant bounding sphere (stops shimmer on camera rotation).
    Vec3 center{0, 0, 0};
    for (Vec3 c : corners) { center.x += c.x; center.y += c.y; center.z += c.z; }
    center.x *= 0.125f; center.y *= 0.125f; center.z *= 0.125f;

    float radius = 0.0f;
    for (Vec3 c : corners) {
        float dx = c.x - center.x, dy = c.y - center.y, dz = c.z - center.z;
        radius = std::max(radius, std::sqrt(dx * dx + dy * dy + dz * dz));
    }
    // Round radius up to a fixed step so sub-millimeter float drift never resizes texels.
    radius = std::ceil(radius * 16.0f) / 16.0f;

    // 3. Build light view matrix and SNAP the origin to exact shadow texel increments.
    Vec3 up = (std::abs(lightDirUnit.y) > 0.99f) ? Vec3{0, 0, 1} : Vec3{0, 1, 0};
    Mat4 lightView = lookAt({0, 0, 0}, lightDirUnit, up);

    Vec3 centerLS = transformPoint(lightView, center);
    float worldUnitsPerTexel = (2.0f * radius) / float(shadowRes);
    centerLS.x = std::floor(centerLS.x / worldUnitsPerTexel) * worldUnitsPerTexel;
    centerLS.y = std::floor(centerLS.y / worldUnitsPerTexel) * worldUnitsPerTexel;

    // Pull near plane backward so tall buildings/mountains behind the camera still cast shadows!
    float zNear = -centerLS.z - radius - casterPullback;
    float zFar  = -centerLS.z + radius;
    Mat4 lightProj = orthoZO(
        centerLS.x - radius, centerLS.x + radius,
        centerLS.y - radius, centerLS.y + radius,
        zNear, zFar
    );

    // The caller sets splitDepth from computeCascadeSplits().
    return {mul(lightProj, lightView), 0.0f, worldUnitsPerTexel};
}
```

Now the GLSL fragment shader using **normal-offset bias** scaled directly by `worldUnitsPerTexel` and a rotated 16-tap Vogel-disk PCF kernel:

```glsl
#version 450

layout(binding = 0) uniform sampler2DArrayShadow shadowCascades;

layout(std140, binding = 1) uniform ShadowUniforms {
    mat4  lightVP[4];
    vec4  splitDepths;        // View-space far Z of cascades 0..3
    vec4  texelWorldSize;     // worldUnitsPerTexel of cascades 0..3
    vec4  lightDir;           // Unit vector pointing FROM surface TO light
    float shadowMapInvRes;    // 1.0 / 2048.0
} sh;

// Interleaved gradient noise (Jimenez 2014) rotates PCF taps per pixel cleanly.
float ign(vec2 pixelPos) {
    return fract(52.9829189 * fract(dot(pixelPos, vec2(0.06711056, 0.00583715))));
}

float sampleCascadeShadow(vec3 worldPos, vec3 geomNormal, float viewDepth, vec2 fragCoord) {
    // 1. Pick cascade index from positive linear view depth.
    int c = 3;
    if (viewDepth < sh.splitDepths.x)      c = 0;
    else if (viewDepth < sh.splitDepths.y) c = 1;
    else if (viewDepth < sh.splitDepths.z) c = 2;

    // 2. Normal-offset bias: half a texel facing the light, more at grazing angles.
    //    It grows with the filter radius, because outer taps reach farther down the slope.
    const float FILTER_TEXELS = 2.0;
    float ndl = clamp(dot(geomNormal, sh.lightDir.xyz), 0.0, 1.0);
    float sinTheta = sqrt(max(1.0 - ndl * ndl, 0.0));
    vec3 biasedPos = worldPos + geomNormal * (sh.texelWorldSize[c] * (0.5 + (FILTER_TEXELS + 0.5) * sinTheta));

    vec4 clip = sh.lightVP[c] * vec4(biasedPos, 1.0);
    vec3 ndc  = clip.xyz / clip.w;
    vec2 uv   = ndc.xy * 0.5 + 0.5;
    float refDepth = ndc.z - 2.0 / 65535.0; // two steps of a 16-bit map

    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0 || refDepth > 1.0) {
        return 1.0;
    }

    // 3. 16-tap rotated Vogel-disk PCF (hardware bilinear 2x2 compare per tap).
    const int TAPS = 16;
    const float GOLDEN_ANGLE = 2.39996323;
    float angleOffset = ign(fragCoord) * 6.2831853;
    float filterRadiusUV = FILTER_TEXELS * sh.shadowMapInvRes;

    float lit = 0.0;
    for (int i = 0; i < TAPS; ++i) {
        float r = sqrt((float(i) + 0.5) / float(TAPS)) * filterRadiusUV;
        float theta = float(i) * GOLDEN_ANGLE + angleOffset;
        vec2 offset = vec2(cos(theta), sin(theta)) * r;
        lit += texture(shadowCascades, vec4(uv + offset, float(c), refDepth));
    }
    return lit / float(TAPS);
}
```

---

## What each setting costs

Shadow maps look cheap until you multiply by cascade count and resolution:

| Configuration | Depth VRAM | Texels to clear and fill | Smallest texel over 100 m |
| --- | --- | --- | --- |
| 4 × `1024²` `D16_UNORM` | `8 MB` | `4.2 million` | `9.8 cm` |
| 4 × `2048²` `D16_UNORM` | `32 MB` | `16.8 million` | `4.9 cm` |
| 4 × `2048²` `D32_FLOAT` | `64 MB` | `16.8 million` | `4.9 cm` |
| 4 × `4096²` `D32_FLOAT` | `256 MB` | `67.1 million` | `2.4 cm` |

Resolution does not change the vertex work. Every caster is transformed again for each cascade it touches, so time the shadow pass in your own scene before and after changing the caster count, the distance and the resolution.

Three practical tricks cut shadow cost:

- **Prefer `D16_UNORM` for orthographic cascades.** Orthographic projection distributes depth **linearly**! Across a `200 m` light frustum, `16-bit` depth gives `200 / 65535 ≈ 3 mm` uniform precision everywhere — half the memory bandwidth of `D32_FLOAT` with no far-plane precision loss (unlike perspective spot-light shadows, which need Reverse-Z `D32_FLOAT`).
- **Time-slice distant cascades.** Cascade 0 (near camera) updates every frame at 60 Hz; Cascade 3 (`130–400 m` away) only updates every 4th frame or when the sun moves.
- **Always use the *geometric* vertex normal for normal-offset bias**, never the high-frequency normal-mapped shading normal — otherwise bumpy brick normal maps push shadow coordinates sideways into neighboring walls and create light leaks.

---

## Common failure modes and when NOT to use CSM

- **Forgetting `casterPullback` on the light near plane:** If `zNear` tightly hugs the camera frustum, a skyscraper standing `80 m` behind the camera gets clipped out of the shadow pass and its shadow suddenly vanishes from the street in front of you.
- **Using front-face culling to "fix" acne:** Rendering only back-faces into the shadow map eliminates acne on thick closed solids, then fails completely on single-sided foliage, thin sheet-metal walls, and open ground planes (causing bright light leaks along wall seams).
- **Hard cascade seam lines:** Switching abruptly from Cascade 0 to Cascade 1 creates a visible sharpness line sliding across the ground. Dither or linearly blend across the outer `10%` overlap band of each cascade.
- **When NOT to use standard CSM:** For scenes with **50+ dynamic local lights** or millimeter-sharp shadows across vast distances without cascade seams, prefer **Virtual Shadow Maps (VSM)** (paged sparse shadow tiles shaded on demand) or **hardware ray-traced shadows** (no texels, so no cascade seams and far less acne, at the price of RT hardware and a denoiser).
