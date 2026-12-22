## Why brute-force ray tracing hits a wall immediately

Tracing a single primary ray through a 100,000-triangle mesh by testing every triangle costs 100,000 ray-triangle intersections. At 1920×1080 with 1 primary ray + 1 shadow ray + 1 bounce ray (~6.2 million rays/frame), that is **620 billion triangle tests per frame** before culling.

A **Bounding Volume Hierarchy (BVH)** wraps groups of triangles in nested Axis-Aligned Bounding Boxes (AABBs). If a ray misses a parent box, it skips every triangle inside that entire subtree in one cheap test. Overlapping boxes can still force a ray to test every triangle.

---

## The two core math kernels

### 1. Ray–box slab test

Intersect the ray interval with one slab per axis. Handle parallel rays explicitly because multiplying a zero boundary distance by an infinite reciprocal produces a NaN.

```cpp
struct Vec3 { float x, y, z; };
struct AABB { Vec3 bmin, bmax; };

inline float hitAABB(Vec3 o, Vec3 d, const AABB& box, float tMax) {
    float lo = 0, hi = tMax;
    auto slab = [&](float p, float v, float a, float b) {
        if (v == 0) return p >= a && p <= b;
        float s = (a-p)/v, t = (b-p)/v;
        lo = std::max(lo, std::min(s,t));
        hi = std::min(hi, std::max(s,t));
        return lo <= hi;
    };
    if (!slab(o.x,d.x,box.bmin.x,box.bmax.x) ||
        !slab(o.y,d.y,box.bmin.y,box.bmax.y) ||
        !slab(o.z,d.z,box.bmin.z,box.bmax.z)) return INFINITY;
    return lo < tMax ? lo : INFINITY;
}
```

Visit the nearer child first. A hit can reduce the best distance enough to skip more distant boxes.

### 2. Ray–Triangle Intersection (Möller–Trumbore)

Solves for barycentric coordinates `(u, v)` and ray distance `t` directly without precomputing triangle plane equations:

```cpp
bool hitTriangle(Vec3 orig, Vec3 dir, Vec3 v0, Vec3 v1, Vec3 v2, float& tOut, float& uOut, float& vOut) {
    Vec3 e1 = v1 - v0;
    Vec3 e2 = v2 - v0;
    Vec3 p  = cross(dir, e2);
    float det = dot(e1, p);
    if (std::fabs(det) < 1e-7f) return false; // ray parallel to triangle

    float invDet = 1.0f / det;
    Vec3 s = orig - v0;
    float u = dot(s, p) * invDet;
    if (u < 0.0f || u > 1.0f) return false;

    Vec3 q = cross(s, e1);
    float v = dot(dir, q) * invDet;
    if (v < 0.0f || u + v > 1.0f) return false;

    float t = dot(e2, q) * invDet;
    if (t <= 1e-4f || t >= tOut) return false; // behind origin or farther than best hit

    tOut = t; uOut = u; vOut = v;
    return true;
}
```

---

## Building a fast BVH: why the Surface Area Heuristic (SAH) wins

The naive way to split a BVH node is to sort triangles along the longest axis and split down the middle (equal triangle count). That works poorly on real scenes where a huge floor triangle sits next to 2,000 tiny grass triangles: the children can inherit giant overlapping bounding boxes, so rays have to descend into *both* children.

The **Surface Area Heuristic (SAH)** models the actual probability that a random ray hitting parent box $P$ also hits child box $L$ or $R$—which is proportional to surface area:

```text
Cost(split) = C_trav + (Area(L) / Area(P)) * Count(L) * C_tri
                     + (Area(R) / Area(P)) * Count(R) * C_tri
```

Testing every triangle boundary is slow ($O(N \log N)$), so production builders use **binned SAH**: project triangle centroids into 8–16 bins along each axis (`x, y, z`), sweep left-to-right and right-to-left to evaluate for 16 bins, all `3 × 15 = 45` candidate splits in $O(N)$ time, and pick the lowest-cost split. Compare that cost with keeping a leaf.

---

## Ordered stack traversal (GPU-friendly, zero recursion)

GPUs hate recursion. Traverse the BVH with a small fixed-size stack (32–64 `uint32_t` indices in registers/local memory) and always push the **far** child first so the **near** child pops immediately:

```cpp
bool traceBVH(const BVH& bvh, Vec3 orig, Vec3 dir, float& tBest, int& hitTri) {
    // Start with a nonempty BVH, adjacent siblings and tBest set to the ray limit.
    hitTri = -1;
    // Builder must cap depth at 64, or provide overflow storage.
    uint32_t stack[64];
    int sp = 0;
    uint32_t nodeIdx = 0; // root

    while (true) {
        const BVHNode& node = bvh.nodes[nodeIdx];
        if (node.triCount > 0) { // leaf
            for (uint32_t i = 0; i < node.triCount; ++i) {
                int tri = bvh.triIndices[node.firstTri + i];
                float u, v;
                if (hitTriangle(orig, dir, triV0(tri), triV1(tri), triV2(tri), tBest, u, v)) {
                    hitTri = tri;
                }
            }
            if (sp == 0) break;
            nodeIdx = stack[--sp];
            continue;
        }

        uint32_t left = node.leftChild, right = left + 1;
        float distL = hitAABB(orig, dir, bvh.nodes[left].box,  tBest);
        float distR = hitAABB(orig, dir, bvh.nodes[right].box, tBest);

        // Swap so left is always the nearer child
        if (distL > distR) { std::swap(distL, distR); std::swap(left, right); }

        if (distL == INFINITY) {
            if (sp == 0) break;
            nodeIdx = stack[--sp];
        } else {
            nodeIdx = left;
            if (distR < INFINITY) stack[sp++] = right; // push far child for later
        }
    }
    return hitTri >= 0;
}
```

---

## Dynamic scenes: BLAS / TLAS and refit vs rebuild

Modern hardware ray tracing (DXR, Vulkan Ray Tracing, Metal) uses a **two-level hierarchy**:
- **BLAS (Bottom-Level Acceleration Structure):** One BVH per mesh in local space. Built once at load time (or refitted cheaply for skinned characters).
- **TLAS (Top-Level Acceleration Structure):** One small BVH over transformed mesh instances. Update or rebuild when instance bounds or transforms change. Measure this separately.

**Refitting** walks bottom-up and recomputes each parent box to enclose its moved children in $O(N)$ time—great for small deformations like skeletal animation, terrible if a mesh explodes across the map (boxes overlap massively and ray costs skyrocket until you rebuild).

## Common failure modes

- **Self-intersection ("shadow acne"):** Spawning a shadow or bounce ray directly at the hit point `P` often re-hits the exact same triangle at `t ≈ 1e-6`. Offset the origin along the geometric normal (`P + N * eps`, scaled by distance for large worlds) and check `t > 0`.
- **Splitting on median count instead of SAH:** Can produce overlapping boxes when small detailed props sit next to large floor/wall triangles.
- **Missing any-hit early exit on shadow rays:** A shadow ray does *not* need the closest intersection—the very first occluder inside `(0, distToLight)` terminates traversal immediately.
- **Unaligned 32-byte nodes:** Packing a BVH node to exactly 32 bytes (`bmin` 12B + `leftOrFirst` 4B + `bmax` 12B + `triCount` 4B) fits two nodes per 64-byte cache line and dramatically cuts memory traffic.
