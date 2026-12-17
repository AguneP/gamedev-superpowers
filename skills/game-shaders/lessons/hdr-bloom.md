# HDR rendering and bloom

Also called: glow, HDR, high dynamic range, Kawase blur, emissive glow, bloom threshold, WorldEnvironment glow, overexposed glow, lens glow, convolution bloom, Gaussian blur bloom, bloom post-processing.

A screen shows values from 0 to 1, but the world does not stay that tame: a lamp, the sun and a reflection of the sun differ by factors of hundreds. Light a scene into an 8-bit buffer and everything bright clips to white. HDR rendering keeps lighting in a floating-point buffer (usually 16-bit half floats), so a pixel can be 1.0, 20.0 or 5000.0, and a tone mapper squeezes the result into range at the end. Bloom is the glow that bright things have in a lens or an eye. It only looks right on HDR values, because only then is a lightbulb different from white paper. The modern recipe, from Jimenez's Call of Duty: Advanced Warfare talk (2014), needs no threshold. Downsample the HDR image through five or six half-size mips with a 13-tap filter, upsample back with a 3x3 tent filter adding each level, and blend the result over the scene at a low strength such as 4 percent. The mips give wide soft tails at small cost. Weight the first downsample by 1 over 1 plus brightness so one hot pixel cannot become a flickering blob. Older games used a threshold and a Gaussian or Kawase blur, which is easier to steer but costs more for a wide glow.

**Read first** [Next Generation Post Processing in Call of Duty: Advanced Warfare](https://www.iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare) by Jorge Jimenez (Activision). The mip-chain bloom used by most engines today: progressive downsample with a firefly-safe weighting, tent upsample, low blend strength and no threshold. The page links the slides (a large PPTX).

## When to use it

Use HDR rendering in any 3D game with real lighting, emissive materials, sun or sky: it is the base for tone mapping, exposure and physically based lights. Use bloom when bright sources should feel bright: sun and sky, fire, neon, magic, lasers, specular glints on wet surfaces, and the transition into white-out flashes. Skip bloom when the art style is flat, crisp or pixel-perfect, when a bright area is the result of clipped values rather than real light, or on a very weak GPU where a full-screen mip chain costs more than the effect is worth. In a 2D game you can fake the same look with additive glow sprites. If only a few objects should glow, give them emissive values above 1 and keep the global intensity low.

## When not to use it

Do not turn up bloom to fix flat or dull lighting; fix exposure and lighting first. Do not bloom a clipped LDR image, where every white pixel glows the same. Skip it for pixel art and crisp UI-heavy looks, and where a few additive sprites for the sun or a laser are cheaper. If only emissive objects should glow, keep global intensity at 3-8 percent and give those materials values above 1 instead.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Add an HDR bloom pass before tone mapping. Render the scene to an RGBA16F or R11G11B10F target. Downsample it through 6 mips with the 13-tap filter (weights 0.125 center, 0.0625 and 0.03125 rings), weighting the first level by 1 / (1 + luma) to suppress fireflies. Upsample from the smallest mip with a 3x3 tent filter, adding each level into the next with a radius of 1 texel. Composite: color = mix(scene, bloom, 0.05). Expose intensity, a soft threshold (0 by default) and a tint. Add a debug view that shows the bloom texture alone and a log of the maximum scene luminance and the pass time.

- **Unity:** URP: turn on HDR in the URP Asset (Quality > HDR, HDR Precision 32 bit by default, 64 bit if you see banding) and add a Bloom override to a Volume. Properties: Threshold (default 0.9, in gamma space), Intensity (default 0, so nothing happens until you raise it), Scatter (0.7), Tint, Clamp (65472), High Quality Filtering, Downscale, Max Iterations (6) and Lens Dirt. HDRP: Bloom override with Threshold, Intensity, Scatter, Tint, Lens Dirt, and advanced Resolution (Quarter or Half), High Quality Prefiltering and High Quality Filtering.
- **Unreal:** Post Process Volume > Bloom. Method is Standard (a six-level chain, with per-level Size and Tint) or Convolution (a texture kernel, for cinematics and high end). Set Threshold to -1 to let every pixel contribute, which gives the thresholdless look; the default is 1. Intensity and the Dirt Mask are on the same panel. Scene color is already HDR in UE5, so emissive materials with values above 1 glow; judge bloom after setting exposure.
- **Godot:** WorldEnvironment > Environment > Glow: glow_enabled, glow_intensity (0.3), glow_strength (1.0), glow_bloom (0.0, adds bloom from the whole image), glow_blend_mode (Screen by default, plus Additive, Softlight, Replace and Mix), glow_levels/1 to /7 (which mips contribute), glow_hdr_threshold (1.0), glow_hdr_scale (2.0) and glow_hdr_luminance_cap (12.0). Forward+ and Mobile only for the full set; the Compatibility renderer has a simpler glow since 4.3 with fixed Screen blend. For 2D glow enable Viewport use_hdr_2d (4.2+, Forward+ and Mobile).

## Symptoms

- bright lights and the sun do not glow
- bloom makes the whole image washed out or foggy
- bright pixels flicker or sparkle with bloom on
- bloom looks like a hard-edged halo or pops on and off
- lights look the same brightness as white walls

## Mistakes to avoid

Applying bloom after tone mapping, when values are already clamped, so only white pixels glow and the effect looks like gray fog. Adding bloom on top (scene + bloom) instead of mixing, so turning it up brightens the whole image and washes out contrast. A hard threshold with no soft knee, so glow pops on and off as objects cross it. Too few mips or full-resolution passes, so the glow is tiny or costs milliseconds. No firefly protection, so one specular pixel flickers into a screen-wide flash. Bloom after UI composition, so the UI glows too.

## Check that it worked

Read back the HDR buffer (or a 1x1 downsample) and log the maximum luminance and the fraction of pixels above 1.0; a scene with a visible sun should have a maximum far above 1, otherwise bloom has nothing to work with. Compare screenshots with bloom on and off: with intensity 0 the output must equal the baseline exactly, and with the mix blend the mean frame luminance should change by less than about 2 percent. Move a single 1-pixel emitter at value 10000 across the screen for 120 frames and confirm the brightest bloom pixel does not jump between frames. Time the pass with a GPU timer; at 1080p on a desktop GPU it should stay under about 1 ms.

## Variants

Ways to blur the bright parts of the image, from cheapest to most flexible.

- **Kawase blur** (2003): Repeat a four-tap blur with growing offsets, using the GPU's bilinear filter to average more pixels per tap. Cost: A handful of cheap passes at reduced resolution.. Good: Fast, no large kernels, easy on old hardware.. Watch out: Passes and offsets are tuned by eye; glow shape is less controllable..
- **Threshold plus separable Gaussian** (2004): Extract the bright pixels, blur them horizontally then vertically at reduced resolution, and add them back. Cost: Two passes per blur at 1/4 resolution plus a bright pass.. Good: Simple, art-directable through the threshold, runs anywhere.. Watch out: A wide glow needs a large kernel or many iterations; the threshold can pop..
- **Downsample and upsample mip chain** (2014): Filter down through half-size mips and add the tent-filtered levels back up, with no threshold and a low blend strength. Cost: About 12 small passes, cheap because the mips shrink fast.. Good: Wide, smooth, energy-conserving glow with no pop; used by most engines today.. Watch out: Less control over the glow shape; needs firefly protection..

## In VR

Bloom is a full-screen pass per eye, so a six-mip chain doubles in cost and is memory-bandwidth heavy on mobile GPUs. On standalone headsets use few mips at low resolution or skip it and use emissive sprites. Make sure the effect runs for both eyes (single-pass stereo can break post effects) and that the glow is not offset between eyes.

## Sources

- [Next Generation Post Processing in Call of Duty: Advanced Warfare](https://www.iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare) (Jorge Jimenez (Activision), 2014). The mip-chain bloom used by most engines today: progressive downsample with a firefly-safe weighting, tent upsample, low blend strength and no threshold. The page links the slides (a large PPTX).
- [Physically Based Bloom](https://learnopengl.com/Guest-Articles/2022/Phys.-Based-Bloom) (LearnOpenGL guest article, 2022). Code and the exact filter weights for the Jimenez method: the 13-tap downsample (0.125, 0.0625, 0.03125 groups), Karis average on the first mip, and the 3x3 tent upsample.
- [Bloom](https://learnopengl.com/Advanced-Lighting/Bloom) (Joey de Vries, 2016). The classic version: extract bright pixels with a threshold, blur with a two-pass Gaussian, add back in HDR. Easier to read, more expensive for a wide glow.
- [HDR](https://learnopengl.com/Advanced-Lighting/HDR) (Joey de Vries, 2016). Why a floating-point framebuffer (RGBA16F) is needed, what clipping does to bright scenes, and the first tone mapping operators and exposure.
- [Frame Buffer Postprocessing Effects in DOUBLE-S.T.E.A.L (Wreckless)](https://www.gdcvault.com/play/1022664/Frame-Buffer-Postprocessing-Effects-in) (Masaki Kawase (Bunkasha Games), 2003). The origin of the cheap repeated small blur, glare and star filters used in console-era bloom. The vault page is the listing; transcripts of the slides circulate.
- [An investigation of fast real-time GPU-based image blur algorithms](https://www.intel.com/content/www/us/en/developer/articles/technical/an-investigation-of-fast-real-time-gpu-based-image-blur-algorithms.html) (Filip Strugar (Intel), 2014). Measures Kawase blur against Gaussian: a five-pass Kawase approximates a 35x35 Gaussian at a fraction of the cost, and explains how the offsets are chosen.
- [Real-Time Glow, GPU Gems chapter 21](https://developer.nvidia.com/gpugems/gpugems/part-iv-image-processing/chapter-21-real-time-glow) (Greg James, John O'Rorke, 2004). A shipped-game glow (Tron 2.0): render glowing objects to a small texture, blur it separably at a fraction of the resolution, and add it back.
- [Bloom in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/bloom-in-unreal-engine) (Epic Games, 2025). The Standard and Convolution methods, Intensity, Threshold (-1 lets every pixel contribute), per-level size and tint, and the dirt mask.
- [Bloom in URP](https://docs.unity.com/en-us/engine/6000.0/manual/post-processing-and-full-screen-effects/urp/effect-list/bloom) (Unity Technologies, 2025). Threshold, Intensity, Scatter, Tint, Clamp, Downscale, Max Iterations and lens dirt in Unity 6 URP.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Ch. 12 Image-Space Effects (bloom and lens flares)). Where bloom sits among the other post effects and why it works on HDR values.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/hdr-bloom

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
