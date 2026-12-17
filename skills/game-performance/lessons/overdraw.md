# Overdraw

Also called: transparency cost, alpha blending cost, fill rate, fillrate, quad overdraw, Shader Complexity, particle overdraw, overdraw heatmap, smoke slow, transparent layers, pixel cost, alpha-tested.

Solid objects hide what is behind them, and the GPU can skip the hidden part. Smoke cannot hide anything. Twenty puffs in front of each other mean that one pixel is calculated twenty times. The corners of a puff look empty, but they cost the same as the middle. The heat map in the demo counts it: the white area, where the puffs pile up, was painted eight times or more.

**Read first** [High-Speed, Off-Screen Particles (GPU Gems 3, Ch. 23)](https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-23-high-speed-screen-particles) by Iain Cantlay (NVIDIA). Render translucent effects at half or quarter resolution and composite, cutting fill cost by 4–16x.

## When to use it

Look for it when the frame rate falls as the camera enters smoke, grass or fire, or when a menu with many layered panels is slow on a phone. Lowering the resolution is a quick test: if the game speeds up a lot, pixels are the problem.

## When not to use it

Do not spend time on overdraw before confirming you are pixel-bound: set the render scale to 0.5 or lower the window size, and if GPU time does not fall by a clear margin, overdraw is not your problem. It rarely matters for opaque scenes (early depth tests skip hidden pixels) or for a single smoke puff on desktop. It matters on mobile, with full-screen smoke, grass and layered UI. Cutting the particle count while each particle gets bigger usually makes it worse; shrink or trim the quads instead.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Measure it with the engine's overdraw view. Draw solid objects from front to back. For transparent effects, use fewer and larger textures with more detail in them, cut the sprite's shape close to the visible part, and fade them out near the camera. Draw heavy smoke at half resolution and blend it back.

- **Unity:** Scene view > Overdraw draw mode (URP: Rendering Debugger > Overdraw). Sprite Mesh Type = Tight; Particle Renderer > Max Particle Size.
- **Unreal:** Optimization Viewmodes > Shader Complexity and Quad Overdraw; Niagara Sub UV cutout (Bounding Geometry) to trim sprites.
- **Godot:** Viewport debug draw > Overdraw.

## Symptoms

- GPU-bound when smoke or particles fill the screen
- frame drops when close to transparent effects
- fill rate bound on high resolutions

## Mistakes to avoid

Reducing the particle count while making each one larger. Expecting a fully transparent pixel to be free; its shader has usually run already. Using cutout leaves on large planes, with more air than leaf. Counting only draw calls, when one call can paint the whole screen fifty times. Blending the half-resolution smoke back without depth, which leaves a halo around objects.

## Check that it worked

Turn on the overdraw view (Unity Scene view Overdraw or URP Rendering Debugger, Unreal Quad Overdraw and Shader Complexity, Godot debug draw Overdraw) at the worst-case spot, for example standing inside the biggest smoke cloud. No large area should reach 8 layers or more, and typical effects should stay near 4. Measure GPU ms at that same spot before and after, plus at 50% resolution, to prove pixels were the cost. If you added half-resolution smoke, take a screenshot and check for halos around nearby objects.

## In VR

VR is almost always fill-rate bound: two high-resolution views, and a mobile GPU on standalone headsets. Fixed foveated rendering (Quest, most PC runtimes) or eye-tracked foveation (PSVR2, Quest Pro, Varjo) helps; still keep large translucent planes and screen-filling particles away from the camera.

## Shipped games

- **INSIDE**: A small team got a filmic look in Unity with temporal AA, dithering against banding, and careful fog and lighting tricks. [Low Complexity, High Fidelity - INSIDE Rendering](https://www.gdcvault.com/play/1023002/Low-Complexity-High-Fidelity-INSIDE)
- **DOOM (1993)**: DOOM walks a BSP tree built offline, so walls come out in front-to-back order. Each wall column it draws is marked as solid, so walls behind it are skipped with no depth buffer. Floors and ceilings are filled afterward from visplanes, and too many of them crashes the game (128 max). [Doom Engine source code review](https://fabiensanglard.net/doomIphone/doomClassicRenderer.php)
- **Quake**: After many runtime approaches failed to keep frame time steady, Quake precomputed which BSP leaves can see each other (the PVS) and draws only those. [Quake's Visible-Surface Determination (Graphics Programming Black Book, Ch. 64)](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-64.md)

## Sources

- [High-Speed, Off-Screen Particles (GPU Gems 3, Ch. 23)](https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-23-high-speed-screen-particles) (Iain Cantlay (NVIDIA), 2007). Render translucent effects at half or quarter resolution and composite, cutting fill cost by 4–16x.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, Ch. 18 Pipeline Optimization (locating the bottleneck, fill rate), §5.5 Transparency). How to find whether you are pixel-bound and what overdraw costs.
- [Optimization view modes (Shader Complexity, Quad Overdraw)](https://dev.epicgames.com/documentation/en-us/unreal-engine/viewport-modes-in-unreal-engine) (Unreal Engine docs, 2024). Built-in visualizations that show overdraw and quad inefficiency directly.
- [Michael Abrash's Graphics Programming Black Book, Special Edition](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-66.md) (Michael Abrash, 1997, Ch. 66: Quake's Hidden-Surface Removal). How Quake's software renderer avoided drawing pixels twice using sorted spans, a direct look at fighting overdraw.
- [Doom Engine source code review](https://fabiensanglard.net/doomIphone/doomClassicRenderer.php) (Fabien Sanglard, 2010). Step-by-step pictures of DOOM's renderer: walk the BSP front to back, clip wall segs against an occlusion array, then fill floors and ceilings from visplanes.
- [Michael Abrash's Graphics Programming Black Book, Special Edition](https://github.com/jagregory/abrash-black-book) (Michael Abrash, 1997, Ch. 66 Quake's Hidden-Surface Removal; Ch. 67 Sorted Spans in Action). Sorted spans let Quake draw each world pixel once, a software answer to overdraw.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/overdraw

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
