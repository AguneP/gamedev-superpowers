## Why Euler angles break in 3D

Storing a character or camera orientation as three angles `(yaw, pitch, roll)` feels intuitive until you pitch straight up—and suddenly lose an entire axis of rotation.

Consider the standard intrinsic `Z-Y-X` Euler rotation matrix `R = R_z(psi) * R_y(theta) * R_x(phi)` (yaw `psi`, pitch `theta`, roll `phi`). When you apply small angular increments `(dphi, dtheta, dpsi)` over time, the resulting world-space angular velocity `omega` is linked to the Euler rates by the **Euler Jacobian** `J`:

```text
omega = J(theta, psi) * [ dphi/dt, dtheta/dt, dpsi/dt ]^T

        [ cos(psi)*cos(theta)   -sin(psi)   0 ]
J     = [ sin(psi)*cos(theta)    cos(psi)   0 ]
        [     -sin(theta)           0       1 ]

det(J) = cos(theta)
```

Now look at what happens as pitch `theta` approaches `±90°`:

1. **Rank collapse (gimbal lock).** At `theta = +90°`, `cos(theta) = 0`, so `det(J) = 0`. Column 1 becomes `[0, 0, -1]^T` and column 3 is `[0, 0, +1]^T`. Roll and yaw now spin around the **exact same world axis**—your 3-DOF controller has collapsed into a 2-DOF mechanism, and there is an entire direction of angular velocity it cannot produce.
2. **Velocity explosion near the poles.** Even before hitting `90°`, inverting `J` to compute the Euler rates needed for a smooth turn divides by `cos(theta)`. At `theta = 89.5°`, `1 / cos(89.5°) = 114.6`—a gentle `1°/s` yaw turn demands a `114.6°/s` gimbal whip, making cameras and aircraft violently snap overhead.
3. **Interpolation arcs wildly.** Linearly interpolating `(yaw, pitch, roll)` between two orientations does not follow a shortest path on the sphere of rotations (`SO(3)`); a turret rotating between two clean poses dips, rolls, and sweeps through a bloated curve.

**Unit quaternions** avoid the coordinate singularity altogether by lifting 3D rotations onto the 4D unit hypersphere `S^3`.

---

## Unit quaternions and the rotation sandwich

A quaternion `q = w + xi + yj + zk` (stored as `(x, y, z, w)` or `(w, v)` where `v = (x, y, z)`) represents a rotation of angle `theta` around a unit axis `u` using the **half-angle**:

```text
q = [ cos(theta / 2),  u * sin(theta / 2) ]
||q||^2 = w^2 + x^2 + y^2 + z^2 = 1
```

Hamilton's multiplication rule for `p = (p_w, p_v)` and `q = (q_w, q_v)` is:

```text
p * q = ( p_w * q_w - dot(p_v, q_v),
          p_w * q_v + q_w * p_v + cross(p_v, q_v) )
```

To rotate a 3D vector `v` by a unit quaternion `q`, embed `v` as a pure quaternion `(0, v)` and evaluate the **sandwich product**:

```text
v' = q * (0, v) * q^-1
```

Because `||q|| = 1`, the inverse is just the conjugate `q^-1 = q* = (w, -x, -y, -z)`—no division or matrix inversion needed. Multiplying on both sides cancels the scalar part back to zero and applies the half-angle twice, yielding a full `theta` rotation.

### The fast cross-product form

Expanding `q * (0, v) * q*` naively runs two full quaternion multiplies (32 multiplies, 24 adds). Simplifying the algebra using the BAC-CAB vector identity collapses it to **15 multiplies and 15 adds**—faster than building a 3×3 matrix when rotating a single vector:

```text
t  = 2 * cross(q.xyz, v)
v' = v + q.w * t + cross(q.xyz, t)
```

| Operation | Multiplies | Adds | Storage | Best use case |
| --- | --- | --- | --- | --- |
| Rotate 1 vector (sandwich cross form) | 15 | 15 | 16 B (`float4`) | Per-entity transform, bone/joint queries |
| Convert quat to 3×3 matrix + rotate `N` vectors | 15 + 9N | 12 + 6N | 36 B (`mat3`) | Skinning or transforming batches (`N >= 3`) |
| Compose two rotations (quat vs `mat3`) | 16 vs 27 | 12 vs 18 | 16 B vs 36 B | Deep skeletal hierarchies (`50–200` joints) |

---

## Double cover and the sign-flip trap

Because `q` uses `theta / 2`, negating every component gives:

```text
-q = [ -cos(theta / 2), -u * sin(theta / 2) ]
   = [  cos((theta + 2*pi) / 2),  u * sin((theta + 2*pi) / 2) ]
```

Rotating by `theta + 360°` lands on the exact same 3D orientation, and indeed `(-q) * v * (-q)* = (-1)^2 * (q * v * q*) = q * v * q*`. Mathematically, unit quaternions (`SU(2)`) are a **double cover** of 3D rotations (`SO(3)`): every physical orientation corresponds to two antipodal points `q` and `-q` on `S^3`.

This causes one of the most notorious animation bugs in game development. Suppose keyframe `A` is at `0°` (`q_a = [1, 0, 0, 0]`) and keyframe `B` is at `10°`—except the exporter stored it in the opposite hemisphere as `-q_b ≈ [-0.996, -0.087, 0, 0]`.

- Their 4D dot product is `dot(q_a, -q_b) = -0.996 < 0`.
- Interpolating from `q_a` to `-q_b` travels `175°` across `S^3`, which rotates the 3D bone by **350° the long way around** instead of `10°`!

> [!WARNING] Always align hemispheres before blending
> Before any SLERP, NLERP, or multi-pose weighted sum, test `dot(q0, q1) < 0.0f`. If negative, negate `q1` (all four components). In an N-way blend, align every input quaternion against the first (or highest-weight) quaternion so all operands sit in the same half-space.

---

## SLERP vs NLERP: angular velocity and cost

Once `q0` and `q1` are in the same hemisphere (`cosTheta = dot(q0, q1) >= 0`), there are two standard ways to interpolate at `t in [0, 1]`:

1. **SLERP (Spherical Linear Interpolation)** walks the exact great-circle geodesic on `S^3` at **strictly constant angular velocity**:
   `slerp(q0, q1, t) = (sin((1 - t) * omega) * q0 + sin(t * omega) * q1) / sin(omega)`, where `omega = acos(cosTheta)`.
2. **NLERP (Normalized Linear Interpolation)** blends linearly along the 4D chord and projects back onto the unit sphere:
   `nlerp(q0, q1, t) = normalize((1 - t) * q0 + t * q1)`.

They trace the **exact same 3D path**; the only difference is speed along the arc. NLERP moves slightly faster near `t = 0.5` and slightly slower near the endpoints.

| Angle between `q0` and `q1` (3D) | Max NLERP angular error | Typical SLERP cost (x64 scalar) | Typical NLERP cost (x64 scalar) |
| --- | --- | --- | --- |
| `10°` (`omega = 5°` on `S^3`) | `0.002°` | ~45–75 cycles (`acos` + 3 `sin` + `div`) | ~8–12 cycles (`fma` + `rsqrt`) |
| `60°` (`omega = 30°` on `S^3`) | `0.45°` | ~45–75 cycles | ~8–12 cycles |
| `120°` (`omega = 60°` on `S^3`) | `3.67°` | ~45–75 cycles | ~8–12 cycles |
| `170°` (`omega = 85°` on `S^3`) | `10.9°` | ~45–75 cycles | ~8–12 cycles |

Notice two practical consequences for real engines:

- **Animation sampling (30–60 Hz keyframes):** Adjacent keyframes rarely differ by more than `15°–30°`. NLERP's speed deviation is invisible (`< 0.1°`), it is **commutative** (unlike SLERP, blending `A + B + C` does not depend on order), and it runs 5–7× faster—saving milliseconds across 100 characters × 80 bones.
- **Camera rails & large-step turns (`> 60°`):** Use SLERP (or a fast polynomial SLERP approximation) when angular velocity constancy is noticeable or when interpolating sparsely placed waypoints.

---

## Core quaternion math in C++

```cpp
#include <algorithm>
#include <cmath>
#include <cstdint>

struct Vec3 {
    float x, y, z;
};

struct Quat {
    float x, y, z, w; // Scalar last: matches SIMD (SSE/NEON) and GLSL vec4 layout.
};

inline Vec3 cross(Vec3 a, Vec3 b) {
    return { a.y * b.z - a.z * b.y,
             a.z * b.x - a.x * b.z,
             a.x * b.y - a.y * b.x };
}

inline float dot(Quat a, Quat b) {
    return a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
}

inline Quat normalize(Quat q) {
    float lenSq = dot(q, q);
    if (lenSq <= 1e-12f) return { 0.0f, 0.0f, 0.0f, 1.0f };
    float invLen = 1.0f / std::sqrt(lenSq);
    return { q.x * invLen, q.y * invLen, q.z * invLen, q.w * invLen };
}

// Hamilton product: applies b first, then a.
inline Quat mul(Quat a, Quat b) {
    return {
        a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
        a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
        a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
        a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z
    };
}

// Fast sandwich product: v' = q * (0, v) * q* (15 muls, 15 adds).
inline Vec3 rotateVec(Quat q, Vec3 v) {
    Vec3 qv{ q.x, q.y, q.z };
    Vec3 c1 = cross(qv, v);
    Vec3 t{ 2.0f * c1.x, 2.0f * c1.y, 2.0f * c1.z };
    Vec3 c2 = cross(qv, t);
    return {
        v.x + q.w * t.x + c2.x,
        v.y + q.w * t.y + c2.y,
        v.z + q.w * t.z + c2.z
    };
}

// Shortest-path NLERP: fast, commutative, safe for multi-bone animation blends.
inline Quat nlerp(Quat a, Quat b, float t) {
    if (dot(a, b) < 0.0f) {
        b = { -b.x, -b.y, -b.z, -b.w };
    }
    float s = 1.0f - t;
    return normalize({
        s * a.x + t * b.x,
        s * a.y + t * b.y,
        s * a.z + t * b.z,
        s * a.w + t * b.w
    });
}

// Shortest-path SLERP: constant angular velocity with small-angle NLERP fallback.
inline Quat slerp(Quat a, Quat b, float t) {
    float cosTheta = dot(a, b);
    if (cosTheta < 0.0f) {
        b = { -b.x, -b.y, -b.z, -b.w };
        cosTheta = -cosTheta;
    }

    // Clamp to [0, 1] to prevent acos(1.0000001f) -> NaN, and fall back to NLERP
    // near zero angle where 1 / sin(omega) loses precision.
    if (cosTheta > 0.9995f) {
        return nlerp(a, b, t);
    }

    cosTheta = std::clamp(cosTheta, 0.0f, 1.0f);
    float omega = std::acos(cosTheta);
    float invSin = 1.0f / std::sin(omega);
    float wa = std::sin((1.0f - t) * omega) * invSin;
    float wb = std::sin(t * omega) * invSin;

    return {
        wa * a.x + wb * b.x,
        wa * a.y + wb * b.y,
        wa * a.z + wb * b.z,
        wa * a.w + wb * b.w
    };
}
```

---

## Tangent-frame packing into a single SNORM16 quaternion

In a standard mesh vertex buffer, storing a full normal-mapping TBN basis (`Normal`, `Tangent`, `Bitangent` as three `float3`s) takes **36 bytes per vertex**—or **28 bytes** with `Normal` (`float3`) + `Tangent.xyzw` (`float4`). On a 5-million-vertex scene, that is 140–180 MB of vertex bandwidth every depth/G-buffer pass.

Because `[T, B, N]` is an orthonormal 3×3 rotation matrix (with optional reflection `handedness = ±1` for mirrored UV islands), you can convert the proper right-handed basis `[T, handedness * B, N]` into a single unit quaternion and quantize it into **`int16_t[4]` (`SNORM16`) = 8 bytes per vertex**—a **3.5× to 4.5× reduction** in tangent-frame memory.

The trick is encoding the 1-bit UV handedness (`+1` or `-1`) **without adding another byte**, using the double-cover property:

1. Build a right-handed basis matrix (`det = +1`) by flipping `B` if `dot(cross(N, T), B) < 0`.
2. Convert that matrix to a unit quaternion `q` with `q.w >= 0`.
3. Clamp `q.w` away from zero (`bias = 1.0f / 32767.0f`) and renormalize `(x, y, z)`, so `q.w` is **strictly positive** after 16-bit quantization.
4. If the original TBN frame was left-handed (`handedness < 0`), negate the entire quaternion `q = -q`. Because `q` and `-q` decode to the **same** 3×3 rotation, the sign of `q.w` survives intact as a free 1-bit handedness flag!

```cpp
#include <array>

struct PackedTBN {
    int16_t x, y, z, w; // 8 bytes total (VK_FORMAT_R16G16B16A16_SNORM)
};

// Encodes orthonormal (T, B, N) into 8 bytes; sign of w stores bitangent handedness.
PackedTBN packTangentFrame(Vec3 T, Vec3 B, Vec3 N) {
    // 1. Detect handedness and force a proper right-handed rotation matrix (det = +1).
    Vec3 expectedB = cross(N, T);
    float handedness = (expectedB.x * B.x + expectedB.y * B.y + expectedB.z * B.z) < 0.0f
                           ? -1.0f
                           : 1.0f;
    Vec3 B_rh = { B.x * handedness, B.y * handedness, B.z * handedness };

    // Columns of M are [T, B_rh, N]: m[row][col].
    float m00 = T.x, m01 = B_rh.x, m02 = N.x;
    float m10 = T.y, m11 = B_rh.y, m12 = N.y;
    float m20 = T.z, m21 = B_rh.z, m22 = N.z;

    // 2. Shepperd's method: choose largest diagonal branch to avoid division by ~0.
    Quat q;
    float trace = m00 + m11 + m22;
    if (trace > 0.0f) {
        float s = std::sqrt(trace + 1.0f) * 2.0f;
        q = { (m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, 0.25f * s };
    } else if (m00 > m11 && m00 > m22) {
        float s = std::sqrt(1.0f + m00 - m11 - m22) * 2.0f;
        q = { 0.25f * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s };
    } else if (m11 > m22) {
        float s = std::sqrt(1.0f + m11 - m00 - m22) * 2.0f;
        q = { (m01 + m10) / s, 0.25f * s, (m12 + m21) / s, (m02 - m20) / s };
    } else {
        float s = std::sqrt(1.0f + m22 - m00 - m11) * 2.0f;
        q = { (m02 + m20) / s, (m12 + m21) / s, 0.25f * s, (m10 - m01) / s };
    }
    q = normalize(q);

    // 3. Canonicalize w >= 0, then enforce |w| >= 1 LSB so sign bit never quantizes to 0.
    if (q.w < 0.0f) q = { -q.x, -q.y, -q.z, -q.w };
    constexpr float kBias = 1.0f / 32767.0f;
    if (q.w < kBias) {
        float scale = std::sqrt(1.0f - kBias * kBias);
        q.x *= scale;
        q.y *= scale;
        q.z *= scale;
        q.w = kBias;
    }

    // 4. Encode reflection via double-cover negation.
    if (handedness < 0.0f) {
        q = { -q.x, -q.y, -q.z, -q.w };
    }

    auto toSnorm16 = [](float v) -> int16_t {
        return static_cast<int16_t>(std::round(std::clamp(v, -1.0f, 1.0f) * 32767.0f));
    };
    return { toSnorm16(q.x), toSnorm16(q.y), toSnorm16(q.z), toSnorm16(q.w) };
}
```

And the matching vertex shader unpack recovers `N`, `T`, and `B` in a handful of MAD instructions:

```glsl
void unpackTangentFrame(vec4 q, out vec3 T, out vec3 B, out vec3 N) {
    // q arrives normalized from R16G16B16A16_SNORM; renormalize after vertex interpolation if needed.
    float handedness = (q.w < 0.0) ? -1.0 : 1.0;

    // Column 0 (Tangent) and Column 2 (Normal) of the rotation matrix from q:
    T = vec3(
        1.0 - 2.0 * (q.y * q.y + q.z * q.z),
        2.0 * (q.x * q.y + q.w * q.z),
        2.0 * (q.x * q.z - q.w * q.y)
    );
    N = vec3(
        2.0 * (q.x * q.z + q.w * q.y),
        2.0 * (q.y * q.z - q.w * q.x),
        1.0 - 2.0 * (q.x * q.x + q.y * q.y)
    );
    B = cross(N, T) * handedness;
}
```

> [!TIP] Watch vertex interpolation across UV mirror seams
> Never interpolate a packed `q` directly across a triangle whose vertices have opposite handedness signs (`q.w` positive on one vertex, negative on another). Split vertices along mirrored UV seams—just as you already do for normal-mapped tangents—so every triangle has consistent `sign(q.w)`.

---

## Common failure modes

- **Forgetting periodic renormalization:** Repeatedly multiplying incremental rotations (`q = dq * q`) drifts `||q||` off `1.0` due to float32 rounding. After a few thousand frames, `q * v * q*` scales vectors by `||q||^2`, silently inflating or shrinking objects. Renormalize after every integration step.
- **Unclamped `acos(dot)` NaNs:** Two identical unit quaternions can have `dot(a, b) = 1.0000001f` from rounding; `std::acos(1.0000001f)` returns `NaN` and propagates across the entire skeletal hierarchy in one frame.
- **Using raw `mat3`-to-`quat` without Shepperd's branching:** Dividing by `sqrt(1 + trace)` alone blows up whenever the rotation approaches `180°` (`trace -> -1`), producing `NaN` tangents on back-facing UV islands.
- **Expecting quaternions to store non-uniform scale or shear:** A unit quaternion strictly represents `SO(3)` rigid rotations. Always decompose TRS transforms into separate `(translation, rotation, scale)` before converting to quaternions.
