## Why textbook A* stalls real games

Run Dijkstra's algorithm across a 512×512 grid (262,144 cells) from one corner to the other: it blindly expands a circular flood of ~180,000 cells, burning **20–30 ms** for a single unit.

Switching to textbook A* shrinks the search cone, yet a naive C++ implementation using `std::priority_queue`, `std::unordered_map<Cell, Node>`, and `std::vector` per search still spends 70%–85% of its runtime inside `malloc`, hash bucket pointer chasing, and duplicate heap entries—taking **1.5–4.0 ms per query**. Give a move order to 300 RTS units at once, and your game freezes for half a second.

Fixing pathfinding in production requires four layers: tight **heuristic math**, a **zero-allocation flat-array binary heap**, **symmetry/representation upgrades** (JPS and navmesh string pulling), and **flow fields** when agent count crosses the break-even point.

---

## Admissible and consistent heuristics

A* expands nodes in order of `f(n) = g(n) + h(n)`, where `g(n)` is the exact path cost from start to `n`, and `h(n)` estimates the remaining cost to the goal.

Two properties control optimality and speed:

1. **Admissibility (`h(n) <= h*(n)`):** The heuristic never overestimates the true shortest remaining cost `h*(n)`. Guaranteed to return an optimal shortest path.
2. **Consistency / Monotonicity (`h(n) <= cost(n, n') + h(n')`):** Satisfies the triangle inequality across every edge. A consistent heuristic guarantees that **the first time a node is popped from the open set, its `g(n)` is already optimal**—you never have to re-open a closed node.

On an 8-directional grid with cardinal step cost `D = 1` and diagonal step cost `D2 = sqrt(2)` (or scaled integers `10` and `14`), **Manhattan distance** (`dx + dy`) is inadmissible (overestimates diagonals), while **Euclidean distance** (`sqrt(dx^2 + dy^2)`) underestimates and expands extra cells. The exact consistent heuristic is **octile distance**:

```text
dx = |x - goalX|
dy = |y - goalY|
h_octile = D * (dx + dy) + (D2 - 2 * D) * min(dx, dy)
```

> [!TIP] Tiny tie-breaking eliminates equal-`f` diamonds
> On open grids, thousands of paths share the exact same `f = g + h`. Adding a micro tie-breaker `f = g + h * (1.0 + 1e-4)` breaks ties in favor of higher `g` (closer to the goal), cutting expanded nodes by 3×–5× in open rooms with negligible optimality loss.

---

## Zero-allocation A*: flat arrays, generation IDs, and an indexed min-heap

To drop a 512×512 A* query from `2.5 ms` down to **`~0.15 ms` (zero heap allocations)**:

1. **Pre-allocate one flat `Node` array** of size `width * height` (~16 bytes/cell = `4 MB` for 512×512).
2. **Replace `memset` with a `uint32_t searchGen` counter.** Increment `searchGen` once per path query. Any cell with `node.gen != searchGen` is implicitly unvisited—resetting all 262,144 cells costs **1 integer increment (`O(1)`)** instead of clearing 4 MB of L3 cache!
3. **Use an indexed binary min-heap with `decreaseKey`.** Store `heapPos[cell]` directly inside the flat node array. When a shorter path to an already-open cell is discovered, sift it up in place instead of pushing duplicate entries onto a `std::priority_queue`.

```cpp
#include <cmath>
#include <cstdint>
#include <vector>
#include <algorithm>

class GridAStar {
public:
    GridAStar(int width, int height)
        : w(width), h(height), nodes(width * height), heap(width * height) {}

    // Returns cell indices from start -> goal. Zero heap allocs inside search loop.
    bool findPath(const uint8_t* blocked, int startIdx, int goalIdx, std::vector<int>& outPath) {
        outPath.clear();
        if (blocked[startIdx] || blocked[goalIdx]) return false;
        if (startIdx == goalIdx) { outPath.push_back(startIdx); return true; }

        // O(1) reset: only memset on uint32 wraparound (~4 billion searches).
        if (++gen == 0) {
            for (auto& n : nodes) n.gen = 0;
            gen = 1;
        }
        heapSize = 0;

        int gx = goalIdx % w, gy = goalIdx / w;
        auto octile = [&](int idx) -> float {
            float dx = static_cast<float>(std::abs((idx % w) - gx));
            float dy = static_cast<float>(std::abs((idx / w) - gy));
            constexpr float D2_MINUS_2D = 1.41421356f - 2.0f;
            return (dx + dy + D2_MINUS_2D * std::min(dx, dy)) * 1.0001f;
        };

        auto& start = nodes[startIdx];
        start.gen = gen;
        start.g = 0.0f;
        start.f = octile(startIdx);
        start.parent = -1;
        start.closed = 0;
        start.heapPos = -1;
        heapPush(startIdx);

        static constexpr int DX[8] = { 1, -1,  0,  0,  1,  1, -1, -1 };
        static constexpr int DY[8] = { 0,  0,  1, -1,  1, -1,  1, -1 };
        static constexpr float COST[8] = {
            1.0f, 1.0f, 1.0f, 1.0f,
            1.41421356f, 1.41421356f, 1.41421356f, 1.41421356f
        };

        while (heapSize > 0) {
            int cur = heapPop();
            if (cur == goalIdx) {
                for (int c = goalIdx; c != -1; c = nodes[c].parent) outPath.push_back(c);
                std::reverse(outPath.begin(), outPath.end());
                return true;
            }
            nodes[cur].closed = 1;
            int cx = cur % w, cy = cur / w;

            for (int d = 0; d < 8; ++d) {
                int nx = cx + DX[d], ny = cy + DY[d];
                if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
                int next = ny * w + nx;
                if (blocked[next]) continue;

                // Prevent diagonal corner-cutting between two touching wall tiles.
                if (d >= 4 && (blocked[cy * w + nx] || blocked[ny * w + cx])) continue;

                auto& nn = nodes[next];
                float newG = nodes[cur].g + COST[d];

                if (nn.gen != gen) {
                    nn.gen = gen;
                    nn.g = newG;
                    nn.f = newG + octile(next);
                    nn.parent = cur;
                    nn.closed = 0;
                    nn.heapPos = -1;
                    heapPush(next);
                } else if (!nn.closed && newG < nn.g) {
                    nn.g = newG;
                    nn.f = newG + octile(next);
                    nn.parent = cur;
                    siftUp(nn.heapPos);
                }
            }
        }
        return false;
    }

private:
    struct Node {
        float    g = 0.0f;
        float    f = 0.0f;
        int32_t  parent = -1;
        int32_t  heapPos = -1;
        uint32_t gen = 0;
        uint8_t  closed = 0;
    };

    int w, h;
    uint32_t gen = 0;
    int heapSize = 0;
    std::vector<Node> nodes;
    std::vector<int>  heap;

    void heapPush(int cell) {
        int pos = heapSize++;
        heap[pos] = cell;
        nodes[cell].heapPos = pos;
        siftUp(pos);
    }

    int heapPop() {
        int top = heap[0];
        nodes[top].heapPos = -1;
        int last = heap[--heapSize];
        if (heapSize > 0) {
            heap[0] = last;
            nodes[last].heapPos = 0;
            siftDown(0);
        }
        return top;
    }

    void siftUp(int pos) {
        int cell = heap[pos];
        float f = nodes[cell].f;
        while (pos > 0) {
            int parentPos = (pos - 1) >> 1;
            int parentCell = heap[parentPos];
            if (nodes[parentCell].f <= f) break;
            heap[pos] = parentCell;
            nodes[parentCell].heapPos = pos;
            pos = parentPos;
        }
        heap[pos] = cell;
        nodes[cell].heapPos = pos;
    }

    void siftDown(int pos) {
        int cell = heap[pos];
        float f = nodes[cell].f;
        while (true) {
            int left = (pos << 1) + 1;
            if (left >= heapSize) break;
            int smallest = left;
            int right = left + 1;
            if (right < heapSize && nodes[heap[right]].f < nodes[heap[left]].f) {
                smallest = right;
            }
            if (f <= nodes[heap[smallest]].f) break;
            heap[pos] = heap[smallest];
            nodes[heap[pos]].heapPos = pos;
            pos = smallest;
        }
        heap[pos] = cell;
        nodes[cell].heapPos = pos;
    }
};
```

---

## Jump Point Search (JPS): killing grid symmetry

On a uniform-cost open 8-way grid, moving 5 tiles east then 5 tiles northeast has the **exact same length** as alternating east and northeast—standard A* wastes most of its open-list operations exploring redundant symmetric permutations.

**Jump Point Search** (Harabor & Grastien, 2011) never inserts intermediate open tiles into the binary heap. Instead, when expanding a direction `(dx, dy)`, it scans straight ahead in a tight bitwise/byte loop until one of three things happens:

1. It hits a wall or map boundary -> return nothing.
2. It hits the goal -> return the goal.
3. It passes an obstacle corner creating a **forced neighbor** (a walkable neighbor that could *not* be reached optimally without passing through this cell) -> push **only this jump point** into the open list!

For diagonal scans `(dx, dy)`, each diagonal step also fires two cheap orthogonal sub-scans along `(dx, 0)` and `(0, dy)`. On open uniform-cost maps, JPS cuts open-list pushes by **10×–30×** while staying **100% optimal**.

> [!WARNING] JPS assumes uniform movement cost
> Because JPS skips over open tiles without inspecting them, it breaks on weighted terrain (roads costing `0.5`, swamps costing `3.0`). For variable-cost terrain, use standard flat-array `A*`, hierarchical `HPA*`, or a navigation mesh.

---

## Navmesh string pulling: the Simple Stupid Funnel Algorithm

In 3D worlds with multi-story buildings, bridges, and organic curves, uniform grids waste megabytes and produce robotic 45° stair-step motion. Most 3D engines bake walkable geometry into a **navigation mesh** (convex polygons, e.g. Recast/Detour).

Running A* on the navmesh adjacency graph is ultra-fast (a large level has `2,000–10,000` polygons instead of 260,000 grid cells), producing a **corridor of shared portal edges** `(left_i, right_i)`. Connecting polygon centroids produces an ugly zig-zag path.

To pull that corridor taut like a piece of string—producing the exact Euclidean shortest path inside the corridor in `O(P)` time—run the **Simple Stupid Funnel Algorithm** (Mikko Mononen):

```text
                portalRight[i]
               /
    apex ─────/─────── (funnel narrows as long as new left/right stay inside)
              \
               \
                portalLeft[i]

  If newRight crosses past portalLeft:
    -> emit portalLeft as a path corner!
    -> move apex = portalLeft, restart funnel from leftIndex!
```

Here is the complete, production-ready C++ implementation (watch the 2D signed-area convention carefully: `triArea2(a, b, c) <= 0` means `c` is to the right of or collinear with `a -> b` in standard `+X right, +Y up` coordinates):

```cpp
#include <vector>
#include <cmath>

struct Vec2 { float x, y; };
struct Portal { Vec2 left, right; };

inline float triArea2(Vec2 a, Vec2 b, Vec2 c) {
    return (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
}

inline bool vequal(Vec2 a, Vec2 b) {
    float dx = a.x - b.x, dy = a.y - b.y;
    return (dx * dx + dy * dy) < 1e-10f;
}

// Portals must include {start, start} as portals[0] and {goal, goal} as portals.back().
// Left/right are ordered looking forward from start toward goal (+X right, +Y up).
std::vector<Vec2> stringPull(const std::vector<Portal>& portals) {
    std::vector<Vec2> path;
    if (portals.empty()) return path;

    Vec2 apex        = portals[0].left;
    Vec2 portalLeft  = portals[0].left;
    Vec2 portalRight = portals[0].right;
    int  apexIdx = 0, leftIdx = 0, rightIdx = 0;

    path.push_back(apex);

    for (int i = 1; i < static_cast<int>(portals.size()); ++i) {
        Vec2 left  = portals[i].left;
        Vec2 right = portals[i].right;

        // 1. Try tightening the right side of the funnel (triArea2 >= 0 means tighter/inward).
        if (triArea2(apex, portalRight, right) >= 0.0f) {
            if (vequal(apex, portalRight) || triArea2(apex, portalLeft, right) < 0.0f) {
                portalRight = right;
                rightIdx = i;
            } else {
                // Right crossed over left -> commit portalLeft as a permanent corner!
                path.push_back(portalLeft);
                apex = portalLeft;
                apexIdx = leftIdx;
                portalLeft = apex;
                portalRight = apex;
                leftIdx = apexIdx;
                rightIdx = apexIdx;
                i = apexIdx; // Restart scan from the corner portal
                continue;
            }
        }

        // 2. Try tightening the left side of the funnel (triArea2 <= 0 means tighter/inward).
        if (triArea2(apex, portalLeft, left) <= 0.0f) {
            if (vequal(apex, portalLeft) || triArea2(apex, portalRight, left) > 0.0f) {
                portalLeft = left;
                leftIdx = i;
            } else {
                // Left crossed over right -> commit portalRight as a permanent corner!
                path.push_back(portalRight);
                apex = portalRight;
                apexIdx = rightIdx;
                portalLeft = apex;
                portalRight = apex;
                leftIdx = apexIdx;
                rightIdx = apexIdx;
                i = apexIdx;
                continue;
            }
        }
    }

    if (!vequal(path.back(), portals.back().left)) {
        path.push_back(portals.back().left);
    }
    return path;
}
```

---

## Flow fields and the `O(agents)` break-even math

When 500 zombies chase the player or 400 RTS tanks rally to a choke point, individual A* searches duplicate the exact same work 400 times.

A **flow field** (vector field) inverts the search:

1. Run **one** backward Dijkstra flood starting from the goal cell(s) to compute an integer **integration field** `dist[cell]` across the grid (cost `O(V)` once, independent of agent count!).
2. For each cell, point a 2D unit direction vector `flow[cell]` toward the neighbor with the lowest `dist` (or compute the finite-difference gradient `(dist[x-1,y] - dist[x+1,y], dist[x,y-1] - dist[x,y+1])` for smooth steering).
3. Every agent reads `flow[agentCell]` in **`O(1)`**—one array lookup (~10 ns)!

### Exact break-even calculation

Let `C_astar` be the average cost of one flat-array A* query on a 256×256 grid (`~0.08 ms`), and `C_ff` be the cost to build one full 256×256 flow field (65,536 cells via BFS/Dijkstra + gradient pass ≈ `1.8 ms`):

```text
Total A* cost(N)   = N * C_astar       = N * 0.08 ms
Total FlowField(N) = C_ff + N * 0.00001 ms ≈ 1.80 ms

Break-even N* = C_ff / C_astar = 1.80 / 0.08 ≈ 23 agents sharing one goal
```

| Agents sharing 1 goal (256×256 grid) | Individual Flat-Array A* | Shared Flow Field | Winner |
| --- | --- | --- | --- |
| `5` agents | `0.40 ms` | `1.80 ms` | A* (4.5× faster) |
| `25` agents | `2.00 ms` | `1.80 ms` | Break-even |
| `100` agents | `8.00 ms` | `1.80 ms` | Flow field (4.4× faster) |
| `500` agents | `40.0 ms` (frame blown!) | `1.81 ms` | Flow field (**22× faster**) |

Memory budget: one 256×256 flow field stores `int8_t dx, dy` (2 bytes/cell = `128 KB`), so an LRU cache of 16 active squad goals fits in just **2 MB** of RAM.

---

## Common failure modes

- **Corner-cutting diagonal moves:** Allowing `(cx + 1, cy + 1)` when `(cx + 1, cy)` or `(cx, cy + 1)` is blocked lets agents clip straight through diagonal wall seams. Always test both orthogonal flanking cells.
- **Wrong portal winding in the funnel algorithm:** Swapping `left` and `right` on even one portal edge flips the `triArea2` sign test, making the agent either loop back to the wall or miss the doorway completely. Verify `triArea2(start, right, left) >= 0` when building the portal list.
- **Over-weighting heuristics silently (`h * 2.0`):** Weighted A* runs faster, but loses optimality—units take bizarrely long detours around U-shaped walls instead of cutting through a narrow corridor. Only inflate `h` intentionally when sub-optimality is acceptable.
- **Rebuilding flow fields every single frame:** If the player moves 20 cm, 99% of the flow field didn't change. Rebuild only when the goal crosses into a new grid cell (or throttle to `5–10 Hz`) and combine with local steering / RVO avoidance for smooth crowd flow.
