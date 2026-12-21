---
name: game-lighting
description: "Scene lighting in Unity, Unreal, Godot, three.js or a custom renderer: lighting models, exposure and light units, shadow cost, image-based lighting, reflections, ambient occlusion, global illumination, lightmaps, area lights, ray and path tracing and denoising. Use when adding lights or when scenes look flat, dark or lifeless. Use it for small changes too: the lessons list starting values and engine traps. Tone mapping and bloom are in game-shaders; sRGB texture setup is in game-textures."
---

# Lighting & ray tracing

Move a lamp, follow a bounce and measure how renderers spend their shadow rays.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [visual](../game-verify/visual.md), [performance](../game-verify/performance.md); per engine: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson. Tone mapping and bloom are in game-shaders; sRGB texture setup is in game-textures.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Global illumination](lessons/global-illumination.md) (GI, indirect lighting, bounce lighting, light probes, Adaptive Probe Volumes, Lumen) | lighting looks flat and shadows are filled with one ambient color; characters look pasted on top of a nicely baked level; light leaks through walls into a dark room |
| [Area lights and light shapes](lessons/area-lights.md) (area light, Rect Light, rectangle light, Rectangular Area Light, tube light, capsule light) | highlights on glossy surfaces are tiny dots or missing; metal and plastic look fake under point lights; a window or tube light should reflect as a rectangle or a line |
| [Physical light units, color temperature and exposure](lessons/light-units.md) (lux, lumen, lumens, candela, nits, cd/m2) | the indoor scene is pitch black with the outdoor camera settings; the sun is far too bright or the room lamps are invisible; bloom covers everything or nothing after changing a light |
| [Lightmaps (baked lighting)](lessons/lightmaps.md) (light baking, Lightmass, GPU Lightmass, Progressive Lightmapper, LightmapGI, lightmap UV) | dark lines or light leaks along mesh seams and corners; blocky or blurry shadows that vary from wall to wall; moving characters look too bright or too dark against the level |
| [Ambient occlusion](lessons/ambient-occlusion.md) (AO, SSAO, HBAO, HBAO+, GTAO, XeGTAO) | objects look like they float above the ground; dark halos around characters against the sky or distant walls; corner darkening appears and disappears as the camera turns |
| [Reflections](lessons/reflections.md) (reflection probes, reflection captures, SSR, screen space reflections, planar reflections, cubemap reflections) | reflections in puddles disappear when looking down; reflections cut off at the edge of the screen; indoor floors reflect the bright sky |
| [Image-based lighting](lessons/image-based-lighting.md) (SH lighting, spherical harmonics lighting, irradiance map, irradiance environment map, ambient probe, light probe) | indoor lighting looks flat and dull even with several lights; metal looks black or flat gray; interiors glow with outdoor sky light |
| [Forward, deferred and clustered shading](lessons/lighting-models.md) (forward rendering, deferred rendering, Forward+, clustered forward, tiled deferred, G-buffer) | frame time jumps when a few more point lights are added; lights pop on and off as objects move between them; objects only receive the 4-8 nearest lights |
| [Clustered shading](lessons/clustered-shading.md) | near foreground geometry slows down because of distant lights in the same screen tile; hard square seams appear where point lights clip at cluster boundaries; bright lamps disappear or flicker in dense areas when the camera turns |
| [Cascades and virtual shadow maps](lessons/shadow-resolution.md) (CSM, PSSM, virtual shadow maps, shadow clipmaps, texel snapping) | sun shadows swim when the camera pans; shadow page cache keeps invalidating |
| [Real-time ray tracing](lessons/ray-tracing.md) (RTX, DXR, DirectX Raytracing, hardware ray tracing, BLAS, TLAS) | GPU frame time spikes when many skinned characters appear; ray-traced shadows look noisy or speckled; frame time scales with how many rough reflective surfaces are on screen |
| [Contact-hardening shadows](lessons/soft-shadows.md) (PCF, PCSS, penumbra, blocker search) | shadows look equally blurry at every height; contact shadows are too soft |
| [Light probes and spherical harmonics](lessons/light-probes.md) (SH9, spherical harmonics, irradiance probes, PRT) | moving characters receive flat ambient light; probe lighting rotates with the camera |
| [Dynamic bounce light with DDGI and Lumen](lessons/dynamic-gi.md) (DDGI, RTXGI, Lumen, irradiance fields, probe hysteresis) | indirect light leaks through a wall; bounce light changes too slowly |
| [Radiance cascades](lessons/radiance-cascades.md) (radiance cascades, penumbra condition, radiance interval, Radiant 2D, probe grid, interval merging) | small or distant lights show spokes or streaks; dynamic 2D lighting needs too many rays per pixel; global illumination cost grows with the number of lights |
| [Building a BVH with surface area costs](lessons/bvh-construction.md) (SAH, binned BVH, bounding volume hierarchy, BVH refit) | rays visit both children too often; BVH misses long thin triangles |
| [Path tracing](lessons/path-tracing.md) (Monte Carlo path tracing, Monte Carlo rendering, unbiased rendering, RTXDI, ReSTIR, ReSTIR GI) | image is grainy and only clears up when the camera stops; bright single-pixel fireflies sparkle; small bright lights are lost in noise |
| [ReSTIR for many lights](lessons/restir.md) (ReSTIR DI, reservoir resampling, RTXDI, RIS) | too many shadow rays for thousands of lights; reservoir reuse changes brightness |
| [Ray tracing denoisers](lessons/denoising.md) (denoiser, NRD, NVIDIA Real-Time Denoisers, SVGF, ReBLUR, OptiX denoiser) | ghost trails behind moving characters in reflections or GI; a light switches off but the room fades to dark over a second; noisy halos appear around objects as they move (disocclusion) |
