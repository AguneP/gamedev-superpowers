## Why "one thread per subsystem" stalls cores and hurts latency

When a single-threaded game outgrows its `16.67 ms` frame budget, the intuitive fix is to assign one OS thread to each subsystem: `Thread 1 = Gameplay`, `Thread 2 = Physics`, `Thread 3 = AI`, `Thread 4 = Render`.

Run that architecture on a modern 8-core / 16-thread CPU and watch a profiler trace — it fails on three fronts:

1. **Massive core starvation:** If `Render` takes `11 ms`, `Physics` takes `3 ms`, and `AI` takes `1.5 ms`, your frame time is still **`11 ms`** while 6 cores sit completely idle. Adding an 8-core or 16-core CPU gives **zero speedup**.
2. **Pipelining adds +16.67 ms of input lag:** To keep `Update` and `Render` busy simultaneously, engines double-buffer state so `Render` draws frame `N-1` while `Update` simulates frame `N`. That hides CPU time at the cost of a full extra frame of input-to-photon latency.
3. **False sharing turns 8 threads slower than 1:** Suppose you try to parallelize a loop by having each worker increment `uint64_t hitCounts[workerId]`. Because eight `uint64_t` values (`64 bytes`) sit inside **one single CPU cache line**, every write triggers a MESI cache-coherency invalidation across cores (`~40–80 ns` per bounce). An 8-thread loop hitting shared cache lines runs **`4×–10×` SLOWER than single-threaded code**!

Modern engines (Naughty Dog, Frostbite, Unreal TaskGraph, Jolt, Bevy) abandon coarse subsystem threads for a **work-stealing Job System** that slices *every* heavy system across all `N - 1` cores inside the **same** frame.

---

## The hardware mental model: fork-join task DAGs and 64-byte cache lines

Instead of pinning subsystems to threads, spin up `N` persistent worker threads once at startup (never spawn `std::thread` per frame — OS thread creation costs `~30–100 µs`). Express each frame as a **Directed Acyclic Graph (DAG)** of small `50–250 µs` jobs:

```text
  Naive Subsystem Threads (50% idle!)          Fork-Join Job System (90%+ utilized!)
  Core 0 [Gameplay 4ms][   idle 7ms   ]        Core 0 [Anim][Phys ][Cull][Cmd ][Sync]
  Core 1 [Physics 3ms ][   idle 8ms   ]        Core 1 [Anim][Phys ][Cull][Cmd ]
  Core 2 [AI 1.5ms    ][  idle 9.5ms  ]        Core 2 [Anim][AI   ][Cull][Cmd ]
  Core 3 [Render 11ms                 ]        Core 3 [Anim][Part ][Cull][Cmd ]
  Total: 11.0 ms (bottlenecked by 1 core)      Total:  4.2 ms (zero extra latency!)

  False Sharing on a 64-Byte Cache Line (BAD):
  ┌──────────┬──────────┬──────────┬──────────┬──────────────────────────────┐
  │ count[0] │ count[1] │ count[2] │ count[3] │ ... all in ONE 64B line!     │
  └────▲─────┴────▲─────┴──────────┴──────────┴──────────────────────────────┘
       │          │
     Core 0     Core 1  ◄── MESI invalidation ping-pong on EVERY increment!
```

Each worker owns a **lock-free Chase-Lev work-stealing deque**:
- The owner pushes and pops child jobs from the **bottom** (LIFO — keeps freshly produced data hot in that core's L1 cache!).
- Any idle worker steals old, coarse jobs from another worker's **top** (FIFO — grabs the largest chunks of work with minimal contention).
- Every per-worker deque and counter is padded with **`alignas(64)`** (`alignas(128)` on Apple Silicon M-series, which uses 128-byte cache lines / prefetch pairs!) so two cores never touch the same cache line.

---

## Complete C++ Lock-Free Chase-Lev Work-Stealing Deque + Parallel-For

This is a real, compilable C++17 implementation of the classic **Chase-Lev lock-free work-stealing deque** with exact C++11 memory ordering (`acquire`, `release`, `seq_cst`) — the hard concurrency core behind real game job systems.

```cpp
#include <atomic>
#include <cstddef>
#include <cstdint>
#include <functional>
#include <new>

// Use 128 bytes to eliminate false sharing on both x86-64 (64B + adjacent-line prefetcher)
// and Apple Silicon ARM64 (128B cache lines).
static constexpr size_t kCacheLine = 128;

struct Job {
    void (*fn)(void*, uint32_t begin, uint32_t end) = nullptr;
    void* userData = nullptr;
    uint32_t begin = 0;
    uint32_t end = 0;
    std::atomic<int32_t>* counter = nullptr; // Decremented on completion
};

// Bounded power-of-two Chase-Lev work-stealing deque.
// Single-producer/consumer (owner) at bottom; multi-consumer (thieves) at top.
template <size_t CapacityPow2 = 4096>
class alignas(kCacheLine) WorkStealingDeque {
    static_assert((CapacityPow2 & (CapacityPow2 - 1)) == 0, "Capacity must be power of two");
    static constexpr size_t kMask = CapacityPow2 - 1;

public:
    // Called ONLY by the owning worker thread. Returns false if full.
    bool pushBottom(const Job& job) {
        int64_t b = bottom_.load(std::memory_order_relaxed);
        int64_t t = top_.load(std::memory_order_acquire);
        if (b - t >= static_cast<int64_t>(CapacityPow2)) {
            return false; // Queue full: caller should execute inline!
        }

        buffer_[b & kMask] = job;
        // Release ensures job payload writes are visible before bottom_ increments.
        bottom_.store(b + 1, std::memory_order_release);
        return true;
    }

    // Called ONLY by the owning worker thread (LIFO for L1 cache locality).
    bool popBottom(Job& outJob) {
        int64_t b = bottom_.load(std::memory_order_relaxed) - 1;
        bottom_.store(b, std::memory_order_relaxed);

        // Full fence prevents reordering the store to bottom_ after the load of top_
        // (essential Dekker-style synchronization against concurrent stealTop!).
        std::atomic_thread_fence(std::memory_order_seq_cst);

        int64_t t = top_.load(std::memory_order_relaxed);
        if (t <= b) {
            outJob = buffer_[b & kMask];
            if (t == b) {
                // Last single element: race with thieves via CAS on top_.
                bool won = top_.compare_exchange_strong(
                    t, t + 1,
                    std::memory_order_seq_cst,
                    std::memory_order_relaxed
                );
                bottom_.store(b + 1, std::memory_order_relaxed);
                return won;
            }
            return true;
        } else {
            // Queue was empty; restore bottom_.
            bottom_.store(b + 1, std::memory_order_relaxed);
            return false;
        }
    }

    // Called by ANY other worker thread trying to steal work (FIFO).
    bool stealTop(Job& outJob) {
        int64_t t = top_.load(std::memory_order_acquire);
        // Ensure top_ is read before bottom_.
        std::atomic_thread_fence(std::memory_order_seq_cst);
        int64_t b = bottom_.load(std::memory_order_acquire);

        if (t < b) {
            // Read slot BEFORE CAS so another pushBottom cannot overwrite it later
            // (for bounded rings, ensure capacity >> live jobs or guard wrap-around).
            Job candidate = buffer_[t & kMask];
            if (top_.compare_exchange_strong(
                    t, t + 1,
                    std::memory_order_seq_cst,
                    std::memory_order_relaxed)) {
                outJob = candidate;
                return true;
            }
        }
        return false; // Empty or lost CAS race to another thief/owner
    }

private:
    alignas(kCacheLine) std::atomic<int64_t> top_{0};
    alignas(kCacheLine) std::atomic<int64_t> bottom_{0};
    alignas(kCacheLine) Job buffer_[CapacityPow2]{};
};

// Helper: execute one job and signal its atomic counter.
inline void executeJob(const Job& j) {
    j.fn(j.userData, j.begin, j.end);
    if (j.counter) {
        j.counter->fetch_sub(1, std::memory_order_release);
    }
}

// Never block a worker thread passively! While waiting on a JobCounter, the waiting
// worker actively pops/steals and runs other jobs -> prevents thread-pool deadlock!
template <typename TryRunOneJobFn>
inline void waitHelping(std::atomic<int32_t>& counter, TryRunOneJobFn&& runOneJob) {
    while (counter.load(std::memory_order_acquire) > 0) {
        if (!runOneJob()) {
            // Yield CPU pipeline briefly without hammering memory bus
            #if defined(__x86_64__) || defined(_M_X64)
            __builtin_ia32_pause();
            #endif
        }
    }
}
```

> [!WARNING] Waiting without helping deadlocks fixed-size worker pools
> Suppose you have `8` worker threads, and all `8` parent jobs spawn child jobs and call `mutex.wait()` / `std::future::get()`. Now all `8` workers are asleep waiting for child jobs sitting in the queue — with **zero** workers left awake to run them! Either **help execute queued jobs inside `waitHelping()`** (as shown above) or use **fibers** (Naughty Dog style) that suspend their stack and swap to a runnable job.

---

## Real hardware numbers: synchronization costs and Amdahl's Law

Know the latency ladder before you decide to split a loop across cores:

| Operation | Typical latency (desktop x86-64) | Implication |
| --- | --- | --- |
| L1 cache hit | `~1 ns` (`4 cycles`) | Contiguous flat arrays win |
| Uncontended `pushBottom` / `popBottom` | `~3–8 ns` | Practically free inside a job system |
| Uncontended `std::mutex` lock/unlock | `~15–25 ns` | Acceptable outside inner loops |
| Cross-core false sharing cache bounce | `~40–80 ns` **per write** | Destroys parallel loops completely |
| Contended `std::mutex` (OS futex sleep/wake) | **`1–25 µs`** | Kills frame pacing if hit per entity |
| OS `std::thread` create + join | **`30–100 µs`** | Never spawn threads per frame! |

**Job granularity rule of thumb:** Aim for **`50–300 µs`** per job chunk (`parallelFor` with batch size tuned so each batch processes e.g. `128–512` bones, particles, or AABBs):
- Too fine (`< 5 µs`): atomic counter + steal traffic eats all the speedup.
- Too coarse (`> 2 ms`): one straggler job holds up the entire fork-join barrier while 7 cores sit idle.

**Amdahl's Law caps everything:** If `20%` of your `16 ms` frame (`3.2 ms`) stays strictly serial (e.g., main-thread scripting, swapchain present, single-threaded Lua/GC), even an **infinite** number of CPU cores can never cut frame time below `3.2 ms` (max `5×` speedup). Profile the **critical path** of your frame graph first, not total CPU time.

---

## Common failure modes and when NOT to multithread

- **Oversubscribing physical cores:** Creating `16` engine worker threads + `4` audio threads + `4` physics SDK threads + `4` GPU driver threads on an `8`-core CPU forces the OS scheduler to preempt a worker *mid-lock*, causing `5–15 ms` priority-inversion spikes ("convoy effect"). Leave `1–2` logical cores unpinned for the OS, audio mixer, and graphics driver, and run **one** unified job system shared across physics, animation, and rendering.
- **Sharing `malloc` / `new` across worker threads:** Calling standard `new`/`std::vector::push_back` inside parallel jobs contends on global allocator locks. Give each worker its own **thread-local linear/frame bump allocator** reset in `O(1)` at the end of every frame.
- **Data races masked by x86-64's strong memory model:** x86-64 masks missing `acquire`/`release` barriers because TSO never reorders store-store or load-load. The exact same broken lock-free code compiles cleanly, passes every PC test, and **crashes randomly on ARM64** (Switch, iOS, Android, Apple Silicon, Snapdragon)! Always verify lock-free code under ThreadSanitizer (`-fsanitize=thread`) and respect C++ memory ordering strictly.
- **When NOT to multithread:** Never parallelize a loop doing `< 2,000` trivial arithmetic ops (e.g., updating `500` particle positions takes **`~1.5 µs`** single-threaded with AVX2/NEON — faster than waking one worker thread!). Optimize your data layout (AoS → SoA + SIMD) first; a clean single-threaded SoA loop often runs `8×` faster than a messy multithreaded AoS loop with zero race conditions.
