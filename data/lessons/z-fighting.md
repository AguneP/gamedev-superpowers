## Why distant walls shimmer and flicker

Place a poster decal 2 cm in front of a concrete wall in a scene with `near = 0.1 m` and `far = 1,000 m`. Up close it looks crisp. Walk back 200 meters, where one depth step spans 2.4 cm, and the decal tears into jagged, crawling bands—**Z-fighting**.

The root cause is the hyperbolic mapping of perspective projection combined with finite depth-buffer bits. In a standard `[0, 1]` depth buffer (Direct3D / Vulkan), view-space distance `z` maps to normalized device depth `z_ndc` as:

```text
z_ndc(z) = (f / (f - n)) * (1 - n / z)
```

Plug in `near = 0.1 m`, `far = 1,000 m`:

- At `z = 0.1 m` -> `z_ndc = 0.0000`
- At `z = 0.2 m` -> `z_ndc = 0.5000` (**half the entire depth buffer is gone in the first 10 cm!**)
- At `z = 1.0 m` -> `z_ndc = 0.9001` (**90% of the range is consumed within 1 meter of the lens!**)
- At `z = 100 m` -> `z_ndc = 0.9991`
- At `z = 1,000 m` -> `z_ndc = 1.0000`

Everything between `100 m` and `1,000 m` is crammed into the last `0.09%` of the `[0, 1]` interval. On a 24-bit integer depth buffer (`D24_UNORM`), that entire 900-meter stretch gets only `~15,000` discrete depth steps—leaving steps of **9.5 cm** at `400 m` and **60 cm** at `1,000 m`. Any two surfaces closer than one step quantize to the exact same bit pattern and randomly win or lose per pixel.

---

## IEEE-754 float32 mantissa distribution vs integer depth

Switching from `D24_UNORM` to `D32_SFLOAT` (32-bit IEEE-754 float) sounds like it should fix everything. In a standard `[0, 1]` depth buffer, **it barely helps at all**.

Look at how IEEE-754 `float32` distributes its representable numbers `(-1)^s * 2^(e - 127) * (1 + m / 2^23)`:

```text
Range on [0, 1]         Exponent e    Representable floats    Step size (ULP)
───────────────────────────────────────────────────────────────────────────────
[0.5,       1.0     )     -1          8,388,608 (2^23)        2^-24 ≈ 5.96e-8
[0.25,      0.5     )     -2          8,388,608 (2^23)        2^-25 ≈ 2.98e-8
[0.125,     0.25    )     -3          8,388,608 (2^23)        2^-26 ≈ 1.49e-8
...
[0.000122,  0.000244)    -13          8,388,608 (2^23)        2^-36 ≈ 1.46e-11
```

Every time you halve the value toward `0`, IEEE-754 gives you **another 8.39 million representable numbers**—double the density! There are just as many `float32` values in `[0.0001, 0.0002)` as in the entire top half `[0.5, 1.0)`.

Now see what happens when you pair `D32_SFLOAT` with a **standard** `[0, 1]` depth buffer:

- `z in [0.1 m, 0.2 m]` lands in `z_ndc in [0.0, 0.5)`—hogging **over 1 billion** floating-point values for the 10 cm right in front of the camera's nose!
- `z in [0.2 m, 1,000 m]` lands in `z_ndc in [0.5, 1.0]`—a **single exponent bucket** with `ULP = 2^-24`, giving **exact same 24-bit uniform spacing as `D24_UNORM`**!

Standard `D32_SFLOAT` wastes 99% of its floating-point exponent bits where you don't need them and runs out of precision at the exact same distance as `D24_UNORM`.

---

## The Reverse-Z precision proof

Now flip the mapping: send the **near plane to `1.0`** and the **far plane to `0.0`** (with an infinite far plane, `z_ndc(z) = n / z`).

Let's derive the minimum resolvable world-space depth step `dz_min(z)` for both mappings using `|dz_ndc / dz|` and `ULP(z_ndc)`:

### 1. Standard `[0, 1]` on `D32_SFLOAT`

For `z >= 2n`, `z_ndc` sits in `[0.5, 1.0]`, so `ULP(z_ndc) = 2^-24` (constant). Differentiating `z_ndc = (f / (f - n)) * (1 - n / z)`:

```text
|dz_ndc / dz| = (n * f) / ((f - n) * z^2)  ≈  n / z^2

dz_min(z) = ULP(z_ndc) / |dz_ndc / dz|  ≈  2^-24 * (z^2 / n)
```

Error grows **quadratically** with `z^2`! Double the distance, and precision gets **4× worse**.

### 2. Reverse-Z `[1, 0]` on `D32_SFLOAT` (infinite far plane)

With `z_ndc(z) = n / z`, we have `|dz_ndc / dz| = n / z^2`. What is `ULP(z_ndc)`? For any float `v`, `ULP(v)` lies in `[2^-24 * v, 2^-23 * v]`, because doubling `z` halves `z_ndc` and drops it into the next finer exponent bucket! Substituting `v = n / z`:

```text
ULP(n / z)  ≈  2^-23.5 * (n / z)

dz_min(z) = ULP(n / z) / (n / z^2)
          ≈ (2^-23.5 * n / z) / (n / z^2)
          =  2^-23.5 * z   (n cancels out completely!)
```

The hyperbolic `1 / z` compression of perspective projection **cancels** the exponential `2^e` bit distribution of IEEE-754 floats! Precision degrades only **linearly** with `z` (roughly 1 part in 10 million of camera distance), and pushing `near` closer or `far` to infinity barely hurts far-plane accuracy.

| Distance `z` (`near = 0.1 m`, `far = 10 km`) | `D24_UNORM` Standard | `D32_SFLOAT` Standard | `D32_SFLOAT` Reverse-Z (inf far) |
| --- | --- | --- | --- |
| `1 m` | `0.0006 mm` | `0.0006 mm` | `0.00007 mm` |
| `10 m` | `0.06 mm` | `0.06 mm` | `0.0009 mm` |
| `100 m` | `5.96 mm` | `5.96 mm` | `0.012 mm` |
| `1,000 m` (1 km) | `59.6 cm` | `59.6 cm` | `0.073 mm` (**8,200× better**) |
| `10,000 m` (10 km) | `59.6 m` (unusable) | `59.6 m` (unusable) | `0.91 mm` (**65,000× better**) |
| `100,000 m` (100 km) | clipped | clipped | `11 mm` |

> [!IMPORTANT] Reverse-Z requires `D32_SFLOAT` and `[0, 1]` clip space
> Reversing a `D24_UNORM` integer buffer buys **zero** extra precision because integer spacing is uniform across `[0, 1]`. Likewise, default OpenGL clip space `[-1, 1]` puts `0` in the middle of the frustum instead of at the far plane—you MUST call `glClipControl(GL_LOWER_LEFT, GL_ZERO_TO_ONE)` in OpenGL 4.5+ (Direct3D 12, Vulkan, Metal, and WebGPU already use `[0, 1]`).

---

## Infinite far-plane Reverse-Z projection matrix

Sending `far -> infinity` simplifies the projection matrix, eliminates far-plane clipping on distant mountains or planets, and keeps the best possible floating-point mantissa utilization.

For a **right-handed** view space (camera looks down `-Z`, so visible points have `z_view < 0`, distance `d = -z_view`) mapping into `[0, 1]` NDC depth (Vulkan / D3D12 / OpenGL with `ZERO_TO_ONE`):

```text
      [ f / aspect    0        0       0    ]
P  =  [     0         f        0       0    ]     where f = 1 / tan(fovY / 2)
      [     0         0        0      near  ]
      [     0         0       -1       0    ]
```

Check the clip-space divide `z_ndc = z_clip / w_clip`:
- `z_clip = near`
- `w_clip = -z_view = d`
- `z_ndc = near / d`

At `d = near`, `z_ndc = 1.0`. As `d -> +infinity`, `z_ndc -> 0.0`. Notice that the `P[2][2]` entry is an exact `0.0`—there is not even a floating-point subtraction to lose precision!

Here is a complete C++ implementation with both the infinite Reverse-Z matrix builder and an exact IEEE-754 ULP precision probe you can run to verify any camera setup:

```cpp
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>

struct Mat4 {
    float m[16]; // Column-major: element (row r, col c) is m[c * 4 + r].
};

// Right-handed view space (-Z forward), [0, 1] Reverse-Z clip space, infinite far plane.
// Note: For Vulkan Y-down clip space, negate m[5].
Mat4 perspectiveReverseZInfiniteRH(float fovYRadians, float aspect, float nearZ) {
    float f = 1.0f / std::tan(fovYRadians * 0.5f);
    Mat4 out{};
    out.m[0]  = f / aspect;
    out.m[5]  = f;
    out.m[11] = -1.0f;  // row 3, col 2: w_clip = -z_view
    out.m[14] = nearZ;  // row 2, col 3: z_clip = +nearZ
    return out;
}

// Left-handed view space (+Z forward), [0, 1] Reverse-Z clip space, infinite far plane.
Mat4 perspectiveReverseZInfiniteLH(float fovYRadians, float aspect, float nearZ) {
    float f = 1.0f / std::tan(fovYRadians * 0.5f);
    Mat4 out{};
    out.m[0]  = f / aspect;
    out.m[5]  = f;
    out.m[11] = 1.0f;   // w_clip = +z_view
    out.m[14] = nearZ;  // z_clip = +nearZ
    return out;
}

// Exact IEEE-754 float32 ULP at positive value v (distance to next representable float).
float float32ULP(float v) {
    uint32_t bits = 0;
    std::memcpy(&bits, &v, sizeof(bits));
    uint32_t nextBits = bits + 1;
    float nextVal = 0.0f;
    std::memcpy(&nextVal, &nextBits, sizeof(nextVal));
    return nextVal - v;
}

// Computes exact minimum resolvable world-space separation (meters) at distance z.
double resolvableDeltaZ(double z, double nearZ, double farZ, bool reverseZ, bool isFloat32) {
    double ndc = 0.0;
    double dNdcDz = 0.0;

    if (reverseZ) {
        // Infinite far plane: z_ndc = near / z
        ndc = nearZ / z;
        dNdcDz = nearZ / (z * z);
    } else {
        // Standard finite [0, 1]: z_ndc = (far / (far - near)) * (1 - near / z)
        double scale = farZ / (farZ - nearZ);
        ndc = scale * (1.0 - nearZ / z);
        dNdcDz = (nearZ * scale) / (z * z);
    }

    double stepNdc = isFloat32
        ? static_cast<double>(float32ULP(static_cast<float>(ndc)))
        : (1.0 / 16777215.0); // D24_UNORM: 2^24 - 1 steps

    return stepNdc / dNdcDz;
}
```

### Pipeline state changes required for Reverse-Z

Flipping the projection matrix alone renders everything inside-out unless you update four things:

1. **Clear depth to `0.0f`** (far), not `1.0f`.
2. **Depth compare op:** `GREATER_OR_EQUAL` (or `GREATER`) instead of `LESS_OR_EQUAL` / `LESS`.
3. **Skybox / background depth:** emit `gl_Position.z = 0.0` (instead of `gl_Position.w`) with compare op `GREATER_OR_EQUAL`.
4. **Depth reconstruction in shaders:** with infinite Reverse-Z, recovering linear view distance from sampled depth `d` is just one reciprocal: `float linearZ = nearZ / max(d, 1e-7);` (far simpler than standard finite-far reconstruction!).

---

## Polygon offset pitfalls

Even with Reverse-Z, truly coplanar surfaces (`dz = 0.0`—such as painted road markings, bullet decals, or wireframe overlays sitting on top of terrain) still fight because triangle rasterizers compute slightly different interpolated `z` values from different vertex coordinates.

Hardware offers `glPolygonOffset(factor, units)` (Direct3D: `DepthBias` + `SlopeScaledDepthBias`):

```text
z_biased = z_ndc + factor * max(|dz/dx|, |dz/dy|) + units * r
```

where `r` is the smallest resolvable depth-buffer increment. In practice, polygon offset is a notorious source of bugs:

1. **Sign flips under Reverse-Z.** Pushing a decal *closer* to the camera means **increasing** `z_ndc` in Reverse-Z (positive bias), whereas standard `[0, 1]` needs a negative bias. Getting the sign wrong buries every decal underground.
2. **`r` is not uniform on `D32_SFLOAT`.** Direct3D scales the constant bias by the exponent of the largest depth in the primitive. The same `units` value therefore moves a near triangle and a far one by different amounts, and a value tuned on `D24_UNORM` does not carry over.
3. **Grazing-angle detachment.** `SlopeScaledDepthBias` multiplies by `max(|dz/dx|, |dz/dy|)`. When a road decal is viewed at a shallow `5°` angle, `|dz/dy|` grows sharply, shoving the decal **through** the car tires or curbs above it.
4. **Vertex-vs-raster mismatch for decals.** Rather than biasing coplanar geometry, modern engines render decals as **deferred projection boxes** (reconstructing world position from the depth buffer and writing directly into the G-buffer albedo/roughness—zero Z-fighting at any distance!) or apply a tiny **projection-matrix depth scale** (`P[2][3] = nearZ * (1.0f + 1e-4f)`) for editor wireframes.

---

## Common failure modes

- **Enabling Reverse-Z without `glClipControl` in OpenGL:** Default OpenGL maps NDC `z` to `[-1, 1]`, placing `0.0` at `z = 2 * near` instead of at the far plane. The `1 / z` vs `2^e` cancellation fails completely.
- **Using `D24_UNORM_S8_UINT` for Reverse-Z:** If you need stencil, switch to `D32_SFLOAT_S8_UINT` (64 bits/pixel, 5 bytes used + 3 padding) rather than keeping 24-bit integer depth. On 1080p that costs ~8 MB extra VRAM—a tiny price for 10,000× better depth precision.
- **Setting `near = 0.001 m` "just in case":** On fixed-point depth this makes every step 100 times wider than `near = 0.1 m`. Reverse-Z with float depth hides the loss until some effect copies depth into a smaller format. Keep `near` between `0.05 m` and `0.2 m` for human-scale games, or render first-person viewmodels in a separate depth range (`[0.9, 1.0]`).
- **Linearizing Reverse-Z depth without guarding `d == 0.0`:** Background sky pixels hold `0.0`, so `nearZ / d` produces `+inf` and poisons screen-space AO, fog, or depth-of-field blurs with `NaN`s when multiplied by `0`.
