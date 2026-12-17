## Why sharp textures shimmer and crawl in the distance

Stand on a high-frequency checkerboard floor and move the camera forward slowly. Without mipmaps, the far floor explodes into flickering static ("texture aliasing" / moiré shimmer).

The cause is **Nyquist undersampling**:
- Close to the camera, 1 screen pixel covers less than 1 texel (magnification).
- Far down the floor, **1 screen pixel covers 20×20 = 400 texels** (minification).
- A standard bilinear sample only reads **4 texels** out of those 400—essentially picking one random black or white square per pixel. Move the camera by half a millimeter and the sample jumps to the neighboring square, flipping the entire pixel from black to white!

To stop aliasing, a pixel covering 400 texels needs the **average** of all 400 texels. Averaging 400 texels inside the fragment shader would kill frame rate—so we pre-average them offline into a **mipmap pyramid**.

---

## The mipmap pyramid and exact memory cost

Each mip level is half the width and half the height of the previous level, down to `1×1`:

```text
Level 0: 1024 × 1024  (1.0000× pixels)
Level 1:  512 ×  512  (0.2500× pixels)
Level 2:  256 ×  256  (0.0625× pixels)
Level 3:  128 ×  128  (0.0156× pixels)
...
Level 10:   1 ×    1

Total memory = 1 + 1/4 + 1/16 + 1/64 + ... = 4/3  (+33.3% memory)
```

Not only does that stop shimmering, **mipmaps usually make rendering FASTER!** When a far-away mesh samples from a `64×64` mip level instead of a `4096×4096` base texture, neighboring screen pixels hit the **exact same GPU texture cache lines** instead of thrashing VRAM across megabytes of unused high-res texels.

---

## How the GPU picks the mip level (`ddx` / `ddy`)

GPUs always execute fragment shaders in **2×2 pixel quads**. That lets the hardware compute exact screen-space UV derivatives (`dFdx(uv)` and `dFdy(uv)`) by simply subtracting neighboring lanes inside the quad:

```glsl
// How hardware computes the mip LOD (simplified isotropic formula)
vec2 texSize = vec2(textureSize(uAlbedo, 0));
vec2 dx = dFdx(vUV) * texSize; // texels spanned across 1 horizontal screen pixel
vec2 dy = dFdy(vUV) * texSize; // texels spanned across 1 vertical screen pixel

float footprint = max(dot(dx, dx), dot(dy, dy));
float lod = 0.5 * log2(max(footprint, 1.0)); // log2(sqrt(footprint))
```

- **Bilinear + nearest mip:** picks `round(lod)` → visible hard seam ("mip pop") across the floor where level 2 switches to level 3.
- **Trilinear (`GL_LINEAR_MIPMAP_LINEAR`):** samples both `floor(lod)` and `ceil(lod)` and blends by `fract(lod)` → smooth transition, 8 texel reads total.

---

## Why trilinear blurs floors — and how anisotropic filtering fixes it

Look at a road or hallway floor at a shallow grazing angle. A square 1×1 screen pixel projects onto the floor as a **long, skinny trapezoid**:

```text
Pixel footprint on a floor viewed at 15°:
  Horizontal span (dx):  2 texels wide
  Vertical span   (dy): 16 texels deep!

Trilinear uses max(dx, dy) = 16 -> picks Mip 4 (16×16 box average) -> blurry horizontally!
Anisotropic 8× uses min(dx, dy) = 2 -> picks Mip 1 (2×2), then takes 8 taps along the 16-texel major axis!
```

| Filter mode | Taps per sample | Shimmering | Floor sharpness at grazing angles |
| --- | --- | --- | --- |
| No mipmaps (bilinear) | 4 | Severe moiré + texture cache thrash | Sharp but noisy |
| Trilinear | 8 | None | Blurry at shallow angles |
| Anisotropic 4×–16× | 4–16 (adaptive, only on oblique pixels!) | None | Crisp all the way to the horizon |

Because hardware anisotropic filtering only takes extra taps when `max(dx, dy) / min(dx, dy) > 1`, flat walls facing the camera cost **nothing extra**. On desktop GPUs, 8×–16× anisotropic filtering is almost free and is one of the highest visual-quality-per-millisecond wins in 3D graphics.

---

## Common failure modes

- **Generating mipmaps in sRGB instead of linear light:** Averaging gamma-encoded `0.0` (black) and `1.0` (white) gives `0.5` in sRGB, which displays at `0.5^2.2 = 21.8%` brightness instead of `50%`! Distant foliage, brick, and metallic patterns turn noticeably darker as they recede. Always decode sRGB → linear, downsample, then re-encode.
- **Normal maps losing roughness at distance (specular aliasing):** Averaging unit normal vectors in mipmaps shortens them toward `(0, 0, 1)`, making bumpy distant surfaces look like smooth plastic mirrors (or sparkle violently). Convert normal variance into increased roughness in lower mip levels (Toksvig / LEAN mapping).
- **Texture atlas bleeding across mip levels:** Downsampling an atlas blends neighboring sprites together at mip 2+. Pad atlas tiles (or switch to `Texture2DArray`, where each slice has its own independent mip chain with zero bleeding).
- **Alpha-cutout foliage vanishing at distance:** Averaging alpha across thin leaves drops distant texels below the `0.5` alpha-test threshold, making trees go bald 30 meters away. Scale alpha coverage per mip level so the fraction of opaque texels matches mip 0.
- **Calling `texture()` inside a divergent branch:** Because `dFdx`/`dFdy` rely on 2×2 quads, sampling inside a non-uniform branch can compute garbage derivatives and pick the wrong mip level (visible as 1-pixel colored outlines). Use `textureGrad()` or compute derivatives outside the branch.
