## Why rasterized edges crawl and shimmer

A 3D triangle edge is a step function—mathematically, it contains **infinite spatial frequencies**. When a GPU rasterizes at 1 sample per pixel, the Nyquist-Shannon sampling theorem says any spatial frequency above `0.5 cycles/pixel` folds back into low-frequency artifacts: staircase "jaggies" on silhouettes, vanishing 1-pixel power lines, and strobing **specular fireflies** on glossy bevels whenever the camera moves by a fraction of a pixel.

Super-sampling (`4× SSAA`) brute-forces the problem by shading 4× as many pixels—multiplying fragment shader ALU, texture bandwidth, and render-target memory by 4× (so a frame limited by pixel work can take up to four times as long). Real-time engines instead choose between three fundamentally different compromises: **MSAA**, **FXAA**, and **TAA**.

---

## MSAA: coverage rate vs shading rate

**Multisample Anti-Aliasing (MSAA)** exploits one observation: geometric edges have sharp step discontinuities, while surface lighting inside a triangle usually varies smoothly.

Hardware decouples **coverage/depth sampling** from **fragment shading**:

- The rasterizer tests `4×` or `8×` subpixel locations per pixel (arranged in a rotated grid like RGSS so near-horizontal and near-vertical edges cross multiple sample lanes) and writes depth/stencil at full subsample resolution.
- The fragment shader runs **only once per pixel** (at pixel center, or at the **centroid** of covered samples to avoid extrapolating UVs outside the triangle), and its single color output is broadcast to every covered subsample of that triangle.
- At the end of the pass, a hardware resolve averages the `N` subsamples into the final pixel.

### Why deferred rendering broke MSAA

In a **forward renderer**, `4× MSAA` adds one `4×` color target and one `4×` depth buffer (~66 MB at 1080p with 4-byte color, ~100 MB with `RGBA16F`) and keeps shading cost near `1×`.

In a **deferred renderer**, you must store the entire **G-buffer** at `4×` subsample resolution before lighting runs:

| Render target (1920×1080, 16 B/px G-buffer + 4 B depth) | `1×` (No MSAA) | `4× MSAA` | `4× MSAA` at 4K (3840×2160) |
| --- | --- | --- | --- |
| G-buffer + Depth VRAM | `41.5 MB` | `165.9 MB` | `663.6 MB` |
| Lighting pass read bandwidth per frame | `41.5 MB` | `165.9 MB` | `663.6 MB` |
| Lighting shader invocations | `2.07 M` | `2.07 M` (interior) + `4×` on edge pixels | `8.29 M` + `4×` on edge pixels |

Worse, deferred lighting runs as a full-screen pass—so it must classify every pixel into "simple" (all 4 subsamples share the same triangle/depth, shade once) vs "complex" (edge pixel, shade 4 times). Even with that stencil/compute mask, **MSAA does nothing at all for shader aliasing**: alpha-tested foliage, thin normal-mapped highlights, and specular fireflies still shimmer violently because the fragment shader still ran only once per pixel.

---

## FXAA: single-pass luma edge search

**Fast Approximate Anti-Aliasing (FXAA)** (Timothy Lottes, NVIDIA) runs as a single full-screen post-process pass on the tone-mapped LDR image—**0 extra G-buffer bytes**, works identically on forward and deferred pipelines, and cost under 1 ms for a 1920×1200 frame on a GTX 480, according to NVIDIA.

Instead of knowing where triangle edges are, FXAA reconstructs edge lines purely from **perceptual luminance** (`luma = dot(rgb, vec3(0.299, 0.587, 0.114))` in sRGB space, often packed into the alpha channel of the tone-mapped buffer):

1. **Local contrast early-out:** Sample the center `M` and its 4 cardinal neighbors (`N, S, E, W`). Compute `range = lumaMax - lumaMin`. If `range < max(0.0312, lumaMax * 0.125)`, the pixel isn't on a visible edge—exit immediately, after only five reads.
2. **Edge orientation:** Sample the 4 diagonal corners (`NW, NE, SW, SE`) and compare horizontal vs vertical second-difference luma gradients to decide if the edge runs horizontally or vertically, and which side (`+step` or `-step`) has the steepest contrast.
3. **Span endpoint search:** Walk outward along the edge in both directions (`pos` and `neg`, up to 8–12 steps) until luma deviates by more than `0.25 * gradient`, locating the true subpixel length of the jagged stair-step.
4. **Subpixel shift:** Compute the fractional offset `pixelOffset = 0.5 - min(distNeg, distPos) / (distNeg + distPos)` and perform **one hardware bilinear texture fetch** shifted perpendicular to the edge by `pixelOffset`.

```glsl
// Core FXAA 3.11 edge-orientation + endpoint-search pass (GLSL 450)
layout(binding = 0) uniform sampler2D uColorLuma; // rgb = sRGB color, a = perceptual luma
layout(location = 0) in vec2 vUV;
layout(location = 0) out vec4 outColor;

void main() {
    vec2 invRes = 1.0 / vec2(textureSize(uColorLuma, 0));
    vec4 cM = texture(uColorLuma, vUV);
    float lM = cM.a;
    float lN = textureOffset(uColorLuma, vUV, ivec2( 0,  1)).a;
    float lS = textureOffset(uColorLuma, vUV, ivec2( 0, -1)).a;
    float lE = textureOffset(uColorLuma, vUV, ivec2( 1,  0)).a;
    float lW = textureOffset(uColorLuma, vUV, ivec2(-1,  0)).a;

    float lMin = min(lM, min(min(lN, lS), min(lE, lW)));
    float lMax = max(lM, max(max(lN, lS), max(lE, lW)));
    float range = lMax - lMin;

    // 1. Contrast early-out: skip flat interior pixels.
    if (range < max(0.0312, lMax * 0.125)) {
        outColor = vec4(cM.rgb, 1.0);
        return;
    }

    float lNW = textureOffset(uColorLuma, vUV, ivec2(-1,  1)).a;
    float lNE = textureOffset(uColorLuma, vUV, ivec2( 1,  1)).a;
    float lSW = textureOffset(uColorLuma, vUV, ivec2(-1, -1)).a;
    float lSE = textureOffset(uColorLuma, vUV, ivec2( 1, -1)).a;

    // 2. Determine horizontal vs vertical edge orientation.
    float edgeH = abs(lNW - 2.0 * lN + lNE) + 2.0 * abs(lW - 2.0 * lM + lE) + abs(lSW - 2.0 * lS + lSE);
    float edgeV = abs(lNW - 2.0 * lW + lSW) + 2.0 * abs(lN - 2.0 * lM + lS) + abs(lNE - 2.0 * lE + lSE);
    bool isHorizontal = (edgeH >= edgeV);

    float lNeg = isHorizontal ? lS : lW;
    float lPos = isHorizontal ? lN : lE;
    float gradNeg = abs(lNeg - lM);
    float gradPos = abs(lPos - lM);
    bool steepNeg = (gradNeg >= gradPos);

    float stepLen = isHorizontal ? invRes.y : invRes.x;
    if (steepNeg) stepLen = -stepLen;

    float lEdgeAvg = 0.5 * (lM + (steepNeg ? lNeg : lPos));
    float gradScaled = 0.25 * max(gradNeg, gradPos);

    // Move half a pixel onto the edge boundary, then search along the tangent.
    vec2 edgeUV = vUV;
    vec2 tangent = isHorizontal ? vec2(invRes.x, 0.0) : vec2(0.0, invRes.y);
    if (isHorizontal) edgeUV.y += stepLen * 0.5;
    else              edgeUV.x += stepLen * 0.5;

    vec2 uvNeg = edgeUV - tangent;
    vec2 uvPos = edgeUV + tangent;
    float endNeg = 0.0, endPos = 0.0;
    bool doneNeg = false, donePos = false;

    for (int i = 0; i < 8; ++i) {
        if (!doneNeg) endNeg = texture(uColorLuma, uvNeg).a - lEdgeAvg;
        if (!donePos) endPos = texture(uColorLuma, uvPos).a - lEdgeAvg;
        doneNeg = doneNeg || (abs(endNeg) >= gradScaled);
        donePos = donePos || (abs(endPos) >= gradScaled);
        if (doneNeg && donePos) break;
        if (!doneNeg) uvNeg -= tangent;
        if (!donePos) uvPos += tangent;
    }

    float distNeg = isHorizontal ? (vUV.x - uvNeg.x) : (vUV.y - uvNeg.y);
    float distPos = isHorizontal ? (uvPos.x - vUV.x) : (uvPos.y - vUV.y);
    bool closerNeg = (distNeg < distPos);
    bool goodSpan = ((closerNeg ? endNeg : endPos) < 0.0) != ((lM - lEdgeAvg) < 0.0);

    float edgeOffset = goodSpan ? (0.5 - min(distNeg, distPos) / (distNeg + distPos)) : 0.0;

    // Combine with subtle subpixel aliasing blend.
    float lAvg = (2.0 * (lN + lS + lE + lW) + (lNW + lNE + lSW + lSE)) / 12.0;
    float subpix = clamp(abs(lAvg - lM) / range, 0.0, 1.0);
    subpix = smoothstep(0.0, 1.0, subpix);
    float finalOffset = max(edgeOffset, subpix * subpix * 0.75);

    vec2 finalUV = vUV;
    if (isHorizontal) finalUV.y += finalOffset * stepLen;
    else              finalUV.x += finalOffset * stepLen;

    outColor = vec4(texture(uColorLuma, finalUV).rgb, 1.0);
}
```

FXAA's hard ceiling is information theory: if a thin wire missed the pixel center during rasterization, FXAA cannot invent pixels that were never sampled. It also softens crisp high-contrast textures and cannot stop temporal shimmer when the camera moves.

---

## TAA: amortizing supersampling across frames

**Temporal Anti-Aliasing (TAA)** distributes `8×` or `16×` supersampling across consecutive frames, solving **geometric edges, alpha-tested foliage, and specular shading aliasing simultaneously** at `1×` G-buffer memory (plus a 4-byte history color buffer and one `RG16F` velocity buffer ≈ `17 MB` at 1080p, or `25 MB` with `RGBA16F` history).

Every production TAA pipeline has five non-negotiable stages:

```text
Frame N (jittered projection)
   │
   ├──► Render G-buffer + Lighting + Motion Vectors (unjittered currNDC - prevNDC)
   │
   └──► TAA Resolve Pass:
          1. Closest-depth 3×3 velocity dilation (keeps silhouette edges crisp)
          2. Reproject prevUV = currUV - velocity
          3. 5-tap Catmull-Rom history fetch (prevents bilinear blur buildup)
          4. 3×3 YCoCg variance clipping (clamps stale/occluded history -> kills ghosting)
          5. Tone-mapped (Karis) blend: lerp(historyClipped, current, alpha ≈ 0.05..0.10)
```

### 1. Halton(2, 3) subpixel jitter

Each frame shifts the projection matrix by a subpixel offset in `[-0.5, +0.5]` pixels using the low-discrepancy **Halton(2, 3)** sequence (cycle length 8 or 16). Unlike random white noise, Halton points pack uniformly across the pixel footprint without clumping:

```cpp
float halton(uint32_t index, uint32_t base) {
    float f = 1.0f;
    float r = 0.0f;
    while (index > 0) {
        f /= static_cast<float>(base);
        r += f * static_cast<float>(index % base);
        index /= base;
    }
    return r;
}

// Apply to column-major projection matrix P (indices 8, 9 = col 2, rows 0..1):
void applyTAAJitter(float P[16], uint32_t frameIdx, uint32_t width, uint32_t height,
                    float& outJitterX, float& outJitterY) {
    uint32_t sampleIdx = (frameIdx % 16) + 1; // 1-based so sample 0 isn't (0, 0)
    float jx = halton(sampleIdx, 2) - 0.5f;   // [-0.5, +0.5] pixels
    float jy = halton(sampleIdx, 3) - 0.5f;
    outJitterX = jx * (2.0f / static_cast<float>(width));   // NDC offset
    outJitterY = jy * (2.0f / static_cast<float>(height));
    P[8] += outJitterX;
    P[9] += outJitterY;
}
```

Apply a negative texture mip bias (`-0.5` to `-1.0`, or `-log2(upscaleFactor)`) during G-buffer sampling so TAA converges to crisp detail rather than smeared trilinear mip levels.

### 2. Velocity reprojection and closest-depth dilation

For every pixel, compute screen-space motion vectors using **unjittered** current and previous clip positions (`vel = currNDC.xy - prevNDC.xy`, scaled to UV space). Dynamic/skinned meshes must transform vertices by both `currBoneMat` and `prevBoneMat`.

A subtle bug occurs on moving silhouettes: the foreground object moves rapidly, while the background pixel right next to its anti-aliased edge has zero velocity. Sampling velocity at the pixel center drags background history onto the moving edge, leaving a smeared halo. The fix is **closest-depth velocity dilation**: inspect the 3×3 depth neighborhood, find the pixel closest to the camera (maximum depth in Reverse-Z!), and read its velocity vector.

### 3. YCoCg variance clipping and disocclusion rejection

When a moving character uncovers a background wall (**disocclusion**), the reprojected history pixel holds the character's color, not the wall's. Naively blending `90% history + 10% current` drags a dark ghost trail behind every moving object for 20 frames.

Classic TAA clamped history to the RGB min/max bounding box of the current 3×3 neighborhood, but RGB boxes are loose (huge empty corners around diagonal color edges) and still leak ghosts. **YCoCg variance clipping** (Marco Salvi, GDC 2016) transforms the 3×3 neighborhood into luminance-chroma `YCoCg` space, computes the mean `mu` and standard deviation `sigma`, forms the tighter box `[mu - gamma * sigma, mu + gamma * sigma]` (`gamma ≈ 1.0` to `1.25`), and **clips** the history color along the line segment toward `mu` instead of clamping to box corners.

```glsl
// Production TAA Resolve Shader (GLSL 450, Reverse-Z depth, HDR linear input)
layout(binding = 0) uniform sampler2D uCurrentColor;
layout(binding = 1) uniform sampler2D uHistoryColor;
layout(binding = 2) uniform sampler2D uVelocity; // UV delta: currUV - prevUV
layout(binding = 3) uniform sampler2D uDepth;    // Reverse-Z: 1 = near, 0 = far

layout(location = 0) in vec2 vUV;
layout(location = 0) out vec4 outColor;

vec3 rgbToYCoCg(vec3 c) {
    return vec3(
         0.25 * c.r + 0.5 * c.g + 0.25 * c.b,
         0.5  * c.r             - 0.5  * c.b,
        -0.25 * c.r + 0.5 * c.g - 0.25 * c.b
    );
}

vec3 yCoCgToRgb(vec3 y) {
    float tmp = y.x - y.z;
    return max(vec3(tmp + y.y, y.x + y.z, tmp - y.y), vec3(0.0));
}

// Reversible tone curve on the brightest channel keeps specular fireflies from dominating.
vec3 tonemap(vec3 c)    { return c / (1.0 + max(c.r, max(c.g, c.b))); }
vec3 invTonemap(vec3 c) { return c / max(1.0 - max(c.r, max(c.g, c.b)), 1e-4); }

// 5-tap optimized Catmull-Rom filter (avoids blurry bilinear history accumulation).
vec3 sampleHistoryCatmullRom(sampler2D tex, vec2 uv, vec2 texSize) {
    vec2 pos = uv * texSize;
    vec2 center = floor(pos - 0.5) + 0.5;
    vec2 f = pos - center;
    vec2 f2 = f * f;
    vec2 f3 = f2 * f;

    vec2 w0 = f2 - 0.5 * (f3 + f);
    vec2 w1 = 1.5 * f3 - 2.5 * f2 + 1.0;
    vec2 w3 = 0.5 * (f3 - f2);
    vec2 w2 = 1.0 - w0 - w1 - w3;

    vec2 w12 = w1 + w2;
    vec2 tc0  = (center - 1.0) / texSize;
    vec2 tc12 = (center + w2 / w12) / texSize;
    vec2 tc3  = (center + 2.0) / texSize;

    vec3 sum = vec3(0.0);
    sum += texture(tex, vec2(tc12.x, tc0.y )).rgb * (w12.x * w0.y );
    sum += texture(tex, vec2(tc0.x,  tc12.y)).rgb * (w0.x  * w12.y);
    sum += texture(tex, vec2(tc12.x, tc12.y)).rgb * (w12.x * w12.y);
    sum += texture(tex, vec2(tc3.x,  tc12.y)).rgb * (w3.x  * w12.y);
    sum += texture(tex, vec2(tc12.x, tc3.y )).rgb * (w12.x * w3.y );
    float weightSum = (w12.x * w0.y) + (w0.x * w12.y) + (w12.x * w12.y)
                    + (w3.x * w12.y) + (w12.x * w3.y);
    return max(sum / weightSum, vec3(0.0));
}

// Clip history toward box center rather than clamping to box corners.
vec3 clipAABB(vec3 boxMin, vec3 boxMax, vec3 center, vec3 history) {
    vec3 dir = history - center;
    vec3 halfExt = max(0.5 * (boxMax - boxMin), vec3(1e-5));
    vec3 unit = abs(dir / halfExt);
    float maxComp = max(unit.x, max(unit.y, unit.z));
    return (maxComp > 1.0) ? (center + dir / maxComp) : history;
}

void main() {
    vec2 texSize = vec2(textureSize(uCurrentColor, 0));
    vec2 invSize = 1.0 / texSize;

    // 1. Closest-depth 3x3 velocity dilation + YCoCg first/second moments.
    float bestDepth = -1.0; // Reverse-Z: largest depth is closest
    ivec2 bestOffset = ivec2(0);
    vec3 m1 = vec3(0.0);
    vec3 m2 = vec3(0.0);
    vec3 currCenter = vec3(0.0);

    for (int y = -1; y <= 1; ++y) {
        for (int x = -1; x <= 1; ++x) {
            vec2 sampleUV = vUV + vec2(x, y) * invSize;
            float d = texture(uDepth, sampleUV).r;
            if (d > bestDepth) {
                bestDepth = d;
                bestOffset = ivec2(x, y);
            }
            vec3 c = tonemap(texture(uCurrentColor, sampleUV).rgb);
            vec3 ycocg = rgbToYCoCg(c);
            m1 += ycocg;
            m2 += ycocg * ycocg;
            if (x == 0 && y == 0) currCenter = c;
        }
    }

    vec2 velocity = texture(uVelocity, vUV + vec2(bestOffset) * invSize).rg;
    vec2 prevUV = vUV - velocity;

    // 2. Reject out-of-bounds reprojection (newly revealed screen edge).
    if (any(lessThan(prevUV, vec2(0.0))) || any(greaterThan(prevUV, vec2(1.0)))) {
        outColor = vec4(invTonemap(currCenter), 1.0);
        return;
    }

    // 3. Variance clipping box in YCoCg space (gamma = 1.0..1.25 tunes ghosting vs flicker).
    vec3 mu = m1 / 9.0;
    vec3 sigma = sqrt(max(m2 / 9.0 - mu * mu, vec3(0.0)));
    float gamma = 1.15;
    vec3 boxMin = mu - gamma * sigma;
    vec3 boxMax = mu + gamma * sigma;

    vec3 histRGB = tonemap(sampleHistoryCatmullRom(uHistoryColor, prevUV, texSize));
    vec3 histYCoCg = rgbToYCoCg(histRGB);
    vec3 clippedHistory = yCoCgToRgb(clipAABB(boxMin, boxMax, mu, histYCoCg));

    // 4. Fixed blend. Raise the weight for reactive pixels and set it to 1.0 on a camera cut.
    float blendAlpha = 0.08;
    vec3 resolved = mix(clippedHistory, currCenter, blendAlpha);
    outColor = vec4(invTonemap(resolved), 1.0);
}
```

### The ghosting vs shimmer trade-off

| Tuning parameter | Raising it | Lowering it |
| --- | --- | --- |
| Variance box `gamma` (`0.75` to `1.5`) | More stable subpixel lines, fewer flickers | Less ghosting on disocclusions, slightly more shimmer |
| Blend factor `alpha` (`0.05` to `0.20`) | Faster response, minimal ghosting | Smoother static edges, slower convergence after cuts |
| Reactive mask (particles, scrolling textures, translucent glass) | Forces high `alpha` (`0.5–1.0`) so un-tracked effects never leave ghost trails | Leaves smeared trails behind sparks and animated UV screens |

---

## Choosing the right AA method

| Technique | Extra VRAM (1080p) | Published cost | Fixes Geometry | Fixes Specular / Shaders | Primary Trade-off |
| --- | --- | --- | --- | --- | --- |
| `4× MSAA` (Forward) | `~66 MB` | `8×` averaged `5.4 ms` on a GTX 470 | Excellent | No | Breaks down in deferred pipelines; misses shader aliasing |
| `FXAA` | `0 MB` | under `1 ms` at 1920×1200 on a GTX 480 | Good | No | Softens fine textures; temporal crawl remains |
| `TAA` | `~17 MB` | measure it in your frame | Excellent | Excellent | Requires accurate motion vectors; ghosting/blur risk |

The MSAA figure comes from the SMAA paper and the FXAA figure from NVIDIA's whitepaper. Both cards are old, so read them as proportions and time your own pass.

---

## Common failure modes

- **Computing velocity from jittered projection matrices:** Leaving frame jitter inside `currClip - prevClip` injects a fake subpixel oscillation into the velocity buffer, causing the entire static world to wobble and blur. Always compute velocity from **unjittered** matrices.
- **Bilinear history sampling without Catmull-Rom:** Re-sampling history with plain bilinear filtering every frame blurs the image exponentially on subpixel camera pans (even a slow 0.2 px/frame drift turns sharp brickwork into Vaseline).
- **Missing camera-cut history reset:** Teleporting the camera between scenes without setting `blendAlpha = 1.0` for 1 frame flashes a smeared ghost of the previous room across the screen.
- **Un-tracked vertex animation:** Wind-swaying grass or scrolling UV billboards that don't output per-vertex motion vectors (or a reactive mask) smear into ugly ghost streaks under TAA.
