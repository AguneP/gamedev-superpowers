# Anti-aliasing

Also called: AA, MSAA, FXAA, SMAA, TAA, SSAA, jaggies, aliasing, jagged edges, supersampling, DLAA, shimmering edges.

A pixel can only be one color, so a thin line or a polygon edge that covers half a pixel becomes a staircase, and when the camera moves those steps crawl and flicker. Supersampling renders more samples per pixel and averages them, which is the reference result and expensive. MSAA tests coverage at several points per pixel but shades once, so it is cheap for geometric edges and does nothing for shader aliasing. Post-process filters such as FXAA and SMAA blur detected edges, and temporal AA (TAA) jitters the camera every frame and accumulates samples over time, which removes most aliasing but can ghost and blur in motion.

**Read first** [SMAA: Enhanced Subpixel Morphological Antialiasing](https://doi.org/10.1111/j.1467-8659.2012.03014.x) by Jorge Jimenez, Jose I. Echevarria, Tiago Sousa, Diego Gutierrez. Morphological AA done well, and how it combines with MSAA and temporal supersampling.

## When to use it

Always pick one AA method deliberately. MSAA for forward and VR renderers, temporal methods for deferred renderers with many small details, post-process AA when budgets are tiny.

## When not to use it

Do not stack AA methods (for example TAA plus FXAA plus an upscaler). Do not use MSAA on a deferred renderer expecting it to fix shader, specular or alpha-tested foliage aliasing; it does not. Do not use TAA where motion vectors are missing for animated objects, or in pixel-art and 2D games with integer scaling, which need no AA. Do not apply post-process AA to text and UI. If textures shimmer, check mipmaps and anisotropic filtering before changing AA; if highlights shimmer, filter the normal and roughness maps.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

In VR use 4× MSAA (forward rendering) and keep thin geometry and specular highlights under control; on flat screens with deferred rendering use TAA or the engine's temporal upscaler with a sharpening pass and motion vectors on everything that moves; never stack several AA methods; check thin geometry (fences, wires, foliage) in motion, not in screenshots.

- **Unity:** URP: MSAA on the pipeline asset (forward), FXAA/SMAA/TAA on the camera; Unity 6 STP for temporal upscaling + AA.
- **Unreal:** r.AntiAliasingMethod: 4 TSR (default), 2 TAA, 1 FXAA, 3 MSAA (forward renderer only, typical for VR), 5 SMAA (experimental since UE 5.7; r.Mobile.AntiAliasing=5 on mobile).
- **Godot:** Project Settings → Rendering → Anti Aliasing: MSAA 2D/3D, Screen Space AA (FXAA/SMAA), TAA.

## Symptoms

- jagged, crawling edges when the camera moves
- thin wires and fences flicker
- image is blurry or ghosts behind moving objects
- foliage shimmers

## Mistakes to avoid

Judging AA on still screenshots. TAA without motion vectors on animated objects, which ghost. Sharpening hard enough to bring the crawl back. Post-process AA on text and UI. Expecting MSAA to fix shimmering specular or alpha-tested foliage (use alpha to coverage).

## Check that it worked

Judge it in motion. Capture a 3 s camera pan across thin geometry (a fence, wires, foliage) and compute the mean frame-to-frame difference on edge pixels for each method; lower means less crawl. Ghosting test: move a high-contrast object across a dark background and measure the trail behind it, which should be only a few pixels. Zoom into UI text in a screenshot to confirm it is sharp. Print the active AA settings and assert exactly one method is on (in VR, 4x MSAA). Log the GPU ms of the AA pass.

## Variants

Anti-aliasing methods differ in where they find the missing detail: more samples, smarter edge filters, or previous frames.

- **SSAA (supersampling)** (always available): Render at a higher resolution and average down. Cost: very high (4× pixels for 2×2). Good: fixes every kind of aliasing, the reference. Watch out: rarely affordable.
- **MSAA** (1990s hardware →): Several coverage samples per pixel at triangle edges, shaded once per pixel. Cost: medium on forward renderers, high with deferred. Good: clean, stable geometry edges; cheap on tile-based mobile GPUs (the VR default). Watch out: does nothing for shader or texture aliasing; awkward with deferred G-buffers.
- **FXAA** (2009, NVIDIA): One post-process pass that finds high-contrast edges in the final image and blurs along them. Cost: very low. Good: drop-in, works on any renderer. Watch out: softens textures and text; edges still crawl in motion.
- **SMAA** (2012): Morphological edge detection that recognizes edge shapes (L, Z, U patterns) and blends with precomputed areas; optional temporal and MSAA modes. Cost: low. Good: sharper than FXAA, keeps text crisp. Watch out: single-frame modes still shimmer on sub-pixel detail.
- **TAA** (2014 →): Jitter the camera by a sub-pixel offset every frame and blend with the reprojected history, clamping history to the current neighborhood. Cost: low. Good: handles shader and specular aliasing; the base for upscalers. Watch out: blur, ghosting on moving and disoccluded pixels, needs motion vectors.
- **ML upscalers (DLSS, FSR, XeSS)** (2020 →): Temporal accumulation at a lower internal resolution, with a trained network (DLSS, XeSS) or hand-tuned heuristics (FSR 2/3) deciding what history to keep. Cost: low, and saves cost through lower internal resolution. Good: anti-aliasing and upscaling in one pass. Watch out: vendor and hardware support differ; artifacts on particles and fast motion.

## In VR

VR uses forward rendering with 4× MSAA (Quest, PSVR2) because temporal AA blurs and ghosts with head motion; tile-based mobile GPUs resolve MSAA almost for free.

## Shipped games

- **DOOM (2016)**: A frame-by-frame breakdown of a 60 fps renderer: clustered forward lighting, shadow atlas, megatexture, TAA and post-processing. [DOOM (2016) - Graphics Study](https://www.adriancourreges.com/blog/2016/09/09/doom-2016-graphics-study/)
- **INSIDE**: A small team got a filmic look in Unity with temporal AA, dithering against banding, and careful fog and lighting tricks. [Low Complexity, High Fidelity - INSIDE Rendering](https://www.gdcvault.com/play/1023002/Low-Complexity-High-Fidelity-INSIDE)
- **Half-Life 2 (2004)**: Valve stored a distance field in a texture's alpha and alpha-tested it, getting sharp text and decals from tiny textures. Outlines and glows cost almost nothing, and it runs on any GPU that supports alpha testing. [Improved Alpha-Tested Magnification for Vector Textures and Special Effects](https://cdn.fastly.steamstatic.com/apps/valve/2007/SIGGRAPH2007_AlphaTestedMagnification.pdf)
- **The Lab / SteamVR**: Instanced stereo halves API calls, a stencil hidden-area mesh skips pixels you cannot see, and starting submission 2 ms before vsync ('running start') fills GPU bubbles at 90 Hz. [Advanced VR Rendering](https://www.gdcvault.com/play/1021771/Advanced-VR)

## Sources

- [SMAA: Enhanced Subpixel Morphological Antialiasing](https://doi.org/10.1111/j.1467-8659.2012.03014.x) (Jorge Jimenez, Jose I. Echevarria, Tiago Sousa, Diego Gutierrez, 2012). Morphological AA done well, and how it combines with MSAA and temporal supersampling.
- [A Survey of Temporal Antialiasing Techniques](https://doi.org/10.1111/cgf.14018) (Lei Yang, Shiqiu Liu, Marco Salvi, 2020). How TAA works, why it ghosts and blurs, and the fixes used in shipped engines.
- [High Quality Temporal Supersampling](https://advances.realtimerendering.com/s2014/index.html) (Brian Karis (Epic Games), 2014). Unreal's TAA: jitter, history reprojection and neighborhood clamping.
- [FXAA](https://developer.download.nvidia.com/assets/gamedev/files/sdk/11/FXAA_WhitePaper.pdf) (Timothy Lottes (NVIDIA), 2009). The cheap post-process filter that made AA possible on deferred renderers.
- [Nvidia DLSS 2.0 vs. TAA In Unreal Engine 4](https://www.youtube.com/watch?v=JSub3PQz76M) (Tom Looman, 2021). Short visual comparison of temporal AA against DLSS in motion; companion video to his DLSS article.
- [Improved Alpha-Tested Magnification for Vector Textures and Special Effects](https://cdn.fastly.steamstatic.com/apps/valve/2007/SIGGRAPH2007_AlphaTestedMagnification.pdf) (Chris Green, 2007). Store a distance field in a low-res texture's alpha, then alpha-test it: sharp text and decals from tiny textures, plus cheap outlines and glows.
- [Filtering Approaches for Real-Time Anti-Aliasing](http://www.iryoku.com/aacourse/) (Jorge Jimenez, Diego Gutierrez, Jason Yang, Alexander Reshetov, Timothy Lottes, Tiago Sousa et al., 2011). Slides from the authors of MLAA, FXAA, SMAA, DLAA and the console AA variants, side by side with costs.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/anti-aliasing

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
