## Why penalty springs fail on a stack of crates

If two rigid bodies overlap by depth `d`, the simplest collision response is a **penalty spring**: push them apart with a force proportional to penetration (`F = k · d - c · v_n`). It takes three lines of code, and it breaks catastrophically on anything stiffer than a bouncy castle.

Plug in real numbers for a stack of ten `100 kg` crates (`1,000 kg` total weight = `9,810 N` resting on the bottom contact). Suppose you allow at most `1 mm` (`0.001 m`) of sagging at the bottom:

- Required stiffness: `k = F / d = 9,810 / 0.001 ≈ 9.81 × 10⁶ N/m`.
- Natural frequency of one `100 kg` crate on that spring: `ω = √(k / m) = √(9.81 × 10⁴) ≈ 313 rad/s`.
- Semi-implicit Euler stability limit (`ω · h < 2`): at 60 Hz (`h = 1/60 s`), `ω · h = 313 / 60 ≈ 5.22` — **more than 2.6× past the explosion threshold**.

To stabilize that single penalty spring explicitly, you would need a timestep of `h < 0.006 s` (at least 3–5× more substeps, and 10× more for a `10:1` mass ratio). Lower `k` so it stays stable at 60 Hz (`k ≈ 3 × 10⁵ N/m`), and the bottom crate sinks `3.3 cm` into the floor like wet foam.

Production rigid-body engines (Box2D, Jolt, PhysX, Bullet) abandon penalty forces for **constraint solvers**: instead of guessing a spring stiffness `k`, you solve directly for the exact impulse `λ` that makes the post-step relative velocity satisfy the contact or joint constraint.

---

## The physical mental model: Sequential Impulse (PGS)

Every contact or joint defines a scalar position constraint `C(x) ≥ 0` (for contacts) or `C(x) = 0` (for joints). Differentiating once gives the velocity constraint `J · v ≥ 0`, where `J` is the constraint Jacobian (contact normal and lever-arm torques `r × n`).

Across `M` simultaneous contacts, solving every constraint at once forms a coupled linear complementarity problem (LCP):

```text
  J · M⁻¹ · Jᵀ · λ  =  -(J · v_free + b)      subject to:  λ_min ≤ λ ≤ λ_max

  Global matrix A = J M⁻¹ Jᵀ is sparse and coupled across touching bodies:

      [ Crate 3 ]
      ─── λ₂ ────   ← impulse λ₂ changes Crate 2's velocity...
      [ Crate 2 ]
      ─── λ₁ ────   ← ...which invalidates Crate 1's velocity at λ₁!
      [ Crate 1 ]
      ─── λ₀ ────
      ═══ Floor ═
```

Inverting `A` directly costs `O(M³)` in the general case. **Sequential Impulse** (mathematically equivalent to **Projected Gauss-Seidel**, or PGS) solves one scalar constraint at a time, immediately applies its impulse to both bodies' velocities, and loops over all constraints `4–10` times per step so impulses propagate up and down the stack.

Three details make Sequential Impulse work in real games:

1. **Clamp the *accumulated* impulse, never the per-iteration delta.** Iteration 1 may push too hard (`λ = +12`) before a neighbor pushes back; iteration 3 must be allowed to *pull back* (`Δλ = -3`, bringing `λ` to `+9`) as long as total `λ ≥ 0`. Clamping `Δλ ≥ 0` permanently locks in overshoot and makes stacks jitter.
2. **Warm starting.** Cache each contact's converged impulse `λ` by feature ID (vertex/edge pair) and re-apply it at the start of the next frame. On a resting stack, the previous frame's `λ` is already 99% right — cutting required iterations from `~40` down to `6–8`.
3. **Position error recovery (Baumgarte vs. split impulse / NGS).** Velocity constraints alone cannot fix existing overlap. Adding a velocity bias `b = -(β / h) · max(d - slop, 0)` pushes bodies apart, but injects phantom rebound energy on fast impacts. Engines either use **split impulses** (a separate pseudo-velocity used only to integrate positions) or **XPBD** (solving directly on positions with compliance `α̃ = α / h²` across substeps).

---

## Complete 3D Sequential Impulse contact & friction solver

Below is a self-contained 3D rigid-body contact solver implementing effective mass with full rotational inertia tensors, warm starting, accumulated-impulse clamping, and Coulomb friction.

```cpp
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <vector>

struct Vec3 {
    float x, y, z;
    Vec3 operator+(Vec3 o) const { return {x + o.x, y + o.y, z + o.z}; }
    Vec3 operator-(Vec3 o) const { return {x - o.x, y - o.y, z - o.z}; }
    Vec3 operator*(float s) const { return {x * s, y * s, z * s}; }
    Vec3& operator+=(Vec3 o) { x += o.x; y += o.y; z += o.z; return *this; }
    Vec3& operator-=(Vec3 o) { x -= o.x; y -= o.y; z -= o.z; return *this; }
};

inline float dot(Vec3 a, Vec3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline Vec3 cross(Vec3 a, Vec3 b) {
    return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x};
}

struct Mat3 {
    float m[3][3]; // Row-major world-space inverse inertia tensor
    Vec3 operator*(Vec3 v) const {
        return {
            m[0][0] * v.x + m[0][1] * v.y + m[0][2] * v.z,
            m[1][0] * v.x + m[1][1] * v.y + m[1][2] * v.z,
            m[2][0] * v.x + m[2][1] * v.y + m[2][2] * v.z
        };
    }
};

struct Body {
    Vec3 pos, vel, omega;
    float invMass;   // 0.0f for static bodies
    Mat3 invInertia; // Zero matrix for static bodies
};

struct ContactConstraint {
    uint32_t bodyA, bodyB;
    Vec3 rA, rB;           // Contact point relative to body centers of mass
    Vec3 normal;           // Unit normal pointing from A to B
    Vec3 tangent1, tangent2;
    float penetration;     // Positive when overlapping
    float friction;        // Combined Coulomb mu (e.g. sqrt(muA * muB))
    float restitution;     // Bounce [0, 1]

    // Precomputed once per step (invariant across solver iterations)
    float normalMass;
    float tangentMass1, tangentMass2;
    float bias;

    // Warm-start cache persisted across frames by contact feature ID
    float normalImpulse = 0.0f;
    float tangentImpulse1 = 0.0f;
    float tangentImpulse2 = 0.0f;
};

static float computeEffectiveMass(const Body& a, const Body& b, Vec3 rA, Vec3 rB, Vec3 axis) {
    Vec3 rnA = cross(rA, axis);
    Vec3 rnB = cross(rB, axis);
    float k = a.invMass + b.invMass
            + dot(rnA, a.invInertia * rnA)
            + dot(rnB, b.invInertia * rnB);
    return (k > 1e-8f) ? (1.0f / k) : 0.0f;
}

static void applyImpulse(Body& a, Body& b, Vec3 rA, Vec3 rB, Vec3 impulse) {
    a.vel   -= impulse * a.invMass;
    a.omega -= a.invInertia * cross(rA, impulse);
    b.vel   += impulse * b.invMass;
    b.omega += b.invInertia * cross(rB, impulse);
}

void prepareAndWarmStart(std::vector<Body>& bodies,
                         std::vector<ContactConstraint>& contacts,
                         float dt) {
    constexpr float kSlop = 0.005f;       // 5 mm allowed overlap prevents micro-jitter
    constexpr float kBaumgarte = 0.2f;    // Recover 20% of penetration per step
    constexpr float kBounceThresh = 1.0f; // m/s below which resting contacts don't bounce

    for (auto& c : contacts) {
        Body& a = bodies[c.bodyA];
        Body& b = bodies[c.bodyB];

        c.normalMass   = computeEffectiveMass(a, b, c.rA, c.rB, c.normal);
        c.tangentMass1 = computeEffectiveMass(a, b, c.rA, c.rB, c.tangent1);
        c.tangentMass2 = computeEffectiveMass(a, b, c.rA, c.rB, c.tangent2);

        Vec3 vRel = (b.vel + cross(b.omega, c.rB)) - (a.vel + cross(a.omega, c.rA));
        float vn = dot(vRel, c.normal);

        float posBias = (kBaumgarte / dt) * std::max(c.penetration - kSlop, 0.0f);
        float bounce  = (vn < -kBounceThresh) ? (-c.restitution * vn) : 0.0f;
        c.bias = posBias + bounce;

        // Apply cached impulse from previous frame to start near the solution.
        Vec3 warm = c.normal * c.normalImpulse
                  + c.tangent1 * c.tangentImpulse1
                  + c.tangent2 * c.tangentImpulse2;
        applyImpulse(a, b, c.rA, c.rB, warm);
    }
}

void solveVelocityConstraints(std::vector<Body>& bodies,
                              std::vector<ContactConstraint>& contacts,
                              int iterations) {
    for (int iter = 0; iter < iterations; ++iter) {
        for (auto& c : contacts) {
            Body& a = bodies[c.bodyA];
            Body& b = bodies[c.bodyB];

            // 1. Solve friction along both tangent axes first (clamped to Coulomb cone).
            float maxFriction = c.friction * c.normalImpulse;
            Vec3 vRel = (b.vel + cross(b.omega, c.rB)) - (a.vel + cross(a.omega, c.rA));

            float dT1 = -dot(vRel, c.tangent1) * c.tangentMass1;
            float oldT1 = c.tangentImpulse1;
            c.tangentImpulse1 = std::clamp(oldT1 + dT1, -maxFriction, maxFriction);
            applyImpulse(a, b, c.rA, c.rB, c.tangent1 * (c.tangentImpulse1 - oldT1));

            vRel = (b.vel + cross(b.omega, c.rB)) - (a.vel + cross(a.omega, c.rA));
            float dT2 = -dot(vRel, c.tangent2) * c.tangentMass2;
            float oldT2 = c.tangentImpulse2;
            c.tangentImpulse2 = std::clamp(oldT2 + dT2, -maxFriction, maxFriction);
            applyImpulse(a, b, c.rA, c.rB, c.tangent2 * (c.tangentImpulse2 - oldT2));

            // 2. Solve non-penetration along contact normal (accumulated impulse >= 0).
            vRel = (b.vel + cross(b.omega, c.rB)) - (a.vel + cross(a.omega, c.rA));
            float vn = dot(vRel, c.normal);
            float dN = (-vn + c.bias) * c.normalMass;

            float oldN = c.normalImpulse;
            c.normalImpulse = std::max(oldN + dN, 0.0f);
            applyImpulse(a, b, c.rA, c.rB, c.normal * (c.normalImpulse - oldN));
        }
    }
}
```

> [!TIP] Substeps vs. iterations (why modern engines like Box2D v3 and XPBD prefer substeps)
> Doubling solver iterations improves linear convergence slightly, because the contact normals and lever arms `rA, rB` stay frozen for the whole step. Cutting `dt` in half (running 4 substeps × 2 iterations instead of 1 step × 8 iterations) costs almost the same CPU time while updating `rA, rB`, improving rotational stiffness by **4×**, and converging **quadratically** faster on high mass ratios and long chains.

---

## Solver comparison and real hardware budgets

A 3D contact constraint packs cleanly into `~160–192 bytes` (3 cache lines). In an active scene with `1,000` contact points (`~192 KB`, fitting completely inside a modern CPU's L2 cache), `8` iterations of Sequential Impulse execute `8,000` constraint evaluations — taking **`0.25–0.70 ms`** on a single desktop core.

| Solver family | Per-step cost | Mass-ratio limit | Typical settings | Used in |
| --- | --- | --- | --- | --- |
| Penalty springs | `O(M)` | `< 2:1` at 60 Hz | Needs 10–30× substeps | Simple soft cushions, wheels |
| Sequential Impulse (PGS) | `O(k · M)` | `~10:1` (20:1 with warm start) | 6–10 vel iters + 2–4 pos iters | Box2D v2, Bullet, Jolt, PhysX |
| Substepped PGS / TGS / XPBD | `O(s · k · M)` | `~50:1`–`100:1` | 4–8 substeps × 1–2 iters | Box2D v3, PhysX TGS, Unreal Chaos |
| Direct / Featherstone (ABA) | `O(N)` tree / `O(M³)` graph | `1,000:1+` (exact) | Single direct pass | Robotics, articulated ragdolls, vehicles |

**Memory layout matters more than FLOPs.** During the inner loop, reading `bodies[c.bodyA]` and `bodies[c.bodyB]` from a huge `Body` struct (transforms, mesh pointers, collision flags = `256+ bytes`) thrashes L1 cache. Copy only `{vel, omega, invMass, invInertia}` into a contiguous `SolverBody` array (`64 bytes` = 1 cache line per body) before iterating, and partition disconnected contact **islands** so each island solves on its own worker thread with zero locks.

---

## Common failure modes and when NOT to use PGS

- **Clamping the delta (`dN = max(dN, 0)`) instead of the accumulated impulse:** Prevents the solver from correcting early-iteration overshoot, causing stacks to vibrate and bounce off the floor.
- **High mass ratios (`1,000 kg` tank resting on a `5 kg` crate):** PGS propagates force inversely proportional to mass ratio; the heavy body crushes straight through the light one before 8 iterations converge. Switch to **substepping**, a **reduced-coordinate solver** (Featherstone/articulations for ragdolls and cranes), or artificially clamp solver mass ratios in gameplay.
- **Forgetting Baumgarte energy injection:** Using a high `kBaumgarte` (`> 0.3`) without split impulses turns deep interpenetrations into explosive launch velocities. Keep `kBaumgarte` around `0.1–0.2` with `2–5 mm` slop, or switch to split impulses / NGS position projection.
- **Skipping warm-start invalidation:** Reusing last frame's `normalImpulse` when two bodies slid apart or swapped contact features injects phantom kicks. Always match cached impulses by persistent geometric feature IDs (vertex/edge index) and decay or drop stale points.
- **When NOT to use a general constraint solver:** Do not run an iterative rigid-body solver for player character controllers (use kinematic sweep-and-slide for crisp, predictable game feel), deterministic projectile arcs, or simple 1-DOF doors/elevators where analytical math is exact and `100×` cheaper.
