## Why shipping full world state fails—and why naive lockstep feels terrible

Suppose you are building an RTS with 2,000 units. Sending every unit's position, velocity, health, and facing (48 bytes) at 30 Hz costs `2,000 × 48 B × 30 = 2.88 MB/s` (**23 Mbps**) *per client*. Over residential connections, state replication collapses before the first battle starts.

**Deterministic lockstep** flips the architecture: every peer runs the **exact same simulation**, and over the wire you only send tiny **player inputs** (`~16–32 bytes` per tick = **0.5–1 KB/s** per player).

Now try plain input-delay lockstep in a 60 fps fighting game over a `100 ms` RTT link (`50 ms` one-way = `3 frames` of flight time):

1. Every button press must sit in a local buffer for `3–5 frames` (`50–83 ms`) waiting for the remote player's input for the same tick. The game feels like steering a boat through mud.
2. Any single late packet freezes **every** player's screen simultaneously.
3. Worse: if **one bit** of simulation state diverges between Machine A and Machine B on frame 420 (say a `0.0000001` float rounding difference in a collision test), a projectile misses on A and hits on B. Within 5 seconds, the two players are fighting completely different matches—a **desync**.

Modern deterministic games solve feel with **rollback netcode (GGPO)** and solve desyncs with strict **bit-exact simulation** plus continuous **state-hash verification**.

---

## Input delay vs Rollback netcode (GGPO)

**Rollback** (pioneered by Tony Cannon's GGPO) does not wait for remote inputs until its window is full. It **predicts** the remote player's input (typically by repeating their last confirmed input, which is usually right because players hold a direction or a button for many frames) and simulates immediately so local controls feel **0–2 frames responsive**.

When a delayed remote input packet finally arrives `k` frames late and contradicts the prediction:

```text
Tick:       100      101      102      103      104 (now)
Local:      [A]─────►[A]─────►[B]─────►[B]─────►[B]
Remote:     [R]  (predicted:  [R]      [R]      [R])
                  ▲
                  └── Packet arrives at tick 104: Remote actually pressed [X] on tick 101!

Rollback inside frame 104 (before rendering):
  1. Restore saved snapshot of Tick 101
  2. Re-simulate ticks 101 -> 102 -> 103 -> 104 using true [X] + local [A, B, B, B]
  3. Render corrected Tick 104 seamlessly
```

This creates a hard CPU performance contract:

- At `60 Hz` (`16.67 ms` per frame) with a max rollback window of `k = 7` frames (`~117 ms` one-way / `~230 ms` RTT), one render frame may have to run **1 rollback restore + 8 simulation ticks + rendering**.
- That means a single simulation step **must cost `< 0.5–1.0 ms`** on minimum-spec hardware, and state save/restore must be a flat `memcpy` taking microseconds (e.g., a `64 KB` POD `SimState` copies at 20 GB/s in **3.3 microseconds**).
- Most shipping games use **hybrid delay + rollback**: add `1–3` frames (`17–50 ms`) of fixed input delay to absorb normal jitter, then let rollback handle `5–7` additional frames of latency with minimal visual snapping.

---

## Bit-exact determinism pitfalls (fixed-point vs strict float)

Achieving bit-for-bit identical math across Intel x64, AMD x64, Apple Silicon ARM64, and different compilers (MSVC, Clang, GCC) is notoriously treacherous. Here are the exact traps that cause silent cross-platform desyncs:

| Trap | Why it diverges | Fix |
| --- | --- | --- |
| **FMA contraction** (`a * b + c`) | CPUs with FMA3/NEON round `a * b + c` once; SSE2 rounds twice (`(a * b) + c`), differing by 1 ULP | Compile simulation with `-ffp-contract=off` (Clang/GCC) or `/fp:strict` (MSVC), or use integer fixed-point |
| **`libm` transcendentals** (`sin`, `cos`, `atan2`, `pow`, `exp`) | IEEE-754 mandates exact rounding for `+ - * / sqrt`, **not** transcendentals; glibc, MSVCRT, and libSystem differ by 1–4 ULPs | Ship your own deterministic polynomial/CORDIC/LUT math library inside the sim—never call `<cmath>` trig |
| **x87 80-bit & FTZ/DAZ flags** | Legacy 32-bit x87 keeps intermediates in 80-bit registers; audio/physics middleware sometimes flips SSE `MXCSR` flush-to-zero bits | Enforce SSE2/64-bit IEEE mode, save/restore `MXCSR` (`FE_TONEAREST`, no FTZ) around sim ticks |
| **Container iteration order** | Iterating `std::unordered_map`, `std::set` of raw pointers, or hash maps with randomized seeds applies forces in different orders (`(a+b)+c != a+(b+c)`) | Use flat dense arrays indexed by deterministic `uint32_t EntityId` allocated monotonically |
| **Heap pointers & padding in state** | Raw pointers differ per run; uninitialized struct padding bytes poison state hashes | Store indices/handles only; `memset` state structs or serialize fields explicitly |

When cross-platform determinism (PC vs Console vs Mobile) is mandatory, **integer fixed-point arithmetic (`Q16.16` or `Q32.32`)** eliminates every floating-point rounding mode, FMA, and subnormal quirk in one stroke—integer `int64_t` addition, subtraction, multiplication, and bit-shifts are **100% identical** on every CPU ever built.

---

## Deterministic Q16.16 math + Rollback engine with ring-buffer snapshots

Below is a complete, self-contained C++17 core showing:
1. Bit-exact `Q16.16` fixed-point `mul`, `div`, and integer `sqrt` (range `±32,767.9999`, resolution `1/65,536 ≈ 0.000015`).
2. A fixed ring of the last 32 frames (flat POD `SimState` plus both inputs), with no allocation.
3. Canonical **FNV-1a state hashing** that never touches struct padding, compared only for frames both peers know for certain. A guessed state differs without any desync.
4. A rollback and re-simulation loop that stalls when its window is full, because dropping an input that arrives too late is itself a desync.

```cpp
#include <algorithm>
#include <cstdint>

// ---- 1. Bit-exact Q16.16 fixed-point math ----
struct Fx16 {
    int32_t raw = 0;

    static constexpr int SHIFT = 16;
    static constexpr Fx16 fromInt(int32_t v) { return { v << SHIFT }; }

    Fx16 operator+(Fx16 o) const { return { raw + o.raw }; }
    Fx16 operator-(Fx16 o) const { return { raw - o.raw }; }

    Fx16 operator*(Fx16 o) const {
        int64_t prod = static_cast<int64_t>(raw) * static_cast<int64_t>(o.raw);
        return { static_cast<int32_t>(prod >> SHIFT) };
    }

    Fx16 operator/(Fx16 o) const {
        int64_t num = static_cast<int64_t>(raw) << SHIFT;
        return { static_cast<int32_t>(num / o.raw) };
    }

    // Exact integer binary square root for non-negative Q16.16 values.
    static Fx16 sqrt(Fx16 v) {
        if (v.raw <= 0) return { 0 };
        uint64_t n = static_cast<uint64_t>(v.raw) << SHIFT;
        uint64_t res = 0;
        uint64_t bit = 1ULL << 62;
        while (bit > n) bit >>= 2;
        while (bit != 0) {
            if (n >= res + bit) {
                n -= res + bit;
                res = (res >> 1) + bit;
            } else {
                res >>= 1;
            }
            bit >>= 2;
        }
        return { static_cast<int32_t>(res) };
    }
};

// ---- 2. Flat, pointer-free deterministic simulation state ----
struct PlayerInput {
    int8_t  moveX = 0;   // -1, 0, +1
    uint8_t buttons = 0; // Bitmask (jump, attack, block, etc.)
};
inline bool operator!=(PlayerInput a, PlayerInput b) {
    return a.moveX != b.moveX || a.buttons != b.buttons;
}

struct Fighter {
    Fx16 x, y, vx, vy;
    int32_t hp;
};

struct SimState {
    uint32_t frame = 0;
    uint32_t prngState = 0x9E3779B9u; // Dedicated sim-only xorshift32 PRNG
    Fighter  p[2];
};

// Canonical FNV-1a 64-bit hash: feeds fields explicitly so compiler padding never leaks in.
inline void hashU32(uint64_t& h, uint32_t v) {
    for (int i = 0; i < 4; ++i) {
        h ^= (v >> (i * 8)) & 0xFFu;
        h *= 1099511628211ULL;
    }
}

uint64_t hashSimState(const SimState& s) {
    uint64_t h = 14695981039346656037ULL;
    hashU32(h, s.frame);
    hashU32(h, s.prngState);
    for (int i = 0; i < 2; ++i) {
        hashU32(h, static_cast<uint32_t>(s.p[i].x.raw));
        hashU32(h, static_cast<uint32_t>(s.p[i].y.raw));
        hashU32(h, static_cast<uint32_t>(s.p[i].vx.raw));
        hashU32(h, static_cast<uint32_t>(s.p[i].vy.raw));
        hashU32(h, static_cast<uint32_t>(s.p[i].hp));
    }
    return h;
}

void stepSimulation(SimState& s, const PlayerInput inputs[2]) {
    const Fx16 moveSpeed = Fx16::fromInt(5);
    const Fx16 gravity   = { -32768 }; // -0.5 units/tick^2
    for (int i = 0; i < 2; ++i) {
        s.p[i].vx = Fx16::fromInt(inputs[i].moveX) * moveSpeed;
        s.p[i].vy = s.p[i].vy + gravity;
        s.p[i].x  = s.p[i].x + s.p[i].vx;
        s.p[i].y  = s.p[i].y + s.p[i].vy;
        if (s.p[i].y.raw < 0) {
            s.p[i].y = { 0 };
            s.p[i].vy = { 0 };
        }
    }
    s.frame++;
}

// ---- 3. Snapshot ring buffer + rollback driver ----
class RollbackSession {
public:
    static constexpr uint32_t MAX_ROLLBACK = 8;
    static constexpr uint32_t RING_SIZE    = 32; // Power of 2, room for old and early frames
    static constexpr uint32_t RING_MASK    = RING_SIZE - 1;

    SimState state{};       // State at the START of state.frame
    uint32_t confirmed = 0; // Every remote input for frames < confirmed has arrived

    explicit RollbackSession(uint32_t localPlayer) : local(localPlayer), remote(1 - localPlayer) {}

    // One remote input. Packets repeat old inputs, so duplicates are normal.
    void onRemoteInput(uint32_t frame, PlayerInput in) {
        if (frame < confirmed || known(frame)) return;
        if (frame >= state.frame + RING_SIZE - MAX_ROLLBACK) return; // Absurdly early: the peer resends it
        Slot& s = slots[frame & RING_MASK];
        const bool wrongGuess = frame < state.frame && s.in[remote] != in;
        s.in[remote] = in;
        s.knownTag = frame + 1;
        while (known(confirmed)) lastRemote = slots[confirmed++ & RING_MASK].in[remote];
        if (wrongGuess) resimulateFrom(frame);
    }

    // Advance one tick. Returns false when the rollback window is full: draw the same
    // frame again and wait, because an input older than the window could not be applied.
    bool tickLocal(PlayerInput localIn) {
        if (state.frame >= confirmed + MAX_ROLLBACK) return false;
        slots[state.frame & RING_MASK].in[local] = localIn;
        simulateOne();
        return true;
    }

    // The newest frame whose start state can no longer change. Send its hash to the peer.
    uint32_t finalFrame() const { return std::min(confirmed, state.frame); }
    uint64_t finalHash() const { return hashAt(finalFrame()); }

    // Compare only frames that are final here too: a guessed state differs without any desync.
    enum class Check { Match, Desync, NotFinalYet, TooOld };
    Check compareHash(uint32_t frame, uint64_t remoteHash) const {
        if (frame > finalFrame()) return Check::NotFinalYet; // Keep it and ask again later
        if (frame + RING_SIZE <= state.frame) return Check::TooOld;
        return hashAt(frame) == remoteHash ? Check::Match : Check::Desync;
    }

private:
    struct Slot {
        SimState    before;       // State at the start of this frame
        PlayerInput in[2];        // Inputs used to simulate it
        uint32_t    knownTag = 0; // frame + 1 once the real remote input is in
    };
    Slot        slots[RING_SIZE]{};
    PlayerInput lastRemote{};     // Input of frame confirmed - 1, used as the guess
    uint32_t    local, remote;

    bool known(uint32_t frame) const { return slots[frame & RING_MASK].knownTag == frame + 1; }
    uint64_t hashAt(uint32_t frame) const {
        return hashSimState(frame == state.frame ? state : slots[frame & RING_MASK].before);
    }

    void simulateOne() {
        Slot& s = slots[state.frame & RING_MASK];
        s.before = state;                                       // Save BEFORE stepping
        if (!known(state.frame)) s.in[remote] = lastRemote;     // Guess: they keep holding it
        stepSimulation(state, s.in);
    }

    void resimulateFrom(uint32_t frame) {
        const uint32_t now = state.frame;
        state = slots[frame & RING_MASK].before;                // Flat POD restore
        while (state.frame < now) simulateOne();
    }
};
```

### Run it: two peers, bad network

Paste this below the code above and compile it with C++17. Two sessions play 3,000 steps against each other with 5% packet loss. At 5 frames of latency nothing stalls and every compared hash matches; at 12 frames, more than the window, the game stalls and still never desyncs; and one input that was simulated but never sent is reported as a desync.

```cpp
#include <cstdio>
#include <cstdlib>

// Self-check that still runs under -DNDEBUG (assert() would vanish).
static void check(bool ok, const char* what) {
    std::printf("%s: %s\n", ok ? "ok  " : "FAIL", what);
    if (!ok) std::exit(1);
}

// A player who changes direction every 7 frames, always the same way for the same frame.
static PlayerInput press(uint32_t player, uint32_t frame) {
    uint32_t h = (frame / 7 + 1) * 2654435761u ^ (player * 97u + 13u);
    h ^= h >> 13;
    return { int8_t(int(h % 3) - 1), 0 };
}

// Two peers, `latency` frames apart, 5% packet loss. From `cheatAt` on, one simulates an input it never sent.
static void play(uint32_t latency, uint32_t cheatAt, uint32_t& stalls, uint32_t& matches, uint32_t& desyncs) {
    RollbackSession peer[2] = { RollbackSession(0), RollbackSession(1) };
    static uint32_t sent[2][3000];                       // sent[p][t]: inputs p had made by step t
    uint32_t seed = 1;
    stalls = matches = desyncs = 0;
    for (uint32_t t = 0; t < 3000; ++t) {
        for (uint32_t p = 0; p < 2; ++p) {
            seed = seed * 1664525u + 1013904223u;
            const bool lost = (seed >> 24) < 13;
            if (t >= latency && !lost)                   // A packet repeats every unacknowledged input
                for (uint32_t f = peer[p].confirmed; f < sent[1 - p][t - latency]; ++f)
                    peer[p].onRemoteInput(f, press(1 - p, f));
            PlayerInput in = press(p, peer[p].state.frame);
            if (p == 1 && t == cheatAt) in.moveX = int8_t(in.moveX == 1 ? -1 : 1);
            if (!peer[p].tickLocal(in)) ++stalls;
            sent[p][t] = peer[p].state.frame;
        }
        const auto c = peer[0].compareHash(peer[1].finalFrame(), peer[1].finalHash());
        matches += c == RollbackSession::Check::Match;
        desyncs += c == RollbackSession::Check::Desync;
    }
}

int main() {
    uint32_t stalls, matches, desyncs;
    play(5, ~0u, stalls, matches, desyncs);
    check(stalls == 0 && desyncs == 0 && matches > 2000, "5 frames of latency: no stall, no desync");
    play(12, ~0u, stalls, matches, desyncs);
    check(stalls > 0 && desyncs == 0 && matches > 1000, "12 frames: the window fills, it stalls, still no desync");
    play(5, 1500, stalls, matches, desyncs);
    check(desyncs > 0, "an input that was never sent is reported as a desync");
}
```

---

## Bandwidth budgets and packet redundancy

Never send lockstep inputs over TCP: one dropped packet stalls the entire TCP stream for `1–2 RTT` (`100–200 ms`) via head-of-line blocking, turning a tiny 1% packet-loss blip into a massive freeze.

Instead, send **redundant UDP datagrams** every tick, each carrying all the inputs the peer has not acknowledged yet:

| Payload field | Bytes | Notes |
| --- | --- | --- |
| Header (magic, seq, latest frame, acked frame) | `12 B` | Identifies packet and confirms remote receipt |
| Every local input the peer has not acknowledged, typically up to `8` (`4 B` × 8) | `32 B` | A lost packet costs nothing: the next one carries the same inputs again |
| Periodic state hash (every 4th or 8th frame) | `8 B` | Detects desyncs immediately without bloating packets |
| IPv4 + UDP header overhead | `28 B` | Wire overhead |
| **Total per 60 Hz packet** | **`80 B`** | **`80 B × 60 Hz = 4.8 KB/s` (38.4 kbps)** |

Even with 8× redundancy and full checksums, lockstep rollback uses **less than 5 KB/s**—roughly **600× less bandwidth** than replicating 2,000 RTS units.

> [!TIP] Time-sync drift matters as much as latency
> If Peer A runs at `60.02 Hz` and Peer B runs at `59.98 Hz`, Peer A will slowly pull ahead by 4+ frames. Peer A then has to guess more of Peer B's inputs and rolls back constantly, while Peer B already has Peer A's inputs in time and sees none ("one-sided rollback"). Exchange frame-advantage counters in packet headers and gently stretch the faster peer's frame interval by `0.5–1.0 ms` whenever their advantage exceeds `1–2` frames.

---

## Common failure modes

- **Audio and VFX machine-gunning during rollback:** Re-simulating 5 frames replays the same punch-hit event 5 times. Decouple presentation from simulation: tag audio/particle spawns with `(frame, entityId, eventId)` and only trigger once, or cancel/re-trigger cleanly after the rollback loop finishes.
- **Polluting the simulation PRNG with cosmetic calls:** Calling the same random generator for camera shake or particle sparks as for critical-hit rolls guarantees an instant desync the moment one player looks in a different direction or runs at a lower graphics setting. Keep a dedicated `SimState::prngState` that only deterministic gameplay code can touch.
- **Forgetting snapshot coverage on hidden subsystems:** Rolling back character positions while forgetting cooldown timers, animation state-machine frames, or physics sleep flags causes subtle "phantom desyncs" that only trigger on rollback frames. Store the *entire* authoritative simulation inside a single serializable memory block.
- **Unbounded rollback spiral of death:** If resimulating 8 frames takes `18 ms` (exceeding the `16.67 ms` frame budget), the machine falls further behind every frame, triggering even deeper rollbacks. Cap `MAX_ROLLBACK` (7–8 frames) and stall briefly if the remote peer exceeds it.
