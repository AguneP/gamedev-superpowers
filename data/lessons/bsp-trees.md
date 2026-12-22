## Why sorting polygons at runtime breaks

Before GPUs had hardware depth buffers, drawing a 3D room meant solving visibility on the CPU: which wall hides which?

The naive fix is **painter's algorithm**—sort every wall by distance to its midpoint and draw far-to-near. That breaks in two ways:

1. **Long walls defeat midpoint sorting.** A long corridor wall whose midpoint is 20 meters away can still pass right in front of a short pillar 5 meters away. Sorting by center paints the pillar *under* the wall, or the wall *over* the pillar.
2. **Overdraw wastes the entire frame budget.** On a 1993 486 CPU running DOOM at 320×200 (64,000 pixels), painting 4 layers of hidden walls per pixel burns 256,000 textured pixel writes when the screen only has 64,000 pixels.

A **Binary Space Partitioning (BSP) tree** solves both problems by moving the sorting work *offline*, before the game ever ships.

---

## The geometric insight: half-spaces

Every line (in 2D) or plane (in 3D) cuts all of space into two half-spaces using a single signed dot product:

```text
                Front:  dot(n, p) - d > 0
      ─────────────────────────────────────────  plane (n, d)
                Back:   dot(n, p) - d < 0
```

Pick one wall as a **splitter plane** and classify every other wall against it:
- Entirely in front → goes to the `front` subtree.
- Entirely behind → goes to the `back` subtree.
- Straddles the plane → **split the wall into two segments** at the intersection point, sending each piece to its own side.

Repeat recursively until every leaf is a convex region (no wall inside a leaf can ever occlude another wall inside the same leaf).

Now here is the magic at runtime: for *any* camera position `cam`, evaluate `side = dot(node.n, cam) - node.d`:
- Everything in the **near** subtree is guaranteed to lie in front of everything in the **far** subtree along every ray from `cam`.
- Walking `near → node → far` visits every single wall in **exact front-to-back order** with zero sorting and zero depth buffer.

---

## Building the tree offline

A bad splitter choice multiplies your geometry. If you pick a wall that cuts straight across the middle of the room, every wall it intersects gets split in two—and those splits cascade down the tree.

In practice (and in classic map compilers like `bsp` / `qbsp`), you score each candidate splitter by penalizing splits much more heavily than tree imbalance:

```cpp
struct Vec2 { float x, y; };
struct Seg  { Vec2 a, b; int id; };

static constexpr float EPS = 1e-4f;

// Signed distance from point p to directed line a -> b.
float sideOf(const Seg& plane, Vec2 p) {
    float dx = plane.b.x - plane.a.x;
    float dy = plane.b.y - plane.a.y;
    float cross = dx * (p.y - plane.a.y) - dy * (p.x - plane.a.x);
    return cross / std::sqrt(dx * dx + dy * dy); // without this, EPS would depend on wall length
}

int chooseSplitter(const std::vector<Seg>& segs) {
    int bestIdx = 0;
    int bestScore = INT_MAX;

    for (int i = 0; i < (int)segs.size(); ++i) {
        int front = 0, back = 0, splits = 0;
        for (int j = 0; j < (int)segs.size(); ++j) {
            if (i == j) continue;
            float sa = sideOf(segs[i], segs[j].a);
            float sb = sideOf(segs[i], segs[j].b);
            if (sa > EPS && sb > EPS)       ++front;
            else if (sa < -EPS && sb < -EPS) ++back;
            else if ((sa > EPS && sb < -EPS) || (sa < -EPS && sb > EPS)) ++splits;
        }
        // Splits create permanent geometry; imbalance only adds a few pointer hops.
        int score = splits * 8 + std::abs(front - back);
        if (score < bestScore) {
            bestScore = score;
            bestIdx = i;
        }
    }
    return bestIdx;
}
```

> [!NOTE] Consistent epsilons prevent leaks
> Every `classify` and `split` call must use the exact same thickness band `[-EPS, +EPS]`. If one pass treats a near-collinear vertex as `FRONT` and the next treats it as `ON_PLANE`, you create T-junction cracks ("slime trails" in DOOM) or visibility leaks.

---

## Front-to-back traversal + `solidsegs` occlusion (the DOOM trick)

Visiting walls front-to-back gives you something painter's algorithm never can: **early exit**.

DOOM maintained a 1D list of already-covered screen column intervals (`solidsegs`, in `r_bsp.c`). Because walls arrive nearest-first:

1. Before descending into a child node, project its 2D bounding box onto screen columns `[x0, x1]`.
2. If every column in `[x0, x1]` is already covered in `solidsegs`, **skip the entire subtree** (`R_CheckBBox`).
3. When drawing a solid wall, clip its screen span against `solidsegs`, draw only the uncovered columns, and merge those columns into `solidsegs`.
4. The instant `[0, screenWidth - 1]` is solid, **stop walking the tree completely**.

```cpp
void renderBSP(const BSPNode* node, const Camera& cam, SolidSegs& occ) {
    if (!node || occ.isScreenFull()) return;

    const bool camInFront = sideOf(node->splitter, cam.pos) >= 0.0f;
    const BSPNode* nearChild = camInFront ? node->front : node->back;
    const BSPNode* farChild  = camInFront ? node->back  : node->front;

    // 1. Always visit the near side first: it fills the screen with occluders.
    renderBSP(nearChild, cam, occ);
    if (occ.isScreenFull()) return;

    // 2. Draw walls lying on this partition plane, clipped to uncovered columns.
    for (const Seg& wall : node->onPlane) {
        drawWallClipped(wall, cam, occ);
    }

    // 3. Only descend into the far side if its bounding box peeks past existing walls.
    if (farChild && occ.isBoxVisible(farChild->bbox, cam)) {
        renderBSP(farChild, cam, occ);
    }
}
```

Every pixel of opaque wall on screen is written **at most once**—zero depth buffer memory, zero overdraw.

---

## Why engines moved from BSPs to BVHs

Quake (1996) extended BSPs to full 3D, adding a baked **Potentially Visible Set (PVS)** per leaf and separate expanded BSP hulls for player/monster collision. Source and early Unreal kept BSP brushes for world geometry.

Then two hardware shifts changed the math:

| Factor | 1993–1999 (DOOM / Quake) | Modern GPU (2005–present) |
| --- | --- | --- |
| Depth test | None (CPU pixel writes) | Hardware Z-buffer + Hi-Z early reject |
| World geometry | 500–5,000 planar walls/brushes | Millions of sculpted triangles (meshes) |
| Dynamic world | Doors/lifts special-cased outside BSP | Moving meshes, destruction, streaming |
| Acceleration structure | Static BSP tree (minutes to compile) | BVH (built in about 0.3 ms for 12,486 objects on a GTX 690) |

Splitting a 50,000-triangle sculpted rock mesh by arbitrary planes explodes triangle counts and destroys vertex cache coherence. Modern engines use **BVHs** for ray/collision queries and **depth pre-pass + Hi-Z occlusion culling** to eliminate shading overdraw.

---

## Where BSP trees are still the right tool

- **CSG level blockout tools** (TrenchBroom, Hammer, Unreal Geometry Brushes) where boolean union/subtraction of convex solids is native to plane-partitioned space.
- **Software renderers and constrained retro hardware** with no hardware Z-buffer.
- **Exact point-in-convex-region queries** (which acoustic zone or static room is this point inside?)—a single `O(log N)` dot-product descent with no floating-point overlap ambiguity.

## Common failure modes

- **Optimizing only for tree balance:** Picking median splitters ignores polygon splits and can triple the segment count on indoor maps.
- **Putting moving objects into the BSP:** Rebuilding a BSP at runtime stalls the frame; keep dynamic entities in a separate grid or BVH.
- **Inconsistent epsilon classification:** Sliver polygons fall on both sides or neither, producing 1-pixel "hall of mirrors" cracks.
- **Assuming a BSP eliminates GPU overdraw:** Without a depth pre-pass or frustum/Hi-Z culling, modern GPUs still shade occluded fragments if front-to-back order isn't paired with early-Z.
