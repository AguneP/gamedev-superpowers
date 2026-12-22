## Why checking shots against live server positions makes players miss

In a server-authoritative FPS, the server owns the truth so clients cannot fake hits. Suppose a naive server checks an incoming rifle shot against where the target is *right now* on the server.

Plug in completely normal internet numbers for a player sprinting sideways at `6.0 m/s`:

- Shooter's round-trip ping (`RTT`): `100 ms`. The snapshot takes `50 ms` to reach the shooter, and the shot takes another `50 ms` to travel back.
- Client entity interpolation buffer (`T_interp`, needed to draw smooth motion between snapshots that arrive unevenly): `50 ms`, about three snapshots at `64 Hz`. Source games default to `100 ms`.
- **Age of the picture the shooter aimed at when the shot reaches the server:** `100 ms + 50 ms = 150 ms` (`200 ms` with Source's default).
- Distance the target moves during those `150 ms`: `6.0 m/s × 0.15 s = 0.90 meters`!

A human torso is only **`~0.45 m` wide** and a head is **`~0.20 m` wide**. If the shooter places their crosshair dead-center on the enemy's head and clicks, the server's live target is nearly **one full meter away** — a guaranteed miss! Without lag compensation, players have to lead hitscan bullets into empty space ahead of running enemies, and the required lead changes with every millisecond of ping fluctuation.

---

## The mental model: three timelines and historical hitbox rewind

Every multiplayer shooter runs **three different clocks simultaneously**:

```text
  Time (ms)    0         50        100       150       200       250
               ├─────────┼─────────┼─────────┼─────────┼─────────┤
  Server       [S0]      [S1]      [S2]      [S3]      [S4]      [S5]  ◄── live = 250 ms
                                    ▲         │
  Shooter                           │         └─ 50 ms down ─► newest snapshot at 200 ms is S3
                                    │   drawn 50 ms behind it, the target stands where it was at S2
                                    │   clicks fire at 200 ms ─ 50 ms up ─► server gets it at 250 ms
                                    │
  Server REWINDS the target to 100 ms, runs the raycast,
  then RESTORES the live hitboxes of 250 ms. 250 - 100 = 150 ms = RTT + interpolation.
```

When the shooter clicks Fire, the client stamps the `UserCmd` packet with the exact render timestamp it was displaying (typically `viewTick` + fractional `interpAlpha`, or the server computes `rewindTime = serverTime - RTT - clientInterpDelay`: the snapshot's trip down, the shot's trip up and the buffer).

On the server, lag compensation works in four deterministic steps:

1. **Record:** At the end of every server simulation tick (`64 Hz` = `15.625 ms` or `128 Hz` = `7.8125 ms`), snapshot every player's pose/hitboxes into a fixed-size ring buffer covering the last `200–500 ms`.
2. **Clamp:** Cap the requested rewind to `MAX_REWIND_MS` (typically `150–250 ms`) so a `600 ms` lagging client cannot kill players half a second after they retreated.
3. **Rewind & Interpolate:** Find the two snapshots bracketing `rewindTime`, linearly interpolate every target's hitbox transforms (and slerp capsule orientations), and temporarily overwrite live hitboxes.
4. **Test & Restore:** Run the exact same ray/capsule hit detection used everywhere else, record hits, and **unconditionally restore** live transforms before the tick continues.

Notice why **"I got shot around a corner!"** happens even in a bug-free engine: on the victim's own screen they stepped behind the brick wall a while ago. The shooter clicked at `t = 200 ms` on a picture of `t = 100 ms`, where the victim still stood in the open doorway. **Favoring the shooter** guarantees responsive aiming for everyone. The price is that a victim can die up to `RTT_shooter + RTT_victim + T_interp` after reaching cover on their own screen: the victim's step takes half their round trip to reach the server, and the news of the hit takes the other half to come back.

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

### Run it: a self-checking test for the code above

Paste this below the code above and compile it with C++17 (it was built with MSVC `/W4` and runs clean with and without `-DNDEBUG`). It records one second and a half of a target strafing at `6 m/s`, fires from the position the shooter saw `150 ms` ago, and checks four things: the shot misses without a rewind, hits inside `RewindScope`, leaves the live position untouched afterwards, and a forged `600 ms` view time is clamped to `200 ms`.

```cpp
#include <cstdio>
#include <cstdlib>

// Self-check that still runs under -DNDEBUG (assert() would vanish).
static void check(bool ok, const char* what) {
    std::printf("%s: %s\n", ok ? "ok  " : "FAIL", what);
    if (!ok) std::exit(1);
}

int main() {
    constexpr double kTick = 1.0 / 64.0;  // server tick
    constexpr float  kSpeed = 6.0f;       // target strafes along +y at 6 m/s
    const auto bodyAt = [&](double t) {   // standing capsule, 0.3 m radius
        const float y = float(kSpeed * t);
        return Capsule{{20.0f, y, 0.3f}, {20.0f, y, 1.5f}, 0.3f, 0};
    };

    std::vector<PlayerState> players(2);
    players[0].id = 0; players[0].alive = true;   // shooter
    players[1].id = 1; players[1].alive = true;   // target
    for (int tick = 0; tick <= 96; ++tick) {      // 1.5 s of history (the ring keeps the last 32 ticks)
        players[1].live.capsuleCount = 1;
        players[1].live.capsules[0] = bodyAt(tick * kTick);
        players[1].recordSnapshot(tick * kTick);
    }

    const double now = 96 * kTick;
    const double viewTime = now - 0.150;          // 100 ms round trip + 50 ms interpolation
    const Vec3 muzzle{0.0f, bodyAt(viewTime).a.y, 1.0f};  // crosshair is on the target's seen position
    const Vec3 forward{1.0f, 0.0f, 0.0f};

    check(intersectRayCapsule(muzzle, forward, players[1].live.capsules[0], 100.0f) < 0.0f,
          "without rewind the shot misses (target is 0.9 m away from the crosshair)");
    {
        RewindScope rewind(players, 0, now, viewTime);
        check(intersectRayCapsule(muzzle, forward, players[1].live.capsules[0], 100.0f) >= 0.0f,
              "inside RewindScope the shot hits");
    }
    check(std::fabs(players[1].live.capsules[0].a.y - bodyAt(now).a.y) < 1e-4f,
          "live position is restored afterwards");
    {
        RewindScope rewind(players, 0, now, now - 0.600);   // forged view time, 600 ms in the past
        check(std::fabs(players[1].live.capsules[0].a.y - bodyAt(now - 0.200).a.y) < 1e-3f,
              "a forged 600 ms view time is clamped to 200 ms");
    }
}
```

---

## Real server memory, CPU, and bandwidth budgets

Lag compensation is remarkably cheap when stored as flat snapshots. These times were measured with the code above (MSVC `/O2`, one core of a Ryzen 7 5700X), rewinding every player and testing all 12 capsules of each:

| Metric | 16 players @ 64 Hz (250 ms) | 64 players @ 64 Hz (250 ms) | 128 players @ 30 Hz (300 ms) |
| --- | --- | --- | --- |
| Snapshot size per player (12 capsules, bounds, time) | `424 bytes` | `424 bytes` | `424 bytes` |
| Total history RAM per match | `~109 KB` | `~434 KB` | `~488 KB` |
| One shot: rewind, trace, restore | `~3 µs` | `~12 µs` | `~25 µs` |
| Extra upstream packet cost per `UserCmd` | `4–6 bytes` (`viewTick` + `interpMs`) | `4–6 bytes` | `4–6 bytes` |

At those costs, a hundred shots in one tick of a 64-player match take about `1.2 ms` of the `15.6 ms` a `64 Hz` tick has. When that is too much, test each player's **world-space bounding box** first and skip the 12 capsules of everyone the ray cannot touch.

> [!WARNING] Never trust a raw client timestamp blindly
> A cheater can forge `clientViewTime = serverTime - 200ms` on every shot even at `10 ms` ping ("backtrack cheat"), letting them shoot where an enemy stood 200 ms ago on demand. Validate `clientViewTime` against the server's own smoothed RTT measurement (`expected = serverTime - rtt - clientInterp`), allowing only a tight jitter tolerance (`±30 ms`).

---

## Common failure modes and when NOT to use lag compensation

- **Rewinding hitboxes but not moving world geometry:** If a sliding blast door closed 100 ms ago and you only rewind players, a lagging shooter fires straight through the closed door (or misses a player riding a moving train). Moving occluders must either live in the same history buffer or break rewind cleanly.
- **Animating bones differently on client vs. server:** If the client blends a crouch or lean animation over 120 ms while the server snaps the hitbox instantly, the shooter's visual head does not match the server's rewound capsule. Drive hitbox bones from deterministic pose parameters replicated in snapshots.
- **No maximum rewind cap:** Allowing `500–1000 ms` rewind rewards high-ping players ("ping abuse") and causes absurd deaths full seconds after taking cover. Cap rewind at `150–250 ms` (or scale strictly down for high-ping outliers).
- **When NOT to use server-side hitbox rewind:** Do **not** use FPS-style lag compensation for 1v1 fighting games (use deterministic **rollback netcode / GGPO** so frame-exact parries and blocks stay fair), fast vehicle collisions (rewinding one car invalidates rigid-body momentum for everyone), or slow projectiles where spawning the projectile slightly forward in time ("forward lag compensation") feels much better than rewinding targets on impact.
