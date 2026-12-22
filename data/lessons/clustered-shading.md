## Why naive shading and 2D tiles break down

A frame at `1920 × 1080` has `2,073,600` pixels. With `500` dynamic point lights in a naive forward loop, the fragment shader evaluates `2,073,600 × 500 = 1.037 billion` light interactions every frame—before overdraw. Most of those lights contribute zero because they sit far behind the camera, off to the side, or past their cutoff radius.

**Tiled shading** cuts that work by grouping the screen into 2D tiles (typically `16 × 16` pixels) and building one light list per tile. That works well on flat arenas, until a single tile contains a **depth discontinuity**: a railing `2 m` from the camera and an alley wall `80 m` from the camera.

```text
Side view of one 2D screen tile (one long sightline):

Camera -->  | rail (2 m) |   [empty air]   * * * *   | alley (80 m) | * *
            ^                                                         ^
            2D tile keeps ALL lights from 2 m to 80 m in ONE list!
```

Every pixel on that near railing ends up looping over streetlamps `78 m` away. **Clustered shading** (Olsson, Billeter, and Assarsson, HPG 2012) adds the third dimension: it splits each screen tile along **view-space depth** into a 3D grid of frustum cells called ==clusters== (or **froxels**). The railing and the alley fall into different Z slices, so each pixel only tests the lights near its own depth.

---

## Depth slicing: why linear fails and logarithmic wins

Suppose a camera has `near = 0.1 m`, `far = 1000 m`, and `24` depth slices (`nz = 24`).

- **Linear slicing** gives every slice the same depth: `(1000 - 0.1) / 24 ≈ 41.66 m`. Slice `0` swallows everything from `0.1 m` to `41.7 m`—almost the entire playable scene—while slices `10..23` sit empty out in the skybox.
- **Logarithmic (exponential) slicing** keeps each slice's **depth ratio** `z_far / z_near` constant, matching perspective projection so clusters stay roughly cube-shaped from the foreground to the horizon:

$$
z_i = z_{\text{near}} \cdot \left(\frac{z_{\text{far}}}{z_{\text{near}}}\right)^{i / n_z}
$$

And the inverse maps any fragment's positive view-space depth `viewZ` directly to its slice index with a logarithm, scale and bias:

$$
i = \left\lfloor n_z \cdot \frac{\ln(\text{viewZ} / z_{\text{near}})}{\ln(z_{\text{far}} / z_{\text{near}})} \right\rfloor = \left\lfloor \text{viewZ}_{\ln} \cdot s + b \right\rfloor
$$

With `near = 0.1 m`, `far = 1000 m`, and `24` slices, the ratio per slice is `10000^(1/24) ≈ 1.468`:

| Slice | Near Z (m) | Far Z (m) | Thickness (m) |
| ---: | ---: | ---: | ---: |
| 0 | 0.10 | 0.15 | 0.05 |
| 4 | 0.46 | 0.68 | 0.22 |
| 8 | 2.15 | 3.16 | 1.01 |
| 12 | 10.00 | 14.68 | 4.68 |
| 16 | 46.42 | 68.13 | 21.71 |
| 23 | 681.29 | 1000.00 | 318.71 |

Slice `0..12` covers the first `14.7 m` in fine detail, while slices `16..23` still cover the distant city without wasting cluster memory.

> [!TIP] Precompute scale and bias on the CPU
> Pass `sliceScale = nz / log(far / near)` and `sliceBias = -nz * log(near) / log(far / near)` as uniforms. Clamp the result to 0 through nz − 1, including at the far plane. Compute it with `floor(log(viewZ) * sliceScale + sliceBias)`. In DOOM (2016), id Tech 6 also biased the first slice out to a few meters so the player weapon doesn't eat multiple slices.

---

## Memory layout and bandwidth math

An example grid is `16 × 9 × 24 = 3,456` clusters (at `1920 × 1080`, each cluster is `120 × 120` screen pixels; at `32 × 18 × 24 = 13,824` clusters, tiles are `60 × 60`). Look how compact the buffers stay:

| Buffer | Element size | Count (`16 × 9 × 24`) | Total bytes |
| --- | ---: | ---: | ---: |
| `clusterAABBs` (view-space min/max) | 32 B (`vec4` × 2) | 3,456 | **110.6 KB** |
| `clusterGrid` (`offset`, `count`) | 8 B (`u32` × 2) | 3,456 | **27.6 KB** |
| `lightIndices` (compact global list) | 4 B (`u32`) | 3,456 × 64 worst-case | **884.7 KB** |
| `lights` (pos, radius, color, intensity) | 32 B (`vec4` × 2) | 1,024 lights | **32.8 KB** |

Rebuild bounds when the grid, viewport or projection changes, including near and far distances. Camera motion alone only changes the lights’ view-space positions.

---

## WGSL stages

Use separate shader modules. Share the ClusterParams and ClusterAABB declarations between compute stages. Give the fragment helpers the same params uniform and read-only storage bindings for the light data and spans. This example assumes a perspective camera looking down negative Z and standard WebGPU depth.

1. Build view-space cluster AABBs (rebuild when projection or grid changes).
2. Cull point lights against each cluster and compact indices into a global list (run once per frame).
3. Look up the fragment's cluster and evaluate windowed attenuation.

### 1. Build cluster AABBs (compute)

```wgsl
struct ClusterAABB {
    minPoint: vec4f,
    maxPoint: vec4f,
};

struct ClusterParams {
    invProj:    mat4x4f,
    gridSize:   vec3u,  // e.g. (16, 9, 24)
    zNear:      f32,
    screenSize: vec2f,  // pixels
    zFar:       f32,
    _pad:       f32,
};

@group(0) @binding(0) var<uniform> params: ClusterParams;
@group(0) @binding(1) var<storage, read_write> aabbs: array<ClusterAABB>;

fn screenToView(screenXY: vec2f) -> vec3f {
    let ndc = vec4f(
        screenXY / params.screenSize * vec2f(2.0, -2.0) + vec2f(-1.0, 1.0),
        0.0, // near plane in WebGPU/D3D [0, 1] NDC depth
        1.0,
    );
    let view = params.invProj * ndc;
    return view.xyz / view.w;
}

// Intersect a view-space ray from the origin with the plane z = planeZ.
// Right-handed view space looks down -Z, so planeZ is negative.
fn rayToZPlane(rayDir: vec3f, planeZ: f32) -> vec3f {
    return rayDir * (planeZ / rayDir.z);
}

@compute @workgroup_size(1, 1, 1)
fn build_aabbs(@builtin(global_invocation_id) id: vec3u) {
    if (any(id >= params.gridSize)) { return; }

    let tileSize = params.screenSize / vec2f(params.gridSize.xy);
    let minPx = vec2f(id.xy) * tileSize;
    let maxPx = minPx + tileSize;

    // WebGPU/D3D screen origin is top-left; screenToView flips Y for NDC.
    let minView = screenToView(minPx);
    let maxView = screenToView(maxPx);

    let nz = f32(params.gridSize.z);
    let ratio = params.zFar / params.zNear;
    let sliceNear = -params.zNear * pow(ratio, f32(id.z) / nz);
    let sliceFar  = -params.zNear * pow(ratio, f32(id.z + 1u) / nz);

    let p0 = rayToZPlane(minView, sliceNear);
    let p1 = rayToZPlane(minView, sliceFar);
    let p2 = rayToZPlane(maxView, sliceNear);
    let p3 = rayToZPlane(maxView, sliceFar);

    let idx = id.x + id.y * params.gridSize.x + id.z * params.gridSize.x * params.gridSize.y;
    aabbs[idx].minPoint = vec4f(min(min(p0, p1), min(p2, p3)), 0.0);
    aabbs[idx].maxPoint = vec4f(max(max(p0, p1), max(p2, p3)), 0.0);
}
```

### 2. Cull lights into a compact global index list (compute)

```wgsl
struct PointLight {
    posRadius: vec4f,      // xyz = view-space position, w = radius
    colorIntensity: vec4f, // rgb = linear color, w = intensity
};

struct ClusterSpan {
    offset: u32,
    count:  u32,
};

@group(0) @binding(0) var<uniform> params: ClusterParams;
@group(0) @binding(1) var<storage, read> aabbs: array<ClusterAABB>;
@group(0) @binding(2) var<storage, read> lights: array<PointLight>;
@group(0) @binding(3) var<storage, read_write> spans: array<ClusterSpan>;
@group(0) @binding(4) var<storage, read_write> lightIndices: array<u32>;
@group(0) @binding(5) var<storage, read_write> globalCounter: atomic<u32>;
@group(0) @binding(6) var<storage, read_write> overflowCount: atomic<u32>;

const MAX_LIGHTS_PER_CLUSTER: u32 = 64u;

fn sphereIntersectsAABB(center: vec3f, radius: f32, bmin: vec3f, bmax: vec3f) -> bool {
    let closest = clamp(center, bmin, bmax);
    let d = center - closest;
    return dot(d, d) <= radius * radius;
}

@compute @workgroup_size(64, 1, 1)
fn cull_lights(@builtin(global_invocation_id) gid: vec3u) {
    let clusterCount = params.gridSize.x * params.gridSize.y * params.gridSize.z;
    let c = gid.x;
    if (c >= clusterCount) { return; }

    let bmin = aabbs[c].minPoint.xyz;
    let bmax = aabbs[c].maxPoint.xyz;
    let totalLights = arrayLength(&lights);
    let maxIndices = arrayLength(&lightIndices);

    var localList: array<u32, MAX_LIGHTS_PER_CLUSTER>;
    var count: u32 = 0u;
    var overflowed = false;

    for (var i: u32 = 0u; i < totalLights; i++) {
        let l = lights[i];
        if (sphereIntersectsAABB(l.posRadius.xyz, l.posRadius.w, bmin, bmax)) {
            if (count < MAX_LIGHTS_PER_CLUSTER) {
                localList[count] = i;
                count++;
            } else {
                overflowed = true;
            }
        }
    }

    let offset = atomicAdd(&globalCounter, count);
    if (overflowed || offset + count > maxIndices) {
        atomicAdd(&overflowCount, 1u);
        spans[c] = ClusterSpan(0u, 0xffffffffu);
        return;
    }

    for (var j: u32 = 0u; j < count; j++) {
        lightIndices[offset + j] = localList[j];
    }
    spans[c] = ClusterSpan(offset, count);
}
```

For a span with count `0xffffffffu`, skip the index buffer and loop over all local lights. Keep cluster count times the per-cluster cap within the unsigned counter range. Reset `globalCounter` and `overflowCount` to `0` before each dispatch. For high light counts (`> 1,024`), cache lights in `var<workgroup>` batches of 64 so every lane reads each light once from fast shared memory instead of from VRAM.

### 3. Fragment lookup and windowed attenuation

```wgsl
fn clusterIndex(fragCoord: vec2f, viewZPos: f32, sliceScale: f32, sliceBias: f32) -> u32 {
    let tile = vec2u(clamp(
        fragCoord / (params.screenSize / vec2f(params.gridSize.xy)),
        vec2f(0.0),
        vec2f(params.gridSize.xy - vec2u(1u)),
    ));
    let slice = u32(clamp(
        floor(log(max(viewZPos, params.zNear)) * sliceScale + sliceBias),
        0.0,
        f32(params.gridSize.z - 1u),
    ));
    return tile.x
        + tile.y * params.gridSize.x
        + slice * params.gridSize.x * params.gridSize.y;
}

// Smooth window from Karis (SIGGRAPH 2013) so attenuation hits exact zero at radius.
fn pointLightAttenuation(dist: f32, radius: f32) -> f32 {
    let invSq = 1.0 / max(dist * dist, 1e-4);
    let r4 = pow(dist / radius, 4.0);
    let window = pow(clamp(1.0 - r4, 0.0, 1.0), 2.0);
    return invSq * window;
}
```

---

## Concrete failure modes to check

1. **Hard square seams at cluster boundaries.** Pure `1 / d²` never reaches zero. Without the smooth window above, a light clipped out of one cluster pops off abruptly where `1 / d²` is still nonzero.
2. **Overflow truncation hides bright lamps.** When a cluster exceeds `MAX_LIGHTS_PER_CLUSTER` or the global index buffer fills up, a truncated list would drop later lights—often leaving dark rectangular patches where lamps flicker as the camera turns. Always count overflows and show a cluster heatmap debug view.
3. **Lights with unbounded range.** A local light that covers the frustum appears in every cluster. Enforce a finite culling radius on every local light; handle directional lights separately outside the cluster loop.
4. **Wrong view-space Z sign.** With this camera use `-viewPosition.z`. If you skip the minus sign, the clamp before the logarithm maps every visible point to the near plane.
5. **Forgetting transparency in deferred.** Clustered **forward** (Unity URP Forward+, Godot Forward+) shades opaque and transparent geometry with the exact same cluster buffer and preserves hardware MSAA. A deferred renderer still needs a forward pass for transparent surfaces.
6. **False positives on oversized AABBs.** An axis-aligned box around a wide frustum wedge is much larger than the frustum wedge itself. At deep slices or wide FOVs, lights outside the true cluster frustum can still intersect its AABB and inflate cluster counts (typically fixed with conservative bounding-plane tests or splitting tiles).
