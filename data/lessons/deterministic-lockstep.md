## Why shipping full world state fails—and why naive lockstep feels terrible

Suppose you are building an RTS with 2,000 units. Sending every unit's position, velocity, health, and facing (48 bytes) at 30 Hz costs `2,000 × 48 B × 30 = 2.88 MB/s` (**23 Mbps**) *per client*. Over residential connections, state replication collapses before the first battle starts.

**Deterministic lockstep** flips the architecture: every peer runs the **exact same simulation**, and over the wire you only send tiny **player inputs** (`~16–32 bytes` per tick = **1–2 KB/s**).

Now try plain input-delay lockstep in a 60 fps fighting game over a `100 ms` RTT link (`50 ms` one-way = `3 frames` of flight time):

1. Every button press must sit in a local buffer for `3–5 frames` (`50–83 ms`) waiting for the remote player's input for the same tick. The game feels like steering a boat through mud.
2. Any single late packet freezes **every** player's screen simultaneously.
3. Worse: if **one bit** of simulation state diverges between Machine A and Machine B on frame 420 (say a `0.0000001` float rounding difference in a collision test), a projectile misses on A and hits on B. Within 5 seconds, the two players are fighting completely different matches—a **desync**.

Modern deterministic games solve feel with **rollback netcode (GGPO)** and solve desyncs with strict **bit-exact simulation** plus continuous **state-hash verification**.

---

## Input delay vs Rollback netcode (GGPO)

**Rollback** (pioneered by Tony Cannon's GGPO) never pauses for remote inputs. Instead, it **predicts** the remote player's input (typically repeating their last confirmed input, which is right ~90%–95% of frames in a 60 Hz action game) and simulates immediately so local controls feel **0–2 frames responsive**.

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
- That means a single simulation step **must cost `< 0.5–1.0 ms`** on minimum-spec hardware, and state save/restore must be a flat `memcpy` taking microseconds (e.g., a `64 KB` POD `SimState` copies at 20 GB/s in **3.2 microseconds**).
- Most shipping games use **hybrid delay + rollback**: add `1–2` frames (`16–33 ms`) of fixed input delay to absorb normal jitter, then let rollback handle `5–7` additional frames of latency with minimal visual snapping.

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

Below is a complete, self-contained C++ core showing:
1. Bit-exact `Q16.16` fixed-point `mul`, `div`, and integer `sqrt` (range `±32,767.9999`, resolution `1/65,536 ≈ 0.000015`).
2. Zero-allocation `SnapshotRing` storing flat POD `SimState` frames.
3. Canonical **FNV-1a state hashing** for instant desync detection (never hashing raw struct padding).
4. A full GGPO-style rollback and re-simulation loop.

```cpp
#include <array>
#include <cstdint>
#include <cstring>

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

// ---- 3. Snapshot ring buffer + GGPO rollback driver ----
class RollbackSession {
public:
    static constexpr uint32_t MAX_ROLLBACK = 8;
    static constexpr uint32_t RING_SIZE    = 16; // Power of 2 > MAX_ROLLBACK
    static constexpr uint32_t RING_MASK    = RING_SIZE - 1;

    SimState state{};
    uint32_t confirmedFrame = 0;
    uint32_t localPlayer    = 0;

    // Called when a remote UDP packet arrives carrying confirmed inputs for [frame].
    bool onRemoteInput(uint32_t frame, PlayerInput remoteIn, uint64_t remoteHash, bool hasHash) {
        if (frame + MAX_ROLLBACK < state.frame) return true; // Too old, already confirmed

        uint32_t slot = frame & RING_MASK;
        uint32_t remotePlayer = 1 - localPlayer;

        // Checksum verification on confirmed frames catches desyncs on the exact frame.
        if (hasHash && frame <= state.frame && savedHashes[slot] != remoteHash) {
            return false; // DESYNC DETECTED at `frame`!
        }

        bool mispredicted =
            inputConfirmed[slot] == false &&
            (inputs[slot][remotePlayer].moveX   != remoteIn.moveX ||
             inputs[slot][remotePlayer].buttons != remoteIn.buttons);

        inputs[slot][remotePlayer] = remoteIn;
        inputConfirmed[slot] = true;

        if (mispredicted && frame < state.frame) {
            rollbackAndResimulate(frame);
        }
        while (confirmedFrame < state.frame && inputConfirmed[(confirmedFrame + 1) & RING_MASK]) {
            confirmedFrame++;
        }
        return true;
    }

    // Advance local simulation by 1 tick (never stalls waiting on the network).
    void tickLocal(PlayerInput localIn) {
        uint32_t f = state.frame;
        uint32_t slot = f & RING_MASK;
        uint32_t remotePlayer = 1 - localPlayer;

        // Save snapshot BEFORE advancing frame f.
        snapshots[slot] = state;
        savedHashes[slot] = hashSimState(state);

        inputs[slot][localPlayer] = localIn;
        if (!inputConfirmed[slot]) {
            // Predict remote input by repeating their last known input.
            inputs[slot][remotePlayer] = lastRemoteInput;
        } else {
            lastRemoteInput = inputs[slot][remotePlayer];
        }

        stepSimulation(state, inputs[slot]);
        inputConfirmed[(f + 1) & RING_MASK] = false;
    }

private:
    SimState    snapshots[RING_SIZE]{};
    uint64_t    savedHashes[RING_SIZE]{};
    PlayerInput inputs[RING_SIZE][2]{};
    bool        inputConfirmed[RING_SIZE]{};
    PlayerInput lastRemoteInput{};

    void rollbackAndResimulate(uint32_t targetFrame) {
        uint32_t currentFrame = state.frame;
        state = snapshots[targetFrame & RING_MASK]; // O(1) flat POD restore

        uint32_t remotePlayer = 1 - localPlayer;
        PlayerInput latestRemote = inputs[targetFrame & RING_MASK][remotePlayer];

        for (uint32_t f = targetFrame; f < currentFrame; ++f) {
            uint32_t slot = f & RING_MASK;
            snapshots[slot] = state;
            savedHashes[slot] = hashSimState(state);

            if (inputConfirmed[slot]) {
                latestRemote = inputs[slot][remotePlayer];
            } else {
                // Propagate the corrected remote input forward into unconfirmed ticks.
                inputs[slot][remotePlayer] = latestRemote;
            }
            stepSimulation(state, inputs[slot]);
        }
        lastRemoteInput = latestRemote;
    }
};
```

---

## Bandwidth budgets and packet redundancy

Never send lockstep inputs over TCP: one dropped packet stalls the entire TCP stream for `1–2 RTT` (`100–200 ms`) via head-of-line blocking, turning a tiny 1% packet-loss blip into a massive freeze.

Instead, send **redundant UDP datagrams** every tick, bundling the last `N = 8` frames of inputs in every packet:

| Payload field | Bytes | Notes |
| --- | --- | --- |
| Header (magic, seq, latest frame, acked frame) | `12 B` | Identifies packet and confirms remote receipt |
| Last `8` frames of local inputs (`4 B` × 8) | `32 B` | Tolerates up to 7 consecutive lost UDP packets with zero retransmit stall |
| Periodic state hash (every 4th or 8th frame) | `8 B` | Detects desyncs immediately without bloating packets |
| IPv4 + UDP header overhead | `28 B` | Wire overhead |
| **Total per 60 Hz packet** | **`80 B`** | **`80 B × 60 Hz = 4.8 KB/s` (38.4 kbps)** |

Even with 8× redundancy and full checksums, lockstep rollback uses **less than 5 KB/s**—roughly **500× less bandwidth** than replicating 2,000 RTS units.

> [!TIP] Time-sync drift matters as much as latency
> If Peer A runs at `60.02 Hz` and Peer B runs at `59.98 Hz`, Peer A will slowly pull ahead by 4+ frames, forcing Peer B to eat constant rollbacks while Peer A sees zero rollbacks ("one-sided rollback"). Exchange frame-advantage counters in packet headers and gently stretch the faster peer's frame interval by `0.5–1.0 ms` whenever their advantage exceeds `1–2` frames.

---

## Common failure modes

- **Audio and VFX machine-gunning during rollback:** Re-simulating 5 frames replays the same punch-hit event 5 times. Decouple presentation from simulation: tag audio/particle spawns with `(frame, entityId, eventId)` and only trigger once, or cancel/re-trigger cleanly after the rollback loop finishes.
- **Polluting the simulation PRNG with cosmetic calls:** Calling the same random generator for camera shake or particle sparks as for critical-hit rolls guarantees an instant desync the moment one player looks in a different direction or runs at a lower graphics setting. Keep a dedicated `SimState::prngState` that only deterministic gameplay code can touch.
- **Forgetting snapshot coverage on hidden subsystems:** Rolling back character positions while forgetting cooldown timers, animation state-machine frames, or physics sleep flags causes subtle "phantom desyncs" that only trigger on rollback frames. Store the *entire* authoritative simulation inside a single serializable memory block.
- **Unbounded rollback spiral of death:** If resimulating 8 frames takes `18 ms` (exceeding the `16.67 ms` frame budget), the machine falls further behind every frame, triggering even deeper rollbacks. Cap `MAX_ROLLBACK` (7–8 frames) and stall briefly if the remote peer exceeds it.
