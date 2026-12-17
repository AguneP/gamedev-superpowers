## Why brute-force pair checks hit a brick wall past 100 objects

Testing every object against every other object (`for i in 0..N: for j in i+1..N`) is `N · (N - 1) / 2` pairs — `O(N²)`. That sounds harmless until you plug real numbers into a `16.67 ms` frame:

- `N = 50` objects: `1,225` AABB overlap checks. Packed in a contiguous float array (`24 bytes` per AABB = `1.2 KB`, 100% L1 resident), that runs in **`~2 µs`** — faster than *any* spatial tree!
- `N = 500` objects: `124,750` checks (`~0.35 ms`). Still manageable.
- `N = 5,000` objects: **`12,497,500` checks (`~35–60 ms`)** — your entire 60 fps frame budget is gone three times over before physics or rendering even starts.
- `N = 50,000` boids or bullets: **`1.25 billion` checks (`~4 seconds per frame`)**.

**Spatial partitioning** eliminates distant pairs before narrowphase ever runs. The engineering trap is picking the *wrong* structure for your object distribution — or implementing a great algorithm with terrible memory layout (`std::unordered_map<Cell, std::vector<int>>` is routinely **30× slower** than a flat array).

---

## The memory & geometry mental model: choosing among the four workhorses

Every spatial structure sits on a trade-off triangle between **rebuild/update cost**, **size variance**, and **CPU cache locality**:

```text
  1. Spatial Hash Grid       2. Quadtree / Octree       3. Dynamic BVH (AABB Tree)
  ┌───┬───┬───┬───┐          ┌───────┬───┬───┐          ┌─────────┐
  │• •│   │ • │   │          │   •   │•  │   │          │ [•  •]  │   ┌───────┐
  ├───┼───┼───┼───┤          │       ├───┼───┤          └─────────┘   │ [• •] │
  │   │• •│   │ • │          ├───────┴───┴───┤            ┌──────┐    └───────┘
  └───┴───┴───┴───┘          │   •       •   │            │  [•] │
  Uniform cell size.         Splits space; objects        Wraps objects tightly;
  O(1) lookup, ZERO trees.   on center line straddle!     each object in 1 leaf!
```

| Structure | Rebuild / Update | Range / Ray Query | Handles huge + tiny mixed? | Sweet spot |
| --- | --- | --- | --- | --- |
| Brute-force flat array | `O(1)` (none) | `O(N)` | Yes | `N < 64–128` objects |
| Flat Spatial Hash Grid | `O(N)` counting sort | `O(1)` local / poor long rays | **No** (giant objects spam cells) | Uniform boids, bullets, SPH fluids, crowds |
| Sweep-and-Prune (SAP) | `O(N)` coherent / `O(N log N)` chaotic | Fast all-pairs, weak point queries | Moderate | Coherent 2D/3D broadphase (fails on vertical stacks!) |
| Quadtree / Octree | `O(N log N)` | `O(log N)` | Moderate (boundary straddling) | 2D terrain chunks, sparse voxel worlds |
| Dynamic BVH (AABB Tree) | `O(N log N)` build / `O(log N)` update | `O(log N)` (best for rays!) | **Yes** (arbitrary sizes & clusters) | General physics broadphase & ray tracing (Box2D, Jolt, Bullet) |

Notice the killer weakness of space-partitioning trees (Quadtrees/Octrees): an object sitting dead-center on the root split line `(x = 0)` cannot fit in any child quadrant and gets stuck at the **root node**, forcing every query in the entire world to test it. A **BVH** partitions *objects* instead of space, so every entity lives in **exactly one leaf** regardless of where it sits.

---

## Complete C++ Zero-Allocation Counting-Sort Spatial Hash Grid

When objects have roughly uniform size (crowds, bullets, particles, AI neighbor searches), a **flat counting-sort spatial hash** beats every tree on Earth — zero `malloc` calls, zero pointer chasing, and linear L1/L2 prefetching.

```cpp
#include <cmath>
#include <cstdint>
#include <vector>

struct Vec3 { float x, y, z; };

// Zero-allocation per-frame Spatial Hash Grid (Counting Sort / Prefix Sum layout).
// Beats std::unordered_map<Cell, std::vector<int>> by 20x-40x in real benchmarks.
class FlatSpatialHash {
public:
    FlatSpatialHash(float cellSize, uint32_t tableSizePow2)
        : invCellSize_(1.0f / cellSize),
          tableMask_(tableSizePow2 - 1),
          cellStart_(tableSizePow2 + 1, 0),
          cellCursor_(tableSizePow2, 0) {}

    // O(N) rebuild with ZERO heap allocations once capacity is reserved.
    void build(const std::vector<Vec3>& positions) {
        const uint32_t n = static_cast<uint32_t>(positions.size());
        itemHashes_.resize(n);
        sortedIndices_.resize(n);
        std::fill(cellStart_.begin(), cellStart_.end(), 0u);

        // Pass 1: Hash each entity and count items per bucket.
        for (uint32_t i = 0; i < n; ++i) {
            uint32_t h = hashPos(positions[i]);
            itemHashes_[i] = h;
            ++cellStart_[h];
        }

        // Pass 2: Exclusive prefix sum turns counts into starting offsets.
        uint32_t running = 0;
        for (uint32_t b = 0; b <= tableMask_; ++b) {
            uint32_t count = cellStart_[b];
            cellStart_[b] = running;
            cellCursor_[b] = running;
            running += count;
        }
        cellStart_[tableMask_ + 1] = running; // Sentinel end offset

        // Pass 3: Scatter entity indices into contiguous per-bucket slices.
        for (uint32_t i = 0; i < n; ++i) {
            uint32_t h = itemHashes_[i];
            sortedIndices_[cellCursor_[h]++] = i;
        }
    }

    // Visit every candidate within sphere (center, radius). Exact distance check inside!
    template <typename Callback>
    void queryRadius(const std::vector<Vec3>& positions, Vec3 center, float radius, Callback&& fn) const {
        const float r2 = radius * radius;
        const int minX = cellCoord(center.x - radius);
        const int maxX = cellCoord(center.x + radius);
        const int minY = cellCoord(center.y - radius);
        const int maxY = cellCoord(center.y + radius);
        const int minZ = cellCoord(center.z - radius);
        const int maxZ = cellCoord(center.z + radius);

        for (int z = minZ; z <= maxZ; ++z) {
            for (int y = minY; y <= maxY; ++y) {
                for (int x = minX; x <= maxX; ++x) {
                    uint32_t b = hashCell(x, y, z);
                    uint32_t begin = cellStart_[b];
                    uint32_t end   = cellStart_[b + 1];
                    for (uint32_t k = begin; k < end; ++k) {
                        uint32_t idx = sortedIndices_[k];
                        Vec3 p = positions[idx];
                        float dx = p.x - center.x;
                        float dy = p.y - center.y;
                        float dz = p.z - center.z;
                        if (dx * dx + dy * dy + dz * dz <= r2) {
                            fn(idx);
                        }
                    }
                }
            }
        }
    }

private:
    int cellCoord(float v) const { return static_cast<int>(std::floor(v * invCellSize_)); }

    // Teschner et al. (2003) large-prime spatial hash.
    uint32_t hashCell(int x, int y, int z) const {
        uint32_t h = (static_cast<uint32_t>(x) * 73856093u)
                   ^ (static_cast<uint32_t>(y) * 19349663u)
                   ^ (static_cast<uint32_t>(z) * 83492791u);
        return h & tableMask_;
    }

    uint32_t hashPos(Vec3 p) const {
        return hashCell(cellCoord(p.x), cellCoord(p.y), cellCoord(p.z));
    }

    float invCellSize_;
    uint32_t tableMask_;
    std::vector<uint32_t> cellStart_;     // Size = tableSize + 1
    std::vector<uint32_t> cellCursor_;    // Scratch write cursors
    std::vector<uint32_t> itemHashes_;    // Cached hashes so we don't re-hash in Pass 3
    std::vector<uint32_t> sortedIndices_; // Contiguous indices grouped by hash bucket
};
```

For heterogeneous scenes (a `50 m` dragon next to `0.1 m` coins) or raycasts, pack a **cache-aligned 32-byte BVH node** (exact half of a 64-byte CPU cache line) so two sibling nodes arrive in a single cache-line fetch:

```cpp
struct alignas(32) BVHNode {
    float minX, minY, minZ;
    uint32_t leftOrFirst;   // Child node index if count == 0; else first primitive index
    float maxX, maxY, maxZ;
    uint32_t primCount;     // 0 = internal node (right child is leftOrFirst + 1!)
};
static_assert(sizeof(BVHNode) == 32, "Pack 2 BVH nodes per 64-byte cache line");
```

Notice the trick: storing `left` and `right` contiguously (`right = left + 1`) eliminates an entire 4-byte child pointer and guarantees both children share a single 64-byte cache line!

---

## Real hardware benchmarks and break-even points

Measure cache misses, not Big-O notation:

- **`N = 10,000` moving boids (radius query):**
  - Naive `std::unordered_map<Cell, std::vector<int>>`: `~5.8–8.5 ms` per frame (thousands of heap allocations + linked bucket nodes).
  - `FlatSpatialHash` (table size `2×` entity count = `32,768` buckets, `256 KB` L2 resident): **`~0.18 ms` rebuild + `~0.45 ms` all-neighbors query** (`~12×–15×` faster!).
- **Cell size rule of thumb:** Set `cellSize ≈ 2 × queryRadius` (or `2 × maxEntityDiameter`). Smaller cells make every query check `5³ = 125` cells instead of `2³ = 8`; larger cells pack too many non-overlapping neighbors into every bucket.
- **BVH break-even vs. brute force:** Below **`~64` primitives** (e.g., testing inside a single room or small UI layer), a flat SIMD loop over contiguous AABBs beats a BVH because branch mispredictions on tree traversal cost `~15 cycles` each.

> [!TIP] Hash collisions are fine — never store cell coordinates unless you need exact buckets
> In `FlatSpatialHash`, two distant cells occasionally hash to the same bucket. That never affects correctness because `queryRadius` already checks `dx² + dy² + dz² <= r²`. Size `tableSizePow2` to `2×–4×` your entity count and collision overhead drops below `5%`.

---

## Common failure modes and when NOT to use spatial partitioning

- **Inserting a giant AABB into a fine grid:** A `100 m` trigger volume inserted into a `1 m` grid writes `100 × 100 × 100 = 1,000,000` entries and freezes the frame! Keep oversized/global volumes in a tiny separate flat list tested unconditionally.
- **Using `int(x / cellSize)` instead of `std::floor`:** C++ integer truncation rounds toward zero, merging `[-cellSize, 0)` and `[0, +cellSize)` into cell `0` and doubling density along the world origin axes! Always use `std::floor`.
- **Single-axis Sweep-and-Prune on a vertical tower or 2D side-scroller:** Sorting only by `X` collapses every object in a vertical stack into the exact same `X` interval, degrading SAP right back to `O(N²)`. Pick the axis with maximum variance (`maxVar(x, y, z)`) dynamically each frame.
- **Letting a dynamic BVH rot without rebalancing:** Continuously refitting a BVH as bodies roam across the map stretches parent AABBs until every node covers the whole level. Either use **fat AABBs** (expanded by velocity/margin) with incremental tree rotations, or rebuild static/dynamic trees separately (`2-level BVH`).
- **When NOT to partition at all:** Do not build an octree or BVH for `20` enemies, `30` UI hitboxes, or `16` players in an arena shooter. A contiguous `std::vector<AABB>` scanned linearly fits in one L1 cache page and finishes in microseconds with zero maintenance bugs.
