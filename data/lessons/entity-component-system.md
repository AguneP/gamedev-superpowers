## The real reason ECS exists: CPU cache lines, not OOP elegance

Most tutorials sell Entity Component Systems (ECS) as a cleaner alternative to inheritance hierarchies. That is the secondary benefit. The primary engineering reason high-entity-count games use data-oriented ECS is **memory latency**.

On a modern desktop CPU:

| Memory tier | Typical size | Approximate latency | Relative cost |
| --- | --- | --- | --- |
| L1 data cache | 32–64 KB / core | ~1 ns (~4 cycles) | 1× |
| L2 cache | 256 KB–2 MB / core | ~4 ns (~14 cycles) | 4× |
| L3 cache | 16–96 MB shared | ~12 ns (~40 cycles) | 12× |
| Main RAM (DRAM) | 16–64 GB | **~80–100 ns (~300 cycles)** | **~80–100×** |

CPUs do not fetch individual `float`s from RAM. They fetch **64-byte cache lines**.

Now look at what happens when your movement system updates 100,000 entities stored as heap-allocated objects (Array of Structures / pointer graph):

```text
AoS / Pointer-chased Entity (~192 bytes per entity, scattered on heap):
Cache line 0 (64 B): [ vptr 8B | id 4B | pos 8B | vel 8B | hp 4B | name[32] 32B ]
Cache line 1 (64 B): [ aiState 16B | meshPtr 8B | animPtr 8B | inventoryPtr 8B | ... ]
Cache line 2 (64 B): [ flags 4B | cooldowns[12] 48B | padding 12B ]
                       ^^^^^^^
   Movement loop only touches pos (8B) + vel (8B) = 16 bytes out of 192 bytes (8.3%!)
   Every pointer hop stalls the core for ~300 cycles waiting on RAM.
```

Now separate the components into contiguous **Structure of Arrays (SoA)** buffers:

```text
SoA / Archetype Chunks (64 bytes = 16 floats packed tightly):
px[]: [ x0 | x1 | x2 | x3 | x4 | x5 | x6 | x7 | x8 | x9 | x10 | x11 | x12 | x13 | x14 | x15 ]
vx[]: [ vx0| vx1| vx2| vx3| vx4| vx5| vx6| vx7| vx8| vx9| vx10| vx11| vx12| vx13| vx14| vx15 ]
                       ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
   100% of every fetched 64-byte cache line is used!
   Sequential access triggers the CPU hardware prefetcher AND auto-vectorizes to AVX2/NEON (8 floats/instruction).
```

---

## Implementing SoA movement in C++ (what the inner loop actually looks like)

An **Entity** is just an integer ID (often packed with a generation counter to catch stale handles). A **Component** is plain-old-data with no virtual methods. A **System** is a tight loop over packed arrays:

```cpp
struct MovementChunk {
    static constexpr size_t CAPACITY = 1024;
    size_t count = 0;

    // 32-byte aligned for AVX2 SIMD (8 floats per register)
    alignas(32) float px[CAPACITY];
    alignas(32) float py[CAPACITY];
    alignas(32) float vx[CAPACITY];
    alignas(32) float vy[CAPACITY];
};

void stepMovement(MovementChunk& c, float dt) {
    // Compiler auto-vectorizes this loop cleanly: no aliasing, no branches,
    // no virtual dispatch, 100% cache-line utilization.
    float* __restrict px = c.px;
    float* __restrict py = c.py;
    const float* __restrict vx = c.vx;
    const float* __restrict vy = c.vy;

    const size_t n = c.count;
    for (size_t i = 0; i < n; ++i) {
        px[i] += vx[i] * dt;
        py[i] += vy[i] * dt;
    }
}
```

### Archetypes vs Sparse Sets (the two real ECS layouts)

| Layout | Used by | Fast at | Costly at |
| --- | --- | --- | --- |
| **Archetype chunks** | Unity DOTS, Flecs, Bevy | Iteration speed (all matching components sit in the same chunk; zero indirection) | Adding/removing components at runtime (copies the entity into a new archetype table) |
| **Sparse sets** | EnTT | Structural changes (`add`/`remove` component is O(1) swap-and-pop) | Multi-component queries need one sparse-index lookup per secondary component |

---

## When NOT to rewrite your game in ECS

ECS is one of the most over-prescribed architectures in game development. Measure first:

- **Skip ECS** if your game has 300 entities and spends 12 ms of its 16.6 ms budget in fragment shaders or physics broadphase. Rewriting gameplay in ECS saves ~0.1 ms while making UI, quests, dialogue, and one-off boss scripts much harder to read and debug.
- **You don't need a full ECS framework to get SoA speed.** Often 95% of your CPU time is in *two* hot loops (bullets, boids, particles, animation transforms). Put those two arrays in plain contiguous `std::vector` / `Float32Array` structs and leave the rest of the game simple!
- **Watch out for hidden pointer-chasing inside ECS:** Storing a `std::string`, `GameObject*`, or managed heap object inside a component immediately re-introduces the exact cache misses you adopted ECS to avoid.

---

## Common failure modes

- **Structural changes inside an active iteration:** Adding or deleting components while looping over an archetype invalidates chunk indices and causes skipped entities or crashes. Queue mutations into a command buffer and flush between systems.
- **Tiny fragmented archetypes:** Adding 20 boolean "tag" components (`IsPoisoned`, `IsStunned`, `IsWet`...) creates $2^{20}$ possible archetypes, shattering chunks down to 1–2 entities each and destroying cache locality. Use bitmask flags for transient states instead of separate archetypes.
- **Benchmarking in Debug builds or with 500 entities:** Everything fits in L1 cache at 500 entities (`500 × 64 B = 32 KB`). Cache-miss speedups only show up once your working set exceeds L2/L3 (tens of thousands of entities) in an optimized release build.
