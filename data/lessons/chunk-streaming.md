## Why naive open-world loading hitches—and why big worlds jitter

Try building a seamless 20 km × 20 km open world with two naive habits:

1. **Loading chunks synchronously on the main thread.** An 8 MB chunk packed with zlib unpacks to about 25 MB. One core unpacks roughly 410 MB a second (see the table below), so that step alone takes about **60 ms**: between three and four missed frames at 60 fps every time the player crosses a tile seam. Reading the file, building physics meshes, creating objects and uploading textures come on top.
2. **Storing world coordinates in `float32`.** An IEEE-754 32-bit float has only 23 mantissa bits (`24` bits of significand). Its spacing between adjacent representable numbers (1 **ULP**) grows with every power of two away from the origin: `ULP(x) = 2^(floor(log2(|x|)) - 23)`.

| Distance from origin | `float32` ULP (minimum step) | Visible failure in game |
| --- | --- | --- |
| `100 m` | `0.0076 mm` | Imperceptible |
| `1,000 m` (`1 km`) | `0.061 mm` | Fine for gameplay and rendering |
| `10,000 m` (`10 km`) | `0.98 mm` (`~1 mm`) | Shadow cascades shimmer; thin decal seams flicker |
| `16,384 m` (`16.4 km`) | `1.95 mm` (`~2 mm`) | First-person weapon/camera visibly jitters; physics resting contacts buzz |
| `65,536 m` (`65.5 km`) | `7.81 mm` (`~8 mm`) | Characters snap between discrete millimeter rails; collision solvers explode |
| `1,000,000 m` (`1,000 km`) | `6.25 cm` | Unplayable polygon tearing (space sims completely break) |

Seamless open worlds solve both problems together: an **asynchronous bounded-memory streaming pipeline** so disk/decompression never touches the main thread, **floating-origin / camera-relative rebasing** so GPU and physics math stay in the high-precision zone near the origin, and **hysteresis + atomic LOD/collision handoffs** so transitions are invisible.

---

## Async ring-buffer I/O, background decompression, and DirectStorage

Never call blocking file I/O or `vkQueueWaitIdle` on the render thread. Split chunk loading into four strictly bounded, asynchronous pipeline stages connected by lock-free ring buffers:

```text
Main Thread         I/O Thread / DirectStorage        Worker Pool (CPU or GPU)       Transfer Queue
────────────        ──────────────────────────        ────────────────────────       ──────────────
[Enqueue Req] ──►  SPSC Ring Buffer (64 slots)  ──►  Async Read (NVMe 3-7 GB/s)
                                                               │
                                                               ▼
                                                    Decompress into fixed 64 MB
                                                    Staging Ring (LZ4 / GDeflate)
                                                               │
                                                               ▼
[Commit Swap] ◄──  Fence Signaled (<0.1 ms)   ◄──  Async DMA Copy Queue -> VRAM
```

### Decompression is the bottleneck, not the drive

Choose compression formats for **decompression throughput**, not only for how small the files get. These are the figures from the LZ4 project's own benchmark, for one CPU core and counted in unpacked bytes:

| Format | Ratio | Decompression, one core | Best fit |
| --- | --- | --- | --- |
| `zlib` / `deflate`, level 6 | `3.1×` | about `410 MB/s` | Downloads and patches, not streaming |
| `Zstd`, level 1 | `2.9×` | about `1,570 MB/s` | A good balance when a few cores are free |
| `LZ4` | `2.1×` | about `5,060 MB/s` | Fast drives, or when the CPU is busy |

Your data and your CPU will give other numbers, so measure. The table still shows the problem: the PS5's drive reads 5.5 GB/s raw, and feeding it with Zstd data would need about ten cores (5.5 × 2.9 ÷ 1.57).

With ordinary file reads a chunk goes from the drive to RAM, through the CPU to be unpacked, into a staging buffer and then to the GPU. Consoles unpack in dedicated hardware instead. On Windows, **DirectStorage** can unpack the GDeflate format on the GPU: it cuts a file into 64 KB tiles that the shader cores work on in parallel, and leaves the CPU free for gameplay and AI.

### Lock-free SPSC ring buffer for streaming requests

```cpp
#include <atomic>
#include <cstdint>

// Holds CapacityPow2 - 1 items: one slot stays empty to tell full from empty.
template <typename T, uint32_t CapacityPow2>
class SpscRingBuffer {
    static_assert((CapacityPow2 & (CapacityPow2 - 1)) == 0, "Capacity must be power of 2");
    static constexpr uint32_t MASK = CapacityPow2 - 1;

    alignas(64) std::atomic<uint32_t> head{0}; // Written by producer (main thread)
    alignas(64) std::atomic<uint32_t> tail{0}; // Written by consumer (I/O thread)
    T slots[CapacityPow2]{};

public:
    bool tryPush(const T& item) {
        uint32_t h = head.load(std::memory_order_relaxed);
        uint32_t next = (h + 1) & MASK;
        if (next == tail.load(std::memory_order_acquire)) return false; // Full
        slots[h] = item;
        head.store(next, std::memory_order_release);
        return true;
    }

    bool tryPop(T& outItem) {
        uint32_t t = tail.load(std::memory_order_relaxed);
        if (t == head.load(std::memory_order_acquire)) return false; // Empty
        outItem = slots[t];
        tail.store((t + 1) & MASK, std::memory_order_release);
        return true;
    }
};
```

> [!IMPORTANT] Bound your staging ring memory
> Allocate a **fixed staging ring buffer** (e.g., `64–128 MB` of host-visible, write-combined memory) once at startup. If a player sprints into a dense city faster than the GPU copy queue drains, throttle new I/O pops when the staging ring is full rather than letting unbounded `malloc` spikes OOM the process.

---

## Floating-origin coordinate rebasing

Consumer GPUs run `float64` (`double`) shaders **16× to 64× slower** than `float32`, and physics engines usually solve in `float32` for speed. Check first what your engine already does: Unreal 5 stores world positions in 64 bits (Large World Coordinates), Godot can be compiled for double precision, and Jolt has an optional double precision mode. If yours does not, the clean solution keeps **canonical world coordinates in 64-bit precision** (`double3` or `int32_t sector + float3 local`) while keeping **all active physics and rendering near `(0, 0, 0)`**:

1. **Floating-origin rebasing (Physics & Scene Graph):** Track a global `WorldOrigin` (in integer sector coordinates or `double3`). Whenever the player strays farther than a safe threshold from local `(0, 0, 0)`—for example **`2,048 m`**, below which `ULP` is at most `0.12 mm`—shift `WorldOrigin += delta`, subtract `delta` from every active physics body, particle emitter, AI waypoint, and loaded chunk transform in one `O(activeEntities)` pass!
2. **Camera-relative rendering (GPU):** Even with a `2 km` physics origin, compute each object's `ModelView` translation on the CPU in **`double`** (`relPos = objWorldPos - cameraWorldPos`) and cast to `float32` **only after subtraction**. Every vertex near the camera lands near `0.0` in view space, preserving sub-millimeter `float32` accuracy even in a 100-million-kilometer solar system!

```cpp
#include <cmath>
#include <cstdint>
#include <vector>

struct Vec3f { float x, y, z; };
struct Vec3d { double x, y, z; };

// Sector + local offset: exact uniform sub-millimeter precision across 10^12+ meters!
struct WorldCoord {
    static constexpr double SECTOR_SIZE = 1024.0;
    int64_t sx = 0, sy = 0, sz = 0; // Sector index
    Vec3f   local{0.0f, 0.0f, 0.0f}; // Always kept near [-512, +512]

    void normalize() {
        auto fixAxis = [](int64_t& s, float& l) {
            double shift = std::floor((static_cast<double>(l) + SECTOR_SIZE * 0.5) / SECTOR_SIZE);
            if (shift != 0.0) {
                s += static_cast<int64_t>(shift);
                l -= static_cast<float>(shift * SECTOR_SIZE);
            }
        };
        fixAxis(sx, local.x);
        fixAxis(sy, local.y);
        fixAxis(sz, local.z);
    }

    // Exact camera-relative float32 vector (safe for GPU uniforms & shaders).
    Vec3f relativeTo(const WorldCoord& origin) const {
        double dx = static_cast<double>(sx - origin.sx) * SECTOR_SIZE + (local.x - origin.local.x);
        double dy = static_cast<double>(sy - origin.sy) * SECTOR_SIZE + (local.y - origin.local.y);
        double dz = static_cast<double>(sz - origin.sz) * SECTOR_SIZE + (local.z - origin.local.z);
        return { static_cast<float>(dx), static_cast<float>(dy), static_cast<float>(dz) };
    }
};

struct ActiveEntity {
    Vec3f localPos; // Float32 coordinate inside current physics/render origin
};

class FloatingOrigin {
public:
    static constexpr float REBASE_THRESHOLD = 2048.0f; // Keeps float32 ULP at or below 0.12 mm
    WorldCoord origin{};

    // Call once per frame before physics step; shifts everything back near (0, 0, 0).
    bool rebaseIfNeeded(Vec3f& playerLocalPos, std::vector<ActiveEntity>& entities) {
        float distSq = playerLocalPos.x * playerLocalPos.x
                     + playerLocalPos.y * playerLocalPos.y
                     + playerLocalPos.z * playerLocalPos.z;
        if (distSq < REBASE_THRESHOLD * REBASE_THRESHOLD) return false;

        // Snap shift to whole meters (or exact sector multiples) to avoid rounding drift.
        Vec3f shift{
            std::round(playerLocalPos.x),
            std::round(playerLocalPos.y),
            std::round(playerLocalPos.z)
        };

        origin.local.x += shift.x;
        origin.local.y += shift.y;
        origin.local.z += shift.z;
        origin.normalize();

        playerLocalPos.x -= shift.x;
        playerLocalPos.y -= shift.y;
        playerLocalPos.z -= shift.z;

        for (auto& e : entities) {
            e.localPos.x -= shift.x;
            e.localPos.y -= shift.y;
            e.localPos.z -= shift.z;
        }
        return true; // Caller must also shift physics broadphase, particle pools, and audio listener!
    }
};
```

---

## Seamless LOD and collision handoffs

Even with zero-hitch I/O, swapping a distant low-poly **HLOD** (Hierarchical Level of Detail) chunk for full detail geometry creates two classic glitches: **visual popping** and **falling through the floor**.

### 1. Hysteresis rings prevent load/unload thrashing

Never use a single distance threshold (`if (dist < 600 m) load(); else unload();`). A player hovering at `599.9 m <-> 600.1 m` triggers an endless load/unload loop every second! Always separate the thresholds by a **hysteresis deadband** (`15%–25%` of load radius):

```cpp
enum class ChunkState : uint8_t { Unloaded, LoadingIO, Decompressing, UploadingGPU, Ready };

struct ChunkRecord {
    int32_t    cx, cz;
    ChunkState state = ChunkState::Unloaded;
    float      fadeAlpha = 0.0f; // 0 = HLOD proxy visible, 1 = full chunk visible
    bool       hasPhysicsCollider = false;
};

// Hysteresis state machine: load at 600 m, unload only past 740 m.
void updateChunkStreaming(ChunkRecord& chunk, float distToPlayer, float dt) {
    constexpr float LOAD_RADIUS   = 600.0f;
    constexpr float UNLOAD_RADIUS = 740.0f; // 140 m hysteresis band stops thrashing

    if (chunk.state == ChunkState::Unloaded && distToPlayer < LOAD_RADIUS) {
        chunk.state = ChunkState::LoadingIO; // Enqueue into SpscRingBuffer
    } else if (chunk.state == ChunkState::Ready && distToPlayer > UNLOAD_RADIUS) {
        // Only unload after fading out; release GPU buffers + physics BVH safely.
        chunk.fadeAlpha = std::max(0.0f, chunk.fadeAlpha - dt * 3.0f);
        if (chunk.fadeAlpha <= 0.0f) {
            chunk.state = ChunkState::Unloaded;
            chunk.hasPhysicsCollider = false;
        }
    } else if (chunk.state == ChunkState::Ready && chunk.fadeAlpha < 1.0f) {
        chunk.fadeAlpha = std::min(1.0f, chunk.fadeAlpha + dt * 3.0f);
    }
}
```

### 2. Visual handoff: dithered cross-fade and geomorphing

Instead of popping HLOD off and full-res on in 1 frame:
- Render **both** the HLOD proxy (`alpha = 1 - fadeAlpha`) and the new chunk (`alpha = fadeAlpha`) for `0.3 s` using a screen-space **Interleaved Gradient Noise / Bayer 4×4 dither discard** (`if (fadeAlpha < bayer4x4(gl_FragCoord.xy)) discard;`). TAA blends the dithered pixels into a silky dissolve with zero alpha-sorting cost!
- For terrain heightfields, **geomorph** vertex elevations in the vertex shader along chunk edges toward the coarser neighbor's vertex grid (or add downward **skirts** along tile seams) so cracks never flash between mismatched LOD tiles.

### 3. Atomic collision handoff and speed gating

A sports car driving at `70 m/s` (`252 km/h`) crosses a `128 m` chunk in `1.8 seconds`. If physics collision lags behind visual streaming, the car plunges straight into the void:

- Maintain a **high-priority collision ring** (`~250 m`, biased forward along the player's velocity vector!) that cooks/deserializes **pre-baked binary BVH blobs** (never cook triangle-mesh collision at runtime; bake it offline so that loading it is little more than a copy).
- **Swap atomically:** Insert the full-detail physics collider into the physics world *first*, verify overlap/contact continuity, and only *then* remove the coarse proxy collider.
- **Hard safety gate:** If storage is severely overloaded (e.g., slow spinning HDD during a fast teleport), freeze dynamic rigidbodies at the boundary of an unloaded collision cell (or trigger a brief fade/slowdown) rather than letting them fall through missing terrain.

---

## Common failure modes

- **Keeping far-away entities in local `float32` space:** every rebase pushes an entity you left behind further out, and its position loses digits for good. Store anything that is not loaded as a `WorldCoord` and convert it when it comes back.
- **Rebasing render transforms while forgetting physics, trails, or audio:** Shifting mesh transforms by `-shift` while leaving ribbon trails, cloth vertices, or physics broadphase AABBs at the old origin stretches ribbons 2 km across the sky for a frame and explodes broadphase pairs. Emit a single `onOriginRebased(shift)` event to *every* spatial subsystem in the same frame.
- **Cooking physics triangle meshes on the fly:** Building the collision tree of a terrain chunk at runtime repeats, on the player's machine, work you could do once in the build. Serialize cooked physics BVHs offline alongside render meshes so runtime loading is just a pointer fixup/memcpy.
- **Using `float64` inside GPU vertex shaders:** Passing `dvec3` positions to shaders cripples vertex throughput on consumer GeForce/Radeon GPUs (`1:32` or `1:64` FP64 rate). Always subtract `cameraPos` in `double` on the CPU and pass `float32` camera-relative matrices to the GPU.
- **Forgetting GPU fence lifetime on chunk unload:** Freeing a chunk's vertex or texture buffer the instant it crosses `UNLOAD_RADIUS` crashes the GPU (`VK_ERROR_DEVICE_LOST`) because frames `N-1` and `N-2` are still executing draw calls referencing that buffer. Defer GPU memory release by `MAX_FRAMES_IN_FLIGHT` (typically 2–3 frames) via a deletion queue.
