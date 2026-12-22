## Why treating PBR textures like raw colors turns plastic into glowing chalk

Most broken PBR shaders have perfect Cook-Torrance math — and completely wrong texture pipelines.

Take a single forgotten flag: uploading a **Roughness** texture as `sRGB` instead of `Linear` (`UNORM`). Suppose an artist paints a matte painted wall with roughness `0.50` (`128/255`). When the GPU hardware samples an `sRGB` texture, it automatically applies `x^2.2`:

- Sampled roughness becomes `0.50^2.2 ≈ 0.217` instead of `0.50`!
- Because the GGX microfacet distribution squares roughness (`α = roughness²`), `α` collapses from `0.25` to **`0.047`** — a **`5.3×` narrower, `28×` brighter specular spike**! Every matte brick and fabric in the game suddenly looks like wet shrink-wrapped plastic.

The exact inverse ruins lighting when you forget `sRGB` on **Albedo/BaseColor** (or skip tone mapping at the end): dark charcoal (`sRGB 50/255 ≈ 0.03` linear reflectance) is read as `0.20` linear reflectance — reflecting **6× too much light** and washing out every shadow in the scene. And storing uncompressed `2048 × 2048` `RGBA8` maps individually wastes **`80 MB` of VRAM per material** (5 maps × 16 MB) when GPU compression and channel packing shrink it to **`10 MB`**.

---

## The physical & pipeline mental model: color spaces, packing, and microfacets

Every PBR map feeds one physical term in the energy-conserving **Cook-Torrance BRDF** (`f = k_d · albedo / π + (D · F · G) / (4 · N·V · N·L)`):

```text
  Disk Texture           GPU Format    Color Space     Shader Role
  ─────────────────────────────────────────────────────────────────────────────
  BaseColor (RGB)    ──► BC7_SRGB      sRGB -> Linear  Diffuse albedo (dielectric)
                                                       OR specular F0 tint (metal!)
  ORM (R=AO,G=R,B=M) ──► BC1 / BC7     STRICT LINEAR   1 fetch -> 3 physical scalars
  Normal (RG only!)  ──► BC5_UNORM     STRICT LINEAR   Reconstruct Z = sqrt(1 - x² - y²)
                                                             │
                                                             ▼
  [Linear HDR Lighting] ──► (Energy-Conserving BRDF) ──► [ACES / AgX Tone Map] ──► sRGB Display
```

| Map | Color Space | Physical Value Range | Best GPU Format | Common Artist / Pipeline Mistake |
| --- | --- | --- | --- | --- |
| **BaseColor** | **sRGB** | Dielectrics `0.02–0.87` linear (`sRGB 40–240`); Metals `0.50–0.98` | `BC7_SRGB` (1 B/px) | Painting `0.0` black or `1.0` snow; baking shadows into albedo |
| **Metallic** | **Linear** | Binary (`0.0` dielectric or `1.0` raw metal); avoid `0.2–0.8` | Packed in ORM `B` | Mid-grey metallic makes plastic look like muddy dark chrome |
| **Roughness** | **Linear** | `0.045–1.0` (never exact `0.0`!) | Packed in ORM `G` | Marking as sRGB; `roughness = 0.0` causes `0/0` GGX NaNs |
| **Normal** | **Linear** | Tangent XY `[-1, 1]`, `Z > 0` | `BC5_UNORM` (1 B/px) | Mixing DirectX (`-Y` green) and OpenGL (`+Y` green) conventions |
| **AO** | **Linear** | `[0.0, 1.0]` cavity occlusion | Packed in ORM `R` | Multiplying direct sun light by AO (AO applies ONLY to ambient/IBL!) |

Notice how **Metallic** works physically: pure dielectrics (wood, stone, skin, paint) reflect roughly **`4%` (`F0 = 0.04`)** of incoming light specularly with zero color tint, and scatter the rest diffusely (`BaseColor`). Conductors (gold, copper, steel) absorb all refracted light (**diffuse = `0.0`**) and tint their specular reflection (`F0 = BaseColor`). One line expresses both: `F0 = mix(vec3(0.04), baseColor, metallic)` and `kD = (1.0 - F) * (1.0 - metallic)`.

---

## Complete GLSL Metallic-Roughness PBR + BC5 Normal + Specular AA

This Vulkan/OpenGL GLSL 4.50 fragment shader reads packed ORM + 2-channel BC5 normal maps, applies **Kaplanyan/Hill normal-variance roughness filtering** (preventing shimmering highlights on distant edges), and uses the **height-correlated Smith GGX Visibility** form (which algebraically cancels `4 · N·V · N·L` to avoid divide-by-zero instability).

```glsl
#version 450

layout(binding = 0) uniform sampler2D texBaseColor; // VK_FORMAT_BC7_SRGB_BLOCK (hardware linearizes!)
layout(binding = 1) uniform sampler2D texORM;       // VK_FORMAT_BC7_UNORM_BLOCK (R=AO, G=Rough, B=Metal)
layout(binding = 2) uniform sampler2D texNormalXY;  // VK_FORMAT_BC5_UNORM_BLOCK (2-channel XY only)

const float PI = 3.14159265359;

// Reconstruct unit tangent-space normal from 2-channel BC5 map and transform by MikkTSpace TBN.
vec3 decodeWorldNormal(vec2 uv, vec3 geomN, vec4 geomT) {
    vec2 xy = texture(texNormalXY, uv).rg * 2.0 - 1.0;
    // Flip xy.y here ONLY if your normal map was authored for DirectX (-Y) on an OpenGL (+Y) pipeline.
    float z = sqrt(max(1.0 - dot(xy, xy), 0.0));
    vec3 nTS = vec3(xy, z);

    vec3 N = normalize(geomN);
    vec3 T = normalize(geomT.xyz - N * dot(geomT.xyz, N)); // Gram-Schmidt re-orthogonalize
    vec3 B = cross(N, T) * geomT.w;                        // geomT.w = handedness (+1 or -1)
    return normalize(T * nTS.x + B * nTS.y + N * nTS.z);
}

// Geometric Specular Anti-Aliasing (Vlachos / Kaplanyan): widens roughness on sub-pixel curves
// using screen-space normal derivatives to stop shimmering specular sparkles in motion.
float filterRoughnessAA(vec3 worldNormal, float perceptualRoughness) {
    vec3 dndu = dFdx(worldNormal);
    vec3 dndv = dFdy(worldNormal);
    float variance = 0.25 * (dot(dndu, dndu) + dot(dndv, dndv));
    float kernelRoughness2 = min(2.0 * variance, 0.18);
    float alpha = perceptualRoughness * perceptualRoughness;
    float filteredAlpha2 = clamp(alpha * alpha + kernelRoughness2, 4.1e-6, 1.0); // 0.045^4
    return sqrt(sqrt(filteredAlpha2));
}

// Trowbridge-Reitz GGX Normal Distribution Function (D).
float distributionGGX(float NoH, float alpha) {
    float a2 = alpha * alpha;
    float denom = NoH * NoH * (a2 - 1.0) + 1.0;
    return a2 / (PI * denom * denom);
}

// Height-Correlated Smith GGX Visibility term V = G / (4 * NoV * NoL).
// Canceling 4*NoV*NoL eliminates grazing-angle NaN spikes!
float visibilitySmithGGXCorrelated(float NoV, float NoL, float alpha) {
    float a2 = alpha * alpha;
    float lambdaV = NoL * sqrt(NoV * NoV * (1.0 - a2) + a2);
    float lambdaL = NoV * sqrt(NoL * NoL * (1.0 - a2) + a2);
    return 0.5 / max(lambdaV + lambdaL, 1e-5);
}

// Schlick Fresnel approximation.
vec3 fresnelSchlick(float VoH, vec3 F0) {
    float f = pow(clamp(1.0 - VoH, 0.0, 1.0), 5.0);
    return F0 + (1.0 - F0) * f;
}

vec3 evaluateDirectPBR(vec2 uv, vec3 geomN, vec4 geomT,
                       vec3 V, vec3 L, vec3 lightRadiance, vec3 ambientIrradiance) {
    vec3  baseColor = texture(texBaseColor, uv).rgb; // Already linear thanks to *_SRGB format!
    vec3  orm       = texture(texORM, uv).rgb;
    float ao        = orm.r;
    float roughRaw  = max(orm.g, 0.045);             // Floor for 32-bit math. Use 0.089 in half precision.
    float metallic  = orm.b;

    vec3 N = decodeWorldNormal(uv, geomN, geomT);
    float roughness = filterRoughnessAA(N, roughRaw);
    float alpha     = roughness * roughness;

    vec3 H = normalize(V + L);
    float NoV = max(dot(N, V), 1e-4);
    float NoL = clamp(dot(N, L), 0.0, 1.0);
    float NoH = clamp(dot(N, H), 0.0, 1.0);
    float VoH = clamp(dot(V, H), 0.0, 1.0);

    vec3 F0 = mix(vec3(0.04), baseColor, metallic);
    float D = distributionGGX(NoH, alpha);
    float Gv = visibilitySmithGGXCorrelated(NoV, NoL, alpha);
    vec3  F = fresnelSchlick(VoH, F0);

    vec3 specular = (D * Gv) * F;
    vec3 kD = (vec3(1.0) - F) * (1.0 - metallic);
    vec3 diffuse  = kD * (baseColor / PI);

    // Direct light NEVER multiplies by AO; ambient/IBL DOES multiply by AO.
    vec3 direct  = (diffuse + specular) * lightRadiance * NoL;
    // ambientIrradiance is already divided by PI, as most irradiance maps store it.
    // Add the environment reflection here too, or metal stays black away from the lights.
    vec3 ambient = kD * baseColor * ambientIrradiance * ao;
    return direct + ambient;
}
```

> [!IMPORTANT] Why the shader clamps roughness
> On GPUs that run the shader in half precision (`float16`), the smallest positive normal FP16 value is `6.1 × 10⁻⁵`. Since GGX evaluates `α² = roughness⁴`, a roughness of `0.02` gives `α² = 1.6 × 10⁻⁷`, which flushes straight to `0.0` in FP16 — turning `D = 0 / 0 = NaN` and exploding into giant black squares during bloom! Clamping `roughness >= 0.045` keeps `α² ≈ 4.1 × 10⁻⁶` safe in FP32 and `roughness >= 0.089` safe in pure FP16.

---

## Real VRAM, texture bandwidth, and mipmap math

Compare an amateur 5-texture RGBA8 material (`2048 × 2048` with full mipchain `× 1.33`) against a packed BCn production material:

| Layout | Texture fetches / pixel | VRAM per `2K` material | Bandwidth @ 4K (8.3M px) |
| --- | --- | --- | --- |
| 5 × Uncompressed `RGBA8` | `5` fetches (`20 B/px`) | `~106.7 MB` | `~166 MB` per fullscreen pass |
| 3 × Packed (`BC7` + `BC5` + `BC1` ORM) | `3` fetches (`2.5 B/px`) | **`~13.3 MB` (`8×` smaller!)** | **`~20.7 MB`** (`8×` less L2 traffic!) |

Packing **AO into `R`**, **Roughness into `G`**, and **Metallic into `B`** is not arbitrary: in `BC1` (5:6:5 RGB), the **Green channel gets 6 bits** instead of 5 , and roughness usually has the finest gradients of the three.

---

## Common failure modes and when NOT to use Metallic-Roughness PBR

- **DirectX vs. OpenGL normal-map Y-flip:** Substance/Unreal default to DirectX (`-Y` green channel); Blender/Godot/glTF default to OpenGL (`+Y` green channel). Getting this backwards makes rivets look sunken and scratches look raised under overhead lights — always test with a simple overhead directional light on a hemisphere normal map.
- **Mipmap bleeding across metal/dielectric seams:** When a metallic buckle sits next to dark leather in the same texture, bilinear filtering and mipmaps blend `metallic = 0.0` and `1.0` into `0.5` along the seam, creating a dark greasy halo. Increase UV island padding (`>= 8–16 px` at 2K) or use slightly higher roughness along transition edges.
- **Uncompressed normal maps in `BC1`:** `BC1` quantizes RGB into a 1D line per 4×4 block, correlating X, Y, and Z and creating blocky stair-step specular highlights on curved metal. Always store normals in **`BC5`** (independent 8-bit endpoints for X and Y) and reconstruct `Z` in the shader.
- **When NOT to use full Cook-Torrance PBR:** For cel-shaded anime/NPR art styles, unlit UI/VFX, or low-end mobile 2D games where fillrate and battery dominate, evaluating GGX + 3 texture maps + TBN per pixel wastes GPU cycles fighting the artistic look you actually want.
