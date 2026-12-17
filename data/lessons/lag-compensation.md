## Why checking shots against live server positions makes players miss

In a server-authoritative FPS, the server owns the truth so clients cannot fake hits. Suppose a naive server checks an incoming rifle shot against where the target is *right now* on the server.

Plug in completely normal internet numbers for a player sprinting sideways at `6.0 m/s`:

- Shooter's round-trip ping (`RTT`): `100 ms` (`50 ms` one-way client → server).
- Client entity interpolation buffer (`T_interp`, needed to smoothly interpolate between `64 Hz` / `20 Hz` server snapshots without jitter): `100 ms` (typical in Source/Valve games) or `31–50 ms` (in modern `64–128 Hz` shooters).
- **Total visual lag between what the shooter sees and live server state:** `50 ms + 100 ms = 150 ms` (and up to `200 ms` with jitter).
- Distance the target moves during those `150 ms`: `6.0 m/s × 0.15 s = 0.90 meters`!

A human torso is only **`~0.45 m` wide** and a head is **`~0.20 m` wide**. If the shooter places their crosshair dead-center on the enemy's head and clicks, the server's live target is nearly **one full meter away** — a guaranteed miss! Without lag compensation, players have to lead hitscan bullets into empty space ahead of running enemies, and the required lead changes with every millisecond of ping fluctuation.

---

## The mental model: three timelines and historical hitbox rewind

Every multiplayer shooter runs **three different clocks simultaneously**:

```text
  Time (ms)    0        50       100       150       200       250
               ├─────────┼─────────┼─────────┼─────────┼─────────┤
  Server       [S0]      [S1]      [S2]      [S3]      [S4]  ◄── Live server = 250 ms
                                              ▲
  Shooter sees           [S0]      [S1] ◄─────┤ (100ms interp + 50ms transit = 150ms old!)
  & clicks fire ──────────────────────► packet arrives at server @ 250ms
                                              │
  Server REWINDS victim's hitboxes back ──────┘ to t = 100ms, runs raycast,
  then immediately RESTORES live hitboxes back to t = 250ms!
```

When the shooter clicks Fire, the client stamps the `UserCmd` packet with the exact render timestamp it was displaying (typically `viewTick` + fractional `interpAlpha`, or the server computes `rewindTime = serverTime - oneWayLatency - clientInterpDelay`).

On the server, lag compensation works in four deterministic steps:

1. **Record:** At the end of every server simulation tick (`64 Hz` = `15.625 ms` or `128 Hz` = `7.8125 ms`), snapshot every player's pose/hitboxes into a fixed-size ring buffer covering the last `200–500 ms`.
2. **Clamp:** Cap the requested rewind to `MAX_REWIND_MS` (typically `150–250 ms`) so a `600 ms` lagging client cannot kill players half a second after they retreated.
3. **Rewind & Interpolate:** Find the two snapshots bracketing `rewindTime`, linearly interpolate every target's hitbox transforms (and slerp capsule orientations), and temporarily overwrite live hitboxes.
4. **Test & Restore:** Run the exact same ray/capsule hit detection used everywhere else, record hits, and **unconditionally restore** live transforms before the tick continues.

Notice why **"I got shot around a corner!"** happens even in a bug-free engine: on the victim's screen at `t = 250 ms`, they have already stepped behind the brick wall. On the shooter's screen at `t = 100 ms`, the victim was still standing in the open doorway. **Favoring the shooter** guarantees responsive aiming for everyone, at the unavoidable physical cost of up to `RTT_shooter/2 + RTT_victim/2 + T_interp` of corner-peeking overlap.

---

## Complete C++ server-side lag-compensation ring buffer

This implementation records world-space capsule hitboxes into a zero-allocation ring buffer, interpolates accurately between bracketing snapshots, enforces a hard anti-cheat rewind cap, and uses an RAII guard so live hitboxes can never stay stuck in the past.

```cpp
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <vector>

struct Vec3 {
    float x, y, z;
    Vec3 operator+(Vec3 o) const { return {x + o.x, y + o.y, z + o.z}; }
    Vec3 operator-(Vec3 o) const { return {x - o.x, y - o.y, z - o.z}; }
    Vec3 operator*(float s) const { return {x * s, y * s, z * s}; }
};

inline float dot(Vec3 a, Vec3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline Vec3 lerp(Vec3 a, Vec3 b, float t) { return a + (b - a) * t; }

struct Capsule {
    Vec3 a, b;       // World-space segment endpoints
    float radius;
    uint8_t hitGroup; // 0 = torso, 1 = head, 2 = limb
};

static constexpr size_t MAX_HITBOXES = 12;
static constexpr size_t HISTORY_CAPACITY = 32; // 32 ticks @ 64 Hz = 500 ms

struct PlayerSnapshot {
    double serverTime = -1.0;
    Vec3 boundsMin{}, boundsMax{};
    uint8_t capsuleCount = 0;
    std::array<Capsule, MAX_HITBOXES> capsules{};
};

struct PlayerState {
    uint32_t id;
    bool alive;
    PlayerSnapshot live;
    std::array<PlayerSnapshot, HISTORY_CAPACITY> history{};
    size_t writeIndex = 0;
    size_t count = 0;

    void recordSnapshot(double now) {
        live.serverTime = now;
        history[writeIndex] = live;
        writeIndex = (writeIndex + 1) % HISTORY_CAPACITY;
        if (count < HISTORY_CAPACITY) ++count;
    }

    // Reconstructs interpolated hitboxes at targetTime. Returns false if no history.
    bool sampleAt(double targetTime, PlayerSnapshot& out) const {
        if (count == 0) return false;

        // Walk newest -> oldest to locate bracketing snapshots [older, newer].
        size_t newestIdx = (writeIndex + HISTORY_CAPACITY - 1) % HISTORY_CAPACITY;
        const PlayerSnapshot* newer = &history[newestIdx];
        if (targetTime >= newer->serverTime) {
            out = *newer;
            return true;
        }

        for (size_t step = 1; step < count; ++step) {
            size_t idx = (newestIdx + HISTORY_CAPACITY - step) % HISTORY_CAPACITY;
            const PlayerSnapshot* older = &history[idx];
            if (older->serverTime <= targetTime) {
                double span = newer->serverTime - older->serverTime;
                float alpha = (span > 1e-6)
                    ? float(std::clamp((targetTime - older->serverTime) / span, 0.0, 1.0))
                    : 0.0f;

                out.serverTime = targetTime;
                out.boundsMin = lerp(older->boundsMin, newer->boundsMin, alpha);
                out.boundsMax = lerp(older->boundsMax, newer->boundsMax, alpha);
                out.capsuleCount = std::min(older->capsuleCount, newer->capsuleCount);
                for (uint8_t i = 0; i < out.capsuleCount; ++i) {
                    out.capsules[i].a = lerp(older->capsules[i].a, newer->capsules[i].a, alpha);
                    out.capsules[i].b = lerp(older->capsules[i].b, newer->capsules[i].b, alpha);
                    out.capsules[i].radius = older->capsules[i].radius;
                    out.capsules[i].hitGroup = older->capsules[i].hitGroup;
                }
                return true;
            }
            newer = older;
        }

        out = *newer; // Clamped to oldest recorded snapshot
        return true;
    }
};

// Exact ray-vs-capsule distance test (returns hit distance t >= 0, or -1 on miss).
float intersectRayCapsule(Vec3 ro, Vec3 rd, const Capsule& c, float maxDist) {
    Vec3 ba = c.b - c.a;
    Vec3 oa = ro - c.a;
    float baba = dot(ba, ba);
    float bard = dot(ba, rd);
    float baoa = dot(ba, oa);
    float rdoa = dot(rd, oa);
    float oaoa = dot(oa, oa);

    float a = baba - bard * bard;
    float b = baba * rdoa - baoa * bard;
    float k = baba * oaoa - baoa * baoa - c.radius * c.radius * baba;
    float h = b * b - a * k;
    if (h < 0.0f) return -1.0f;

    float t = (-b - std::sqrt(h)) / std::max(a, 1e-8f);
    float y = baoa + t * bard;
    if (y >= 0.0f && y <= baba) {
        return (t >= 0.0f && t <= maxDist) ? t : -1.0f; // Cylinder body hit
    }

    // Check spherical endcap closest to the ray intersection.
    Vec3 oc = (y < 0.0f) ? oa : (ro - c.b);
    float bCap = dot(rd, oc);
    float cCap = dot(oc, oc) - c.radius * c.radius;
    float hCap = bCap * bCap - cCap;
    if (hCap < 0.0f) return -1.0f;
    t = -bCap - std::sqrt(hCap);
    return (t >= 0.0f && t <= maxDist) ? t : -1.0f;
}

// RAII scope guarantees live server positions are always restored after the raycast.
struct RewindScope {
    std::vector<PlayerState>& players;
    std::vector<PlayerSnapshot> backups;
    uint32_t shooterId;

    RewindScope(std::vector<PlayerState>& p, uint32_t shooter, double now, double clientViewTime)
        : players(p), shooterId(shooter) {
        constexpr double MAX_REWIND_SEC = 0.200; // Hard 200 ms anti-exploit ceiling
        double clampedTime = std::clamp(clientViewTime, now - MAX_REWIND_SEC, now);

        backups.resize(players.size());
        for (size_t i = 0; i < players.size(); ++i) {
            backups[i] = players[i].live;
            if (players[i].id == shooterId || !players[i].alive) continue;
            PlayerSnapshot rewound;
            if (players[i].sampleAt(clampedTime, rewound)) {
                players[i].live = rewound;
            }
        }
    }

    ~RewindScope() {
        for (size_t i = 0; i < players.size(); ++i) {
            players[i].live = backups[i];
        }
    }
};
```

---

## Real server memory, CPU, and bandwidth budgets

Lag compensation is remarkably cheap on dedicated server hardware when stored as flat snapshots:

| Metric | 16 players @ 64 Hz (250 ms) | 64 players @ 64 Hz (250 ms) | 128 players @ 30 Hz (300 ms) |
| --- | --- | --- | --- |
| Snapshot size per player (12 capsules) | `384 bytes` | `384 bytes` | `384 bytes` |
| Total history RAM per match | `~98 KB` (fits in L2!) | `~393 KB` | `~442 KB` |
| Per-shot rewind + AABB + capsule trace | `~12–25 µs` | `~35–70 µs` | `~60–110 µs` |
| Extra upstream packet cost per `UserCmd` | `4–6 bytes` (`viewTick` + `interpMs`) | `4–6 bytes` | `4–6 bytes` |

Because `~100–400 KB` fits inside a server core's L2 cache, you can process dozens of simultaneous automatic-weapon shots inside a `15.6 ms` (`64 Hz`) tick without breaking a sweat — provided you do a cheap **world-space AABB broadphase check** before looping over all 12 capsules per player.

> [!WARNING] Never trust a raw client timestamp blindly
> A cheater can forge `clientViewTime = serverTime - 200ms` on every shot even at `10 ms` ping ("backtrack cheat"), letting them shoot where an enemy stood 200 ms ago on demand. Validate `clientViewTime` against the server's own smoothed RTT measurement (`expected = serverTime - rtt*0.5 - clientInterp`), allowing only a tight jitter tolerance (`±30 ms`).

---

## Common failure modes and when NOT to use lag compensation

- **Rewinding hitboxes but not moving world geometry:** If a sliding blast door closed 100 ms ago and you only rewind players, a lagging shooter fires straight through the closed door (or misses a player riding a moving train). Moving occluders must either live in the same history buffer or break rewind cleanly.
- **Animating bones differently on client vs. server:** If the client blends a crouch or lean animation over 120 ms while the server snaps the hitbox instantly, the shooter's visual head does not match the server's rewound capsule. Drive hitbox bones from deterministic pose parameters replicated in snapshots.
- **No maximum rewind cap:** Allowing `500–1000 ms` rewind rewards high-ping players ("ping abuse") and causes absurd deaths full seconds after taking cover. Cap rewind at `150–250 ms` (or scale strictly down for high-ping outliers).
- **When NOT to use server-side hitbox rewind:** Do **not** use FPS-style lag compensation for 1v1 fighting games (use deterministic **rollback netcode / GGPO** so frame-exact parries and blocks stay fair), fast vehicle collisions (rewinding one car invalidates rigid-body momentum for everyone), or slow projectiles where spawning the projectile slightly forward in time ("forward lag compensation") feels much better than rewinding targets on impact.
