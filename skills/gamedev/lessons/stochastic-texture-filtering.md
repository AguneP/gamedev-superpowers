# Stochastic texture filtering

Also called: stochastic texture filtering, filtering after shading, filter importance sampling, spatiotemporal blue noise, minification, magnification, temporal accumulation.

Read one texel, shade it, and let the frames average the result. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/stochastic-texture-filtering/

## Symptoms

- grain or sparkle on textured surfaces that was not there with ordinary sampling
- glints and surface detail disappear on distant normal-mapped surfaces
- material decompression in the shader costs several samples per pixel
- textures look noisy while the camera moves but clean when still
- cutout foliage flickers after a sampling change

## Use it when

Use it when texels are expensive to read, as with neural or other shader-decoded compression, when you want a better filter than bilinear without paying 16 reads, or when filtering after shading fixes a visible error. It needs a temporal resolve or many samples per pixel, so it suits path tracers and renderers that already run TAA or an upscaler. Keep hardware filtering for UI, pixel art, lookup tables and data textures, for passes the resolve never sees, such as shadow maps and cube maps, and for forward renderers that rely on MSAA alone.

## Not when

Don't use it without a temporal resolve or high sample count. Don't use it for ordinary hardware-filtered textures to save time. Don't apply it to alpha test, shadow maps, cube maps rendered off screen, decals or lookup tables without testing each.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Noise source: white noise or spatiotemporal blue noise changes how visible the grain is.
- Temporal resolve: TAA, DLAA or an upscaler with a low internal resolution average very differently.
- Filter footprint: bilinear, bicubic or Gaussian changes sharpness and noise at no extra reads.
- Sharing texels between neighboring pixels reduces magnification noise for a little more shader work.
- Which textures take it: the gain is in expensive or nonlinear ones.

## Shipping bar

What a shipped version does that a first working version leaves out: NVIDIA's SDK offers linear, cubic and Gaussian stochastic filters resolved by DLSS (ray reconstruction for the noisier ones), leaves it off for alpha testing, warns against off-screen targets such as shadow maps, and recommends sharing samples between pixels to reduce magnification artifacts.

Signs of the first-try version, to look for in a render or a run:
- Visible grain because the noise is resolved after nothing, or before the upscaler
- Flickering cutouts and noisy shadow maps

From [NVIDIA RTX Texture Filtering SDK](https://github.com/NVIDIA-RTX/RTXTF).

## Targets and checks

Compare against a reference made by averaging many stochastic frames, or supersampling, of the shaded result, not against the hardware-filtered image: they are meant to differ where shading is nonlinear. Check a still view, a slow pan and a fast pan with the real temporal pass at the shipping resolution scale. Zoom into a magnified high contrast texture and look for crawl. Time the material pass before and after. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Add it as an option beside hardware filtering, never as a blind replacement. In the material shader, pick one texel per lookup with probability equal to the filter weight (bilinear: offset by one when a per pixel, per frame random value is below the fractional coordinate; trilinear: pick the mip with the same rule), use the same choice for all maps that share UVs, and shade once. Drive the random value from a spatiotemporal blue noise texture and keep the camera jitter of TAA or the upscaler on. Order the passes so the temporal resolve runs after it. Keep alpha test, shadow passes, lookup tables, UI and data textures on hardware filtering. First measure what the hardware sampler costs: with ordinary block-compressed textures it is close to free, and stochastic filtering only adds noise.

- **Unity:** No built-in switch is assumed. A Shader Graph Custom Function node can do the texel choice; pair it with TAA or an upscaler.
- **Unreal:** A Custom material expression can do the texel choice; it relies on TSR, TAA or DLSS to resolve. Check the engine version's own options before writing one.
- **Godot:** In a spatial shader, texelFetch with your own texel choice does it. It needs TAA or a temporal upscaler enabled, or the noise stays.

## Traps

Judging it on a still frame before the temporal pass, or running it after the pass that would have averaged it. Using white noise or a hash where a spatiotemporal blue noise texture gives far less visible grain. Applying it to alpha-tested cutouts, whose coverage then flickers, or to lookup tables. Expecting the same picture as before: results differ wherever shading is not linear in the texture, so existing materials may need an art review. Testing only at rest, when history rejection under motion leaves the noise bare.

## In VR

Each eye gets its own noise, and grain that differs between eyes is hard to fuse. Low-resolution temporal resolves also ghost under head motion. Try it only where texel decode cost forces it, and judge it in the headset with head movement.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Stochastic Texture Filtering](https://arxiv.org/pdf/2305.05810) (Marcos Fajardo, Bartlomiej Wronski, Marco Salvi, Matt Pharr, 2023). Filtering after shading, the sampling estimators, anisotropy and bicubic filters, and the measured costs.
- [Filtering After Shading with Stochastic Texture Filtering](https://research.nvidia.com/labs/rtr/publication/pharr2024stochtex/) (Matt Pharr, Bartlomiej Wronski, Marco Salvi, Marcos Fajardo, 2024). The published version and its summary.
- [Improved Stochastic Texture Filtering Through Sample Reuse](https://arxiv.org/pdf/2504.05562) (Bartlomiej Wronski, Matt Pharr, Tomas Akenine-Möller, 2025). Why magnification aliases and how sharing texels between pixels reduces it.
- [NVIDIA RTX Texture Filtering SDK](https://github.com/NVIDIA-RTX/RTXTF) (NVIDIA, 2025). A working implementation with its known issues: alpha test, off-screen targets and the need for a resolve.
- [Spatiotemporal Blue Noise Masks](https://research.nvidia.com/publication/2022-07_spatiotemporal-blue-noise-masks) (NVIDIA Research, 2022). The noise that makes a one-sample estimate converge well over time.
- [Rendering in Real Time with Spatiotemporal Blue Noise Textures, Part 1](https://developer.nvidia.com/blog/rendering-in-real-time-with-spatiotemporal-blue-noise-textures-part-1/) (NVIDIA). How to use the textures, and where motion under TAA takes their benefit away.
