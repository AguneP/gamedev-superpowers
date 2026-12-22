## The core scaling problem: pixels × lights

Shade a 1920×1080 screen (~2.07 million pixels) with 200 dynamic point lights.

- **Naive Forward shading** evaluates every light for every pixel of every mesh: `2.07M × 200 ≈ 415 million` light evaluations per frame (even worse with overdraw). Most of those 200 lights are 80 meters away and contribute literally `0.0` to that pixel.
- You have three ways to break the `O(pixels × lights)` bottleneck: **Deferred**, **Tiled Forward (Forward+)**, and **Clustered**.

---

## Deferred vs Forward+ vs Clustered: the bandwidth math

### 1. Deferred Shading
Split rendering into two passes:
1. **Geometry pass:** Rasterize every opaque mesh once and write its surface properties into a fat **G-Buffer** (typically 3–4 render targets: albedo, normal, roughness/metallic, emissive + depth).
2. **Lighting pass:** Draw each light's bounding sphere/cone as geometry; only pixels inside the light's radius read the G-Buffer and accumulate lighting.

**The trade-off is memory bandwidth and material flexibility:**
At 1920×1080, a 24-byte-per-pixel G-Buffer is `~50 MB` written in the geometry pass and read back in the lighting pass (at 4K, `~200 MB` per pass). On mobile tile-based GPUs this can be kept in on-chip tile memory, but on desktop GPUs it is real VRAM traffic. Worse:
- **Transparency cannot use the G-Buffer** (a pixel only holds one surface depth/normal), forcing a separate forward pass anyway.
- **Hardware MSAA explodes G-Buffer size** (four samples per pixel can quadruple raw sample storage, though compression and caching affect traffic), which is why deferred engines rely on TAA.

### 2. Tiled Shading (Forward+ / Tiled Deferred)
Cut the screen into 2D tiles (typically `16×16` pixels → `120 × 68 = 8,160` tiles at 1080p):
1. **Depth pre-pass:** Render opaque depth only (fast, no shading).
2. **Tile culling (compute shader):** One workgroup per tile finds `minDepth` and `maxDepth` of its 256 pixels, builds a tight 3D frustum for that tile, tests all scene lights against it, and writes a short list of light indices into a tile buffer.
3. **Shading pass:** Each pixel looks up its tile `(floor(gl_FragCoord.xy / 16.0))` and loops **only** over that tile's light list.

**The catch: depth discontinuities.** If a tile contains both a foreground gun barrel (0.5 m) and the distant sky (500 m), `minDepth..maxDepth` spans the entire level—so every light along that 500 m hallway falls into that tile's list.

### 3. Clustered Shading (the modern default)
Extend 2D tiles into 3D **froxels** (frustum-aligned voxels) by slicing depth exponentially (logarithmic Z), so near clusters are thin and far clusters are deep:

```text
Logarithmic slices for positive view depth z, with 0 < zNear < zFar:
slice = clamp(floor(log(max(z, zNear) / zNear) / log(zFar / zNear) * numSlices), 0, numSlices - 1)

Example (DOOM 2016): 16 × 8 × 24 = 3,072 clusters
  - No depth pre-pass required just to cull lights!
  - Works identically for opaque AND transparent geometry!
  - Depth discontinuities no longer poison the whole tile!
```

| Method | Light checks/pixel | G-Buffer RAM | MSAA | Transparents | Main weakness |
| --- | --- | --- | --- | --- | --- |
| Naive Forward | $N$ (all lights) | None | Native | Native | Work grows with every light |
| Deferred | Overlapping lights | High (16–32 B/px) | Painful | Needs forward pass | Bandwidth, material count, MSAA |
| Tiled Forward (Forward+) | Tile list | None (depth pre-pass) | Native | Needs depth-blind fallback | Depth discontinuities inflate tile lists |
| Clustered | Froxel list | None (optional G-Buf) | Native | **Native** | Froxel list memory + compute pass |

---

## Tiled shading functions (GLSL)

This fragment shader reads lists built earlier. Store the full hit count but only write indices that fit. The shader uses all lights on overflow.

```glsl
struct Light {
    vec4 posRadius; // xyz = world/view pos, w = radius
    vec4 colorInt;  // rgb = color,          w = intensity
};

layout(std430, binding = 0) readonly buffer Lights      { Light lights[]; };
layout(std430, binding = 1) readonly buffer TileCounts  { uint  tileCount[]; };
layout(std430, binding = 2) readonly buffer TileIndices { uint  tileLightIdx[]; };

uniform uint uTileCols;
uniform uint uMaxLightsPerTile;
uniform uint uTotalLights;

vec3 evalPointLight(Light L, vec3 P, vec3 N, vec3 albedo) {
    vec3 toL = L.posRadius.xyz - P;
    float d2 = dot(toL, toL);
    float r  = L.posRadius.w;
    if (d2 == 0.0 || d2 >= r * r) return vec3(0.0);

    float d = sqrt(d2);
    float ndotl = max(dot(N, toL / d), 0.0);
    // Smooth windowing attenuation (Karis / UE4) reaches exact 0 at r
    float ratio = d / r;
    float win = clamp(1.0 - ratio * ratio * ratio * ratio, 0.0, 1.0);
    float atten = (win * win) / (d2 + 1.0);
    return albedo * L.colorInt.rgb * L.colorInt.w * ndotl * atten;
}

vec3 shadeTiled(vec3 P, vec3 N, vec3 albedo) {
    uvec2 tile = uvec2(gl_FragCoord.xy) / 16u;
    uint tileId = tile.y * uTileCols + tile.x;
    uint count  = tileCount[tileId];
    bool overflow = count > uMaxLightsPerTile;
    if (overflow) count = uTotalLights;
    uint base   = tileId * uMaxLightsPerTile;

    vec3 sum = vec3(0.0);
    for (uint i = 0u; i < count; ++i) {
        uint idx = overflow ? i : tileLightIdx[base + i];
        sum += evalPointLight(lights[idx], P, N, albedo);
    }
    return sum;
}
```

> [!IMPORTANT] Always force light attenuation to hit exact zero at `radius`
> Pure inverse-square (`1 / d²`) never reaches zero. If a light's contribution is still 2% at its culling sphere boundary, you will see hard circular pop-in borders along tile edges. Multiply by a smooth window like `saturate(1 - (d/r)^4)^2`.

---

## Common failure modes

- **Fixed per-tile cap too small:** If `uMaxLightsPerTile = 32` and a bright particle explosion spawns 60 lights in one room, extra lights silently vanish and flicker as the camera pans. Use an offset+count indirection list or the fallback above and record overflow.
- **Scalarization / wave divergence in clustered loops:** Lanes can read different indices at the same iteration. Shorter lists leave lanes idle while longer lists finish. Broadcasting a single index across lanes with different lists would shade some pixels with the wrong light.
- **Forgetting transparents in Deferred:** Transparent water, glass, and particles cannot write into the G-Buffer; if you only build a deferred light pipeline, every transparent surface ends up unlit or missing dynamic lights.
- **No heatmap debug view:** Never tune tile size or cluster counts blind. Always build a shader overlay that colors each tile by `count / maxLights` so you spot depth-discontinuity hot spots immediately.
