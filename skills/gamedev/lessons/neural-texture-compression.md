# Neural texture compression

Also called: neural texture compression, latent, multi-layer perceptron, random access, inference on load, inference on sample, cooperative vectors, bits per texel.

Squeeze a material's maps together and let a tiny network unpack one texel at a time. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/neural-texture-compression/

## Symptoms

- material textures dominate download size or video memory
- compressed materials show color shifts or detail leaking between maps
- material pass became much slower after switching texture format
- textures shimmer when decoded in the shader
- surfaces seen at grazing angles look blurrier than with block compression

## Use it when

Look at it when a game is bound by texture size on disk or in memory and materials have many correlated channels. Decode at load for wide hardware support and no shader cost; decode at sample time only on recent GPUs with room in the material pass, and only when video memory is what you lack. It does little for a single color texture, for channels that do not line up with each other, or for surfaces always seen far away, where the extra sharp mips are never read. Treat it as young technology: NVIDIA's SDK is a beta and marks its Direct3D 12 acceleration path as not for shipping.

## Not when

Don't use it for single textures, UI, pixel art or lookup data. Don't use decode on sample on hardware the SDK lists only as functional but very slow. Don't ship the preview Direct3D 12 path. Don't claim memory savings from the load-time mode.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Latent size and bit rate: quality against storage, per material.
- Where decoding runs: at load, on feedback or on sample decides whether memory, shader time or neither changes.
- Network size: larger layers raise quality and shader cost.
- Hardware matrix support: cooperative vectors change inference cost several times over.
- Channel grouping and authoring: aligned, correlated maps compress well.
- Alternatives: a lower mip bias, texture streaming or virtual texturing may reach the memory target without a new format.

## Shipping bar

What a shipped version does that a first working version leaves out: NVIDIA's SDK offers three modes: decode on load into BCn, decode only the tiles a view needs using sampler feedback, and decode on sample with stochastic filtering on GPUs with cooperative vector support, with fallbacks where it is missing.

Signs of the first-try version, to look for in a render or a run:
- One decode path with no fallback for older GPUs
- Flickering textures because filtering was left to a single point sample with no resolve

Measured cost: For its example 2k material the SDK reports 12 MB block compressed against 2.5 MB NTC on disk, and 2.5 MB of video memory only with decode on sample.

From [NVIDIA RTX Neural Texture Compression SDK](https://github.com/NVIDIA-RTX/RTXNTC).

## Targets and checks

Compare decoded materials against the uncompressed source in a lit render at the closest camera distance, plus a difference image for each channel: check normals, color shifts and fine noise. Report disk size, resident video memory and the material pass GPU time against the block-compressed baseline on the minimum GPU. Record compression time per material for the content pipeline. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Start from the constraint: disk and download, or video memory. If disk, use NTC (or a similar encoder) with decode on load and transcode to BC or ASTC, keeping the shaders unchanged. If video memory, prototype decode on sample on one material behind a material switch: integrate the SDK's decoder, use stochastic filtering with blue noise and a temporal resolve, batch work by material so the same weights are used together, and provide a block-compressed fallback for unsupported GPUs. Group only maps that share resolution and alignment, and compress opacity or displacement separately if other passes read them alone. Do not adopt it before measuring how much of the memory budget is material textures at all.

- **Unity:** No built-in path is assumed. It needs a native plugin around the decoder or a custom compute or shader implementation.
- **Unreal:** No built-in path is assumed. Integrating RTXNTC means engine source or a plugin, plus a cooking step for compression.
- **Godot:** No built-in path is assumed. Load-time decode to the formats Godot already uploads is the smallest experiment.

## Traps

Compressing a set whose maps are misaligned, or where one channel has banding the others lack: the shared representation leaks and shifts colors. Expecting the load-time mode to lower video memory, when it ends as the same block-compressed data. Filtering by decoding eight texels, which the paper measured as eight times slower. Losing anisotropic filtering without a plan. Keeping opacity in the same set when a depth pass needs only opacity, since every channel is decoded together.

## In VR

Shader decode is paid per pixel in both eyes and at high frame rates, and stochastic filtering noise differs between eyes. Prefer load-time transcoding for headsets and keep ordinary sampling at runtime.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Random-Access Neural Compression of Material Textures](https://arxiv.org/pdf/2305.17105) (Karthik Vaidyanathan, Marco Salvi, Bartlomiej Wronski, Tomas Akenine-Möller, Pontus Ebelin, Aaron Lefohn, 2023). The method, quality against block formats, compression and decompression times, and failure cases.
- [Random-Access Neural Compression of Material Textures (project page)](https://research.nvidia.com/labs/rtr/neural_texture_compression/) (NVIDIA Research, 2023). Summary and image comparisons against other formats.
- [NVIDIA RTX Neural Texture Compression SDK](https://github.com/NVIDIA-RTX/RTXNTC) (NVIDIA). The three decode modes, the size table, hardware requirements and what is not ready to ship.
- [LibNTC](https://github.com/NVIDIA-RTX/RTXNTC-Library) (NVIDIA). The library and the knobs for the decoder network.
- [Hardware Accelerated Neural Block Texture Compression with Cooperative Vectors](https://arxiv.org/pdf/2506.06040) (Laurent Belcour, Anis Benyoub, 2025). A variant that keeps latents in block-compressed textures so the hardware still filters.
- [Neural Texture Block Compression](https://arxiv.org/pdf/2407.09543) (Shin Fujieda, Takahiro Harada, 2024). The disk-only route: a network that outputs block-compressed data at load time.
- [Stochastic Texture Filtering](https://arxiv.org/pdf/2305.05810) (Marcos Fajardo, Bartlomiej Wronski, Marco Salvi, Matt Pharr, 2023). How to filter a format that yields one texel per decode.
