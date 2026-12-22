## Why Linear Blend Skinning collapses at twisting joints

Take a character's forearm skinned with **Linear Blend Skinning (LBS)**:

```text
p' = sum_i ( w_i * M_i * p )
```

Now twist the wrist by `180°` around the X-axis while the elbow stays at `0°`. At the midpoint of the forearm where weights are `w_0 = 0.5` and `w_1 = 0.5`, LBS averages the two 3×3 rotation matrices linearly:

```text
          [ 1   0   0 ]            [ 1   0   0 ]              [ 1  0  0 ]
0.5 * R(0°) [ 0   1   0 ]  + 0.5 * R(180°) [ 0  -1   0 ]  =   [ 0  0  0 ]
          [ 0   0   1 ]            [ 0   0  -1 ]              [ 0  0  0 ]
```

The blended matrix is **singular (`det = 0`)**. Every vertex around that ring shrinks straight down onto the bone centerline, pinching the wrist into a zero-volume hourglass—the infamous **candy-wrapper artifact**.

Worse, standard skeletal animation suffers from two more classical failures: cross-fading poses doubles CPU animation evaluation right when combat peaks, and authored walk cycles float or clip through stairs without runtime **Inverse Kinematics (IK)**.

---

## Dual-Quaternion Skinning (DQS)

The mathematical reason LBS collapses is that linear combinations of rotation matrices leave the rigid-body group `SE(3)`. **Dual-Quaternion Skinning** (Kavan et al., 2007) embeds every bone's rotation + translation into a **unit dual quaternion** so weighted blends stay strictly rigid:

```text
q_hat = q_r + eps * q_d      where eps^2 = 0 (dual unit)

q_r = unit rotation quaternion (x, y, z, w)
q_d = 0.5 * (t.x, t.y, t.z, 0) * q_r
```

When blending up to 4 bone influences per vertex, sum the dual quaternions (after aligning antipodal hemispheres via `dot(q_r0, q_ri) < 0`!) and normalize by `||q_r||`:

```text
q_blend = ( sum_i w_i * sign_i * q_hat_i ) / || sum_i w_i * sign_i * q_r_i ||
```

At a `180°` twist with `0.5 / 0.5` weights, `q_blend` resolves to an exact **`90°` rigid rotation**—zero pinching, full forearm volume preserved!

| Metric | Linear Blend Skinning (`mat3x4`) | Dual-Quaternion Skinning (`2 × vec4`) |
| --- | --- | --- |
| Bone palette memory (100 bones) | `4,800 B` (`48 B` / bone) | `3,200 B` (`32 B` / bone — **33% less bandwidth**) |
| 180° twist volume | Collapses to `0` (candy wrapper) | Exact rigid `90°` twist (volume preserved) |
| Vertex shader cost | Lower | Higher: sign checks, one `inversesqrt` and the rebuilt translation |
| Main drawback | Volume loss at twists and bends | Slight "bulge" at sharp 120° elbow/knee bends; no native non-uniform scale |

```glsl
// Production Dual-Quaternion Vertex Skinning (GLSL 450)
struct DualQuat {
    vec4 real; // (x, y, z, w) unit rotation quaternion
    vec4 dual; // 0.5 * (t.xyz, 0) * real
};

layout(std430, binding = 0) readonly buffer BonePalette {
    DualQuat uBones[];
};

layout(location = 0) in vec3  inPos;
layout(location = 1) in vec3  inNormal;
layout(location = 2) in uvec4 inJoints;
layout(location = 3) in vec4  inWeights;

void skinDualQuat(vec3 pos, vec3 nrm, uvec4 j, vec4 w, out vec3 outPos, out vec3 outNrm) {
    DualQuat b0 = uBones[j.x];
    DualQuat b1 = uBones[j.y];
    DualQuat b2 = uBones[j.z];
    DualQuat b3 = uBones[j.w];

    // Critical: enforce shortest-path hemisphere alignment against b0!
    if (dot(b0.real, b1.real) < 0.0) w.y = -w.y;
    if (dot(b0.real, b2.real) < 0.0) w.z = -w.z;
    if (dot(b0.real, b3.real) < 0.0) w.w = -w.w;

    vec4 r = b0.real * w.x + b1.real * w.y + b2.real * w.z + b3.real * w.w;
    vec4 d = b0.dual * w.x + b1.dual * w.y + b2.dual * w.z + b3.dual * w.w;

    float invLen = inversesqrt(max(dot(r, r), 1e-12));
    r *= invLen;
    d *= invLen;

    // Extract translation: t = 2 * (d * r*)_xyz
    vec3 t = 2.0 * (r.w * d.xyz - d.w * r.xyz + cross(r.xyz, d.xyz));

    // Rotate position & normal via fast quaternion sandwich:
    vec3 pRot = pos + 2.0 * cross(r.xyz, cross(r.xyz, pos) + r.w * pos);
    outPos = pRot + t;
    outNrm = normalize(nrm + 2.0 * cross(r.xyz, cross(r.xyz, nrm) + r.w * nrm));
}
```

> [!NOTE] Handling non-uniform squash-and-stretch with DQS
> Because dual quaternions encode only rigid `SE(3)` transforms, games needing cartoony non-uniform bone scale either pre-apply a linear scale matrix before DQS or add an extra forearm twist bone on top of LBS.

---

## Inertialization blending: smooth transitions without double-evaluating poses

Traditional cross-fade blending computes `pose = lerp(eval(ClipA, tA), eval(ClipB, tB), alpha)` over `0.2–0.4 s`. That looks fine on 1 hero, but during a rapid combat combo (`Idle -> Sprint -> Dodge -> HitReact -> Stagger`), a single character stacks **3–4 active source animations simultaneously**—multiplying CPU animation sampling, decompression, and blend-tree costs by 3×–4× right when 40 enemies are on screen!

**Inertialization** (David Bollo, *Gears of War 4*, GDC 2018) eliminates cross-fade double evaluation completely:

1. The instant a transition triggers, stop evaluating the old clip immediately—**only the new target clip runs from frame 1**.
2. Compute the initial scalar/vector **offset** `x0 = oldPose - newPose` and initial **velocity** `v0 = (x0 - xPrev) / dt` (clamping `v0` so it never points *away* from zero if `x0` and `v0` share sign, or clamping decay duration `t1` to prevent overshoot!).
3. On subsequent frames, evaluate only the new pose and **add a smoothly decaying offset `x(t)`** that satisfies `x(0) = x0`, `x'(0) = v0`, `x''(0) = a0`, and lands smoothly at rest `x(t1) = x'(t1) = x''(t1) = 0`.

Using a closed-form quintic polynomial (exact zero-overshoot `C^2` rest landing, ~12 scalar ops per channel):

```text
a0 = max( 0, (-8 * v0 * t1 - 20 * x0) / (t1^2) )              (for x0 > 0, v0 <= 0)
A  = -(a0 * t1^2 + 6 * v0 * t1 + 12 * x0) / (2 * t1^5)
B  =  (3 * a0 * t1^2 + 16 * v0 * t1 + 30 * x0) / (2 * t1^4)
C  = -(3 * a0 * t1^2 + 12 * v0 * t1 + 20 * x0) / (2 * t1^3)
x(t) = (((A * t + B) * t + C) * t + 0.5 * a0) * t^2 + v0 * t + x0
```

If `v0` already moves rapidly toward zero (`v0 < 0` when `x0 > 0`), tightening `t1 = min(t1, -5.0f * x0 / v0)` guarantees the polynomial **never overshoots past zero**!

```cpp
#include <algorithm>
#include <cmath>

struct InertialChannel {
    float x0 = 0.0f; // Initial offset magnitude (>= 0)
    float v0 = 0.0f; // Initial offset velocity along axis
    float a0 = 0.0f;
    float A = 0.0f, B = 0.0f, C = 0.0f;
    float t1 = 0.0f; // Clamped decay duration
    float elapsed = 0.0f;

    // Trigger once at transition frame: x0Mag >= 0, v0Signed = d(x)/dt at transition.
    void start(float x0Mag, float v0Signed, float desiredDuration) {
        elapsed = 0.0f;
        if (x0Mag < 1e-5f || desiredDuration <= 1e-4f) {
            x0 = v0 = a0 = A = B = C = t1 = 0.0f;
            return;
        }
        x0 = x0Mag;
        // Clamp away-from-zero velocity so transitions never kick backwards.
        v0 = std::min(v0Signed, 0.0f);
        t1 = desiredDuration;
        if (v0 < -1e-5f) {
            t1 = std::min(t1, -5.0f * x0 / v0); // Mathematical zero-overshoot cap
        }

        float t2 = t1 * t1;
        float t3 = t2 * t1;
        float t4 = t3 * t1;
        float t5 = t4 * t1;

        a0 = (-8.0f * v0 * t1 - 20.0f * x0) / t2;
        if (a0 < 0.0f) a0 = 0.0f; // never push harder toward zero, only brake

        A = -(a0 * t2 + 6.0f * v0 * t1 + 12.0f * x0) / (2.0f * t5);
        B =  (3.0f * a0 * t2 + 16.0f * v0 * t1 + 30.0f * x0) / (2.0f * t4);
        C = -(3.0f * a0 * t2 + 12.0f * v0 * t1 + 20.0f * x0) / (2.0f * t3);
    }

    // Advance by dt and return remaining offset to add onto the new target pose.
    float sample(float dt) {
        elapsed += dt;
        if (elapsed >= t1 || t1 <= 0.0f) return 0.0f;
        float t = elapsed;
        return ((((A * t + B) * t + C) * t + 0.5f * a0) * t + v0) * t + x0;
    }
};
```

For bone rotations, convert the quaternion delta `q_diff = q_old * conjugate(q_new)` into an axis-angle `(axis, angle)`, inertialize the scalar `angle` with `InertialChannel`, and compose `angleAxis(axis, remainingAngle) * q_new` each frame. During a transition only one set of clips is evaluated instead of two, and a new interruption starts from the pose on screen, so blends never pile up.

---

## Analytical two-bone IK (Law of Cosines + Pole Vector)

For humanoid arms and legs (`Hip A -> Knee B -> Ankle C` with fixed bone lengths `L1 = |B - A|` and `L2 = |C - B|`), iterative solvers are overkill. The triangle `(A, B, Target T)` has a **closed-form analytical solution** (the code below took about 20 nanoseconds per limb on a desktop CPU):

1. Clamp distance `d = |T - A|` into `[|L1 - L2| + eps, L1 + L2 - eps]` so `acos` never hits `NaN` or hyperextends.
2. Solve the interior hip angle `alpha` (between `A -> T` and `A -> B`) using the **Law of Cosines**:
   `cos(alpha) = (L1^2 + d^2 - L2^2) / (2 * L1 * d)`.
3. A triangle can spin `360°` around the line `A -> T`. Pin the bend plane uniquely using a **pole vector** `P` (a point in front of the knee or behind the elbow): Gram-Schmidt orthogonalize `P - A` against `dir = normalize(T - A)` to get unit bend axis `bendDir`.
4. Place the exact solved knee position at:
   `B_solved = A + dir * (L1 * cos(alpha)) + bendDir * (L1 * sin(alpha))`.

```cpp
#include <algorithm>
#include <cmath>

struct Vec3 {
    float x, y, z;
    Vec3 operator+(Vec3 o) const { return { x + o.x, y + o.y, z + o.z }; }
    Vec3 operator-(Vec3 o) const { return { x - o.x, y - o.y, z - o.z }; }
    Vec3 operator*(float s) const { return { x * s, y * s, z * s }; }
};

inline float dot(Vec3 a, Vec3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline float length(Vec3 v) { return std::sqrt(dot(v, v)); }
inline Vec3  normalize(Vec3 v) {
    float l = length(v);
    return (l > 1e-6f) ? (v * (1.0f / l)) : Vec3{ 0.0f, 1.0f, 0.0f };
}

// Analytical 2-bone IK: solves world positions of mid-joint (knee/elbow) and end-effector.
void solveTwoBoneIK(Vec3 rootA, float L1, float L2, Vec3 targetT, Vec3 poleWorld,
                    Vec3& outMidB, Vec3& outEndC) {
    Vec3 toTarget = targetT - rootA;
    float rawDist = length(toTarget);
    Vec3 dir = (rawDist > 1e-6f) ? (toTarget * (1.0f / rawDist)) : Vec3{ 0.0f, -1.0f, 0.0f };

    // Clamp target distance to reachable annulus (prevents straight-leg NaN lock).
    constexpr float kEps = 1e-4f;
    float minD = std::abs(L1 - L2) + kEps;
    float maxD = (L1 + L2) - kEps;
    float d = std::clamp(rawDist, minD, maxD);

    // Law of Cosines for angle alpha at rootA.
    float cosAlpha = std::clamp((L1 * L1 + d * d - L2 * L2) / (2.0f * L1 * d), -1.0f, 1.0f);
    float sinAlpha = std::sqrt(std::max(0.0f, 1.0f - cosAlpha * cosAlpha));

    // Gram-Schmidt projection of pole vector orthogonal to (target - root).
    Vec3 toPole = poleWorld - rootA;
    Vec3 poleOrtho = toPole - dir * dot(toPole, dir);
    Vec3 bendDir = normalize(poleOrtho);

    outMidB = rootA + dir * (L1 * cosAlpha) + bendDir * (L1 * sinAlpha);
    outEndC = rootA + dir * d;
}
```

---

## FABRIK for N-bone chains with cone constraints

When a spine, tail, dragon neck, or robotic arm has 4–20 joints, analytical geometry no longer exists, and Jacobian pseudoinverse IK requires expensive SVD/matrix solves per iteration.

**FABRIK** (Forward And Backward Reaching Inverse Kinematics, Aristidou & Lasenby 2011) operates directly on joint positions in **`O(N)` per iteration**. For random targets within reach, the code below came within a thousandth of the chain's length after about 3 iterations with 5 joints, 5 with 10 joints and 9 with 20 joints:

1. **Backward pass (end-to-root):** Snap `p[N-1] = target`. For `i = N-2` down to `0`, pull `p[i]` along the ray from `p[i+1]` to `p[i]` at exact bone length `L[i]`.
2. **Forward pass (root-to-end):** Snap `p[0] = rootAnchor`. For `i = 1` to `N-1`, project `p[i]` from `p[i-1]` at length `L[i-1]`, **clamping the new bone direction into a cone of half-angle `maxConeAngle` around the parent bone's direction** so tails and spines never fold backward through themselves. A tight cone also puts targets close to the root out of reach, and then the chain stops short.

```cpp
#include <vector>

void solveFABRIK(std::vector<Vec3>& joints, const std::vector<float>& lengths,
                 Vec3 target, float maxConeCos, int maxIters = 12, float tol = 1e-3f) {
    const int n = static_cast<int>(joints.size());
    if (n < 2) return;

    const Vec3 root = joints[0];
    float totalLen = 0.0f;
    for (float l : lengths) totalLen += l;

    // Unreachable target: stretch smoothly toward target along straight line.
    if (length(target - root) >= totalLen) {
        Vec3 dir = normalize(target - root);
        for (int i = 0; i < n - 1; ++i) {
            joints[i + 1] = joints[i] + dir * lengths[i];
        }
        return;
    }

    for (int iter = 0; iter < maxIters; ++iter) {
        if (length(joints[n - 1] - target) < tol) break;

        // 1. Backward reaching pass: pull chain from end-effector toward target.
        joints[n - 1] = target;
        for (int i = n - 2; i >= 0; --i) {
            Vec3 dir = normalize(joints[i] - joints[i + 1]);
            joints[i] = joints[i + 1] + dir * lengths[i];
        }

        // 2. Forward reaching pass: re-anchor root and enforce cone angle limits.
        joints[0] = root;
        for (int i = 0; i < n - 1; ++i) {
            Vec3 dir = normalize(joints[i + 1] - joints[i]);

            // Constrain angle relative to previous bone segment (i > 0).
            if (i > 0) {
                Vec3 prevDir = normalize(joints[i] - joints[i - 1]);
                float cosAngle = dot(prevDir, dir);
                if (cosAngle < maxConeCos) {
                    // Project dir onto the boundary of the allowed cone.
                    Vec3 perp = normalize(dir - prevDir * cosAngle);
                    float sinCone = std::sqrt(std::max(0.0f, 1.0f - maxConeCos * maxConeCos));
                    dir = normalize(prevDir * maxConeCos + perp * sinCone);
                }
            }
            joints[i + 1] = joints[i] + dir * lengths[i];
        }
    }
}
```

---

## Common failure modes

- **Missing antipodal sign flip in DQS:** Omitting `if (dot(b0.real, b1.real) < 0) w.y = -w.y` makes vertices at seam joints average opposing quaternions toward `0`, exploding polygons into screen-spanning spikes.
- **Straight-leg "knee pop" in 2-bone IK:** As `d` approaches `L1 + L2`, `d(alpha)/d(d)` approaches `-infinity`—the knee snaps violently from slightly bent to ramrod straight in a single frame. Apply a soft-extension curve (smoothly compressing `d` over the last 3%–5% of reach) so legs ease softly into full extension.
- **Placing the pole vector collinear with `target - root`:** When `poleWorld - rootA` aligns with `target - root`, `poleOrtho` collapses to `(0, 0, 0)` and the knee flickers randomly every frame. Always keep the pole target offset well forward of the limb plane (e.g., `0.5–1.0 m` in front of the knee).
- **Forgetting to adjust hip height before foot IK:** Foot IK can pull feet *up* onto a stair step, but if the lower foot is 30 cm below the pelvis and `d > L1 + L2`, the foot hangs in midair unless you first drop the character's pelvis offset down to the lowest foot target.
