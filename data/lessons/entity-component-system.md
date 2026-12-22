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
   The movement loop loads line 0 of every entity and uses pos (8B) + vel (8B): 16 of its 64 bytes.
   The next entity is somewhere else, so its line has to be fetched on its own.
```

Now separate the components into contiguous **Structure of Arrays (SoA)** buffers:

```text
SoA / Archetype Chunks (64 bytes = 16 floats packed tightly):
px[]: [ x0 | x1 | x2 | x3 | x4 | x5 | x6 | x7 | x8 | x9 | x10 | x11 | x12 | x13 | x14 | x15 ]
vx[]: [ vx0| vx1| vx2| vx3| vx4| vx5| vx6| vx7| vx8| vx9| vx10| vx11| vx12| vx13| vx14| vx15 ]
                       ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
   100% of every fetched 64-byte cache line is used!
   Sequential access lets the CPU load ahead, and the compiler can use AVX2 (8 floats per instruction) or NEON (4).
```

This is what the same movement step cost per entity in a small C++ test (192-byte objects behind shuffled pointers with a virtual `step`, MSVC `/O2`, Ryzen 7 5700X, three runs):

| Entities | Objects | Packed, one at a time | Packed, SIMD | Whole update |
| --- | --- | --- | --- | --- |
| 500 | 1.7 ns | 0.8 ns | 0.2 ns | 0.9 µs → 0.1 µs |
| 100,000 (19 MB) | 3.9 ns | 0.8 ns | 0.2 ns | 0.39 ms → 0.02 ms |
| 400,000 (77 MB, larger than the L3 cache) | 14–16 ns | 0.8 ns | 0.2 ns | 6 ms → 0.08 ms |

The average stays far below the 80–100 ns of a trip to RAM because the CPU starts several loads at once. The packed version costs the same per entity at any count; the object version gets worse as the data outgrows each cache.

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

- **Skip ECS** if your game has 300 entities and spends 12 ms of its 16.6 ms budget in fragment shaders or physics broadphase. In the test above, moving 500 objects took less than a microsecond, so there is nothing to win, and the rewrite makes UI, quests, dialogue, and one-off boss scripts harder to read and debug.
- **You don't need a full ECS framework to get SoA speed.** Often one or two hot loops (bullets, boids, particles, animation transforms) take most of the CPU time. Put those two arrays in plain contiguous `std::vector` / `Float32Array` structs and leave the rest of the game simple!
- **Watch out for hidden pointer-chasing inside ECS:** Storing a `std::string`, `GameObject*`, or managed heap object inside a component immediately re-introduces the exact cache misses you adopted ECS to avoid.

---

## Common failure modes

- **Structural changes inside an active iteration:** Adding or deleting components while looping over an archetype invalidates chunk indices and causes skipped entities or crashes. Queue mutations into a command buffer and flush between systems.
- **Tiny fragmented archetypes:** Adding 20 boolean "tag" components (`IsPoisoned`, `IsStunned`, `IsWet`...) creates $2^{20}$ possible archetypes, shattering chunks down to 1–2 entities each and destroying cache locality. Use bitmask flags for transient states instead of separate archetypes.
- **Benchmarking in Debug builds or with 500 entities:** At 500 entities the packed version was already eight times faster in our test, and it saved 0.8 microseconds. A ratio tells you nothing until you see the milliseconds, at the entity count you will ship, in an optimized build.
