## Why brute-force ray tracing hits a wall immediately

Tracing a single primary ray through a 100,000-triangle mesh by testing every triangle costs 100,000 ray-triangle intersections. At 1920×1080 with 1 primary ray + 1 shadow ray + 1 bounce ray (~6.2 million rays/frame), that is **620 billion triangle tests per frame**—hundreds of seconds instead of 16 milliseconds.

A **Bounding Volume Hierarchy (BVH)** wraps groups of triangles in nested Axis-Aligned Bounding Boxes (AABBs). If a ray misses a parent box, it skips every triangle inside that entire subtree in one cheap test—turning $O(N)$ per ray into $O(\log N)$ (typically ~20–60 tests instead of 100,000).

---

## The two core math kernels

### 1. Branchless Ray–AABB Slab Test (Kay–Kajiya)

Precompute `invDir = 1.0 / ray.dir` *once* per ray. Testing an AABB `[bmin, bmax]` is six subtractions, six multiplies, and a few `min`/`max` ops—no branches, no divisions:

```cpp
struct Vec3 { float x, y, z; };
struct AABB { Vec3 bmin, bmax; };

// Returns entry distance tNear if hit inside [0, tMax], else +INFINITY.
inline float hitAABB(const Vec3& orig, const Vec3& invDir, const AABB& box, float tMax) {
    float tx1 = (box.bmin.x - orig.x) * invDir.x;
    float tx2 = (box.bmax.x - orig.x) * invDir.x;
    float tmin = std::min(tx1, tx2);
    float tmax = std::max(tx1, tx2);

    float ty1 = (box.bmin.y - orig.y) * invDir.y;
    float ty2 = (box.bmax.y - orig.y) * invDir.y;
    tmin = std::max(tmin, std::min(ty1, ty2));
    tmax = std::min(tmax, std::max(ty1, ty2));

    float tz1 = (box.bmin.z - orig.z) * invDir.z;
    float tz2 = (box.bmax.z - orig.z) * invDir.z;
    tmin = std::max(tmin, std::min(tz1, tz2));
    tmax = std::min(tmax, std::max(tz1, tz2));

    return (tmax >= std::max(tmin, 0.0f) && tmin < tMax) ? std::max(tmin, 0.0f) : INFINITY;
}
```

> [!NOTE] Always shrink `tMax` on every triangle hit!
> Notice `tmin < tMax` above. The moment a ray finds a closer triangle at distance `t`, shrinking `tMax = t` lets the traversal prune every remaining box farther than `t`! That's why visiting the **near child first** cuts tested nodes in half.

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

The naive way to split a BVH node is to sort triangles along the longest axis and split down the middle (equal triangle count). That works poorly on real scenes where a huge floor triangle sits next to 2,000 tiny grass triangles: both children inherit giant overlapping bounding boxes, so rays have to descend into *both* children.

The **Surface Area Heuristic (SAH)** models the actual probability that a random ray hitting parent box $P$ also hits child box $L$ or $R$—which is proportional to surface area:

```text
Cost(split) = C_trav + (Area(L) / Area(P)) * Count(L) * C_tri
                     + (Area(R) / Area(P)) * Count(R) * C_tri
```

Testing every triangle boundary is slow ($O(N \log N)$), so production builders use **binned SAH**: project triangle centroids into 8–16 bins along each axis (`x, y, z`), sweep left-to-right and right-to-left to evaluate all `3 × 15 = 45` candidate splits in $O(N)$ time, and pick the lowest-cost split. Compared to midpoint splitting, binned SAH commonly cuts ray-tracing time by **30–50%** on architectural and foliage scenes.

---

## Ordered stack traversal (GPU-friendly, zero recursion)

GPUs hate recursion. Traverse the BVH with a small fixed-size stack (32–64 `uint32_t` indices in registers/local memory) and always push the **far** child first so the **near** child pops immediately:

```cpp
bool traceBVH(const BVH& bvh, Vec3 orig, Vec3 dir, float& tBest, int& hitTri) {
    Vec3 invDir = { 1.0f / dir.x, 1.0f / dir.y, 1.0f / dir.z };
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
        float distL = hitAABB(orig, invDir, bvh.nodes[left].box,  tBest);
        float distR = hitAABB(orig, invDir, bvh.nodes[right].box, tBest);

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
- **TLAS (Top-Level Acceleration Structure):** One small BVH over transformed mesh instances. Rebuilt from scratch every frame in microseconds.

**Refitting** walks bottom-up and expands each parent box to enclose its moved children in $O(N)$ time—great for small deformations like skeletal animation, terrible if a mesh explodes across the map (boxes overlap massively and ray costs skyrocket until you rebuild).

## Common failure modes

- **Self-intersection ("shadow acne"):** Spawning a shadow or bounce ray directly at the hit point `P` often re-hits the exact same triangle at `t ≈ 1e-6`. Offset the origin along the geometric normal (`P + N * eps`, scaled by distance for large worlds) and check `t > 0`.
- **Splitting on median count instead of SAH:** Produces huge overlapping boxes whenever small detailed props sit next to large floor/wall triangles.
- **Missing any-hit early exit on shadow rays:** A shadow ray does *not* need the closest intersection—the very first occluder inside `(0, distToLight)` terminates traversal immediately.
- **Unaligned 32-byte nodes:** Packing a BVH node to exactly 32 bytes (`bmin` 12B + `leftOrFirst` 4B + `bmax` 12B + `triCount` 4B) fits two nodes per 64-byte cache line and dramatically cuts memory traffic.
