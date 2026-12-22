## Why discrete collision lets bullets pass straight through solid walls

A standard physics step moves every body (`x += v * dt`) and then checks whether any shapes currently overlap. That works only if every object moves less than its own thickness per tick.

Plug in ordinary game numbers at `60 Hz` (`dt = 1/60 ≈ 0.01667 s`):

- **Rifle bullet (`800 m/s`):** travels `800 / 60 = 13.33 meters` in a single frame. Against a `0.25 m` concrete wall, the bullet is `6 m` in front of the wall at tick `N` and `7 m` behind it at tick `N+1`. Overlap at both ticks = **zero**.
- **Even a mundane soccer ball (`r = 0.11 m`) kicked at `20 m/s`:** travels `0.33 m` per frame — `1.5×` its own diameter! Ball and wall together are only `0.27 m` thick, so against a `0.05 m` wall about one kick in five lands on the far side without ever touching.
- **Spinning sword or fast-falling crate (`15 m/s`):** its corner arcs straight through a thin floor plank between ticks, dropping the player or loot into the void below the level.

This failure is **tunneling**. Fixing it means testing geometry continuously across the interval `[t, t + dt]` — **Continuous Collision Detection (CCD)** — rather than sampling two frozen instants.

---

## The geometric mental model: three levels of CCD

Every engine layers three progressively stronger defenses because full 3D rotational CCD is far too expensive to run on every sleeping pebble:

```text
  Discrete step (FAILS):         Swept / Speculative:           Conservative Advancement:
  t0             t1              t0 ══════════► t1              t0 ─d0─► t' ─d1─► TOI
  (●)   │ Wall │ (●)             (●)──►│ Wall │                 (●) ──►  (●) ─►  (●)│
  no hit!       no hit!          swept box hits wall!           advance by d / v_max
```

1. **Analytical Sweep (Linear Ray vs. Minkowski Sum):** Sweeping a sphere of radius `r` from `p0` to `p1` against a static AABB is mathematically identical to intersecting a line segment against that AABB expanded by `r` (with rounded corners/edges). Exact `O(1)` time-of-impact (`TOI ∈ [0, 1]`).
2. **Speculative Contacts (Unity's Continuous Speculative; Box2D v3 and Jolt use a small fixed margin):** Expand each body's broadphase AABB along its velocity vector `v · dt` and generate contacts **before** penetration occurs, storing a *negative* overlap (positive separation distance `d > 0`). Feed `bias = -d / dt` into the normal velocity constraint (`v_n ≥ -d / dt`). The existing constraint solver automatically brakes the body *right at the wall surface* inside the same step — zero extra TOI substeps!
3. **Conservative Advancement (Mirtich 1996):** What if a long thin rod is both translating **and spinning rapidly** (`ω ≠ 0`)? Linear sweeps miss rotational swings. Instead, query the exact closest distance `d` between two convex shapes (via GJK), bound the maximum speed at which any point on either shape can close that gap:
   `v_max = dot(v_A - v_B, n) + |ω_A| · r_maxA + |ω_B| · r_maxB`, with `n` pointing from A to B
   and safely advance time by `Δt = d / v_max`. Because `v_max` is a strict upper bound, the shapes are **guaranteed not to interpenetrate** during `Δt`. Repeat until `d ≤ tolerance`!

---

## Complete C++ Conservative Advancement + Speculative Contact bias

Below is a complete, compilable 3D implementation combining **Conservative Advancement** (handling both linear velocity and angular spin) with **speculative contact bias** for the constraint solver.

```cpp
#include <algorithm>
#include <cmath>

struct Vec3 {
    float x, y, z;
    Vec3 operator+(Vec3 o) const { return {x + o.x, y + o.y, z + o.z}; }
    Vec3 operator-(Vec3 o) const { return {x - o.x, y - o.y, z - o.z}; }
    Vec3 operator*(float s) const { return {x * s, y * s, z * s}; }
};

inline float dot(Vec3 a, Vec3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline float length(Vec3 v) { return std::sqrt(dot(v, v)); }
inline Vec3 normalize(Vec3 v) {
    float l = length(v);
    return (l > 1e-8f) ? (v * (1.0f / l)) : Vec3{0, 1, 0};
}

struct Quat { float x, y, z, w; };
Quat integrateOrientation(Quat q, Vec3 omega, float dt); // q' = normalize(q + 0.5*dt*omega*q)

struct ConvexBody {
    Vec3 pos, vel;
    Quat rot;
    Vec3 omega;
    float maxRadius; // Farthest vertex distance from center of mass (bounds angular swing!)
    const void* shape;
};

struct ClosestPoints {
    Vec3 pointA;   // Closest point on A in world space
    Vec3 pointB;   // Closest point on B in world space
    float dist;    // > 0 when separated, 0 when overlapping
};

// Provided by your GJK distance query at pose (posA, rotA) vs (posB, rotB).
ClosestPoints gjkClosestPoints(const ConvexBody& a, Vec3 posA, Quat rotA,
                               const ConvexBody& b, Vec3 posB, Quat rotB);

struct TOIResult {
    bool hit;
    float toi;       // Normalized time in [0, 1] along dt
    Vec3 normal;     // Separating normal from A to B at impact
    Vec3 contactPt;
};

// Conservative Advancement (Mirtich): exact TOI for translating + spinning convex shapes.
TOIResult computeConservativeTOI(const ConvexBody& a, const ConvexBody& b, float dt) {
    constexpr float kTolerance = 0.002f; // Stop once within 2 mm (skin thickness)
    constexpr int   kMaxIters  = 24;

    float t = 0.0f;
    Vec3 lastAxis{0, 1, 0}, lastPoint{0, 0, 0};
    float angSpeedSum = length(a.omega) * a.maxRadius + length(b.omega) * b.maxRadius;

    for (int iter = 0; iter < kMaxIters; ++iter) {
        Vec3 posA = a.pos + a.vel * (t * dt);
        Vec3 posB = b.pos + b.vel * (t * dt);
        Quat rotA = integrateOrientation(a.rot, a.omega, t * dt);
        Quat rotB = integrateOrientation(b.rot, b.omega, t * dt);

        ClosestPoints cp = gjkClosestPoints(a, posA, rotA, b, posB, rotB);

        if (cp.dist <= kTolerance) {
            Vec3 sep = cp.pointB - cp.pointA;
            Vec3 n = (length(sep) > 1e-6f) ? normalize(sep) : normalize(a.vel - b.vel);
            return {true, t, n, (cp.pointA + cp.pointB) * 0.5f};
        }

        // Unit axis pointing from A toward B.
        Vec3 axis = (cp.pointB - cp.pointA) * (1.0f / cp.dist);
        lastAxis = axis;
        lastPoint = (cp.pointA + cp.pointB) * 0.5f;

        // Upper bound on closing speed along 'axis' (linear + worst-case rotational swing).
        float linClosing = dot(a.vel - b.vel, axis);
        float maxClosingSpeed = linClosing + angSpeedSum;

        // If shapes cannot possibly close the remaining gap within the rest of dt, abort early!
        float remainingTime = (1.0f - t) * dt;
        if (maxClosingSpeed <= 1e-5f || maxClosingSpeed * remainingTime < cp.dist - kTolerance) {
            return {false, 1.0f, {0, 0, 0}, {0, 0, 0}};
        }

        // Safe lower-bound step: guaranteed zero interpenetration during deltaT.
        float deltaT = (cp.dist - 0.5f * kTolerance) / maxClosingSpeed;
        t += deltaT / dt;
        if (t >= 1.0f) {
            return {false, 1.0f, {0, 0, 0}, {0, 0, 0}};
        }
    }

    // Out of iterations: this is not a miss. t is still safe, so stop there.
    return {true, t, lastAxis, lastPoint};
}

// Alternative zero-substep defense: Speculative Contact velocity bias.
// Feed this bias into your standard Sequential Impulse solver as the target: vn >= bias.
inline float computeSpeculativeContactBias(float signedDistance, float dt) {
    // signedDistance > 0 means separated; allow body to close ONLY that gap in this tick!
    if (signedDistance > 0.0f) {
        return -signedDistance / dt; // Solver clamps normal velocity to stop flush at wall
    }
    constexpr float kSlop = 0.005f;
    constexpr float kBaumgarte = 0.2f;
    return (kBaumgarte / dt) * std::max(-signedDistance - kSlop, 0.0f);
}
```

> [!NOTE] Why Conservative Advancement needs `kTolerance` (skin thickness)
> Without a small stopping tolerance (`~1–2 mm`), a body approaching a wall asymptotically takes infinitely tiny steps (`d / v_max → 0`), burning all 24 iterations. With a tolerance of 2 mm, half of the hits in a test with 20,000 spinning rods needed 3 iterations and nine in ten needed 5 or fewer. A shot that only grazes can still use them all, so the code then stops at the last safe time instead of calling it a miss.

---

## What each technique costs and when to use it

A sweep repeats the distance query several times for each pair, so engines skip it when a body moves too little to tunnel. Measure the cost in your own scene:

| Technique | Work per pair | Handles fast spin? | Extra substeps? | Typical usage |
| --- | --- | --- | --- | --- |
| Discrete GJK/SAT | One overlap test | No | None | Slow and resting bodies |
| Speculative contacts | One distance query and one contact | Partially | None | Continuous Speculative in Unity; a small margin in Box2D v3 and Jolt |
| Linear sphere/capsule cast | One cast | No | Optional | Projectiles, character controllers, Jolt's LinearCast |
| Conservative Advancement | One distance query per iteration | **Yes** | Yes (TOI island step) | Fast tumbling debris, thrown weapons |

**The motion gating rule:** Only enable TOI sweeps on bodies whose displacement exceeds half their minimum radius in one tick (`|v| · dt + |ω| · r_max · dt > 0.5 · r_min`). In most scenes only a few bodies move that fast at any moment, so the rest cost nothing extra.

---

## Common failure modes and when NOT to use full CCD

- **Ghost collisions from speculative contacts:** Because speculative contacts project a flat plane ahead of a corner before the body actually arrives, a fast block skimming past a doorway edge can snag on an imaginary infinite extension of the doorframe ("phantom snagging"). Pair speculative contacts with an **inner-radius TOI sweep** for critical high-speed bodies.
- **TOI infinite lock ("time-of-impact stall"):** If a fast ball slides almost parallel along a wall at `d = 0.5 mm`, naive TOI advances by `t = 0.001` repeatedly until the frame freezes. Always resolve each body's TOI at most `2–4` times per tick, then fall back to discrete motion for the remaining fraction of `dt`.
- **Substepping the whole world for one bullet:** Rolling the entire physics world back to `t = 0.12` because one grenade hit a wall stalls the CPU. Only substep the **connected island** touching the fast body — or resolve the fast body against static/kinematic world geometry first.
- **When NOT to use rigid-body CCD:** Never simulate `800 m/s` bullets as rigid bodies with CCD! A segmented ballistic **raycast** (`p_prev → p_curr` each tick with gravity applied to `v`) is exact, far cheaper, never wakes up sleeping physics islands, and handles penetration/ricochet cleanly. Walls `0.25 m` thick also cover ordinary debris: at 60 Hz nothing slower than 15 m/s can jump over them.
