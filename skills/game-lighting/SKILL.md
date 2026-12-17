---
name: game-lighting
description: "MUST read before writing or changing game code for: lighting, lights, shadows, reflections, global illumination, lightmaps, ray tracing. Do not skip because the task looks simple or familiar; default code misses what this holds. Read before adding or changing lights in a scene or making lighting look good, in any engine (Godot, Unity, Unreal, three.js, custom), even when the request looks simple. Turning on another light is rarely the fix: covers color space and exposure, shadow maps and their cost, ambient occlusion, image-based lighting and reflections, global illumination, lightmaps, area lights, physical light units, ray tracing and denoising."
---

# Lighting & ray tracing

Shading many lights, bounce light, AO, reflections, ray and path tracing, and denoising.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user names a fix ("add pooling", "bump the iterations"), compare it with the lesson's "When not to use it" section first. When it fits, build it. When a smaller change fixes the real cause, say so, make that change and offer their fix as a next step. If the user states a goal or a target instead ("5000 units on screen", "make the water look real"), build what that target needs now. Don't stop at the first step to ask for numbers you can work out from the code.

When you reply, pass on what the lesson gave you:
- the technique you used and where it comes from: a shipped game, talk or paper from its "Shipped games" or "Sources" sections, named correctly;
- what it costs in this project: draw calls, milliseconds, memory or extra passes;
- how to check it: the specific measurement or debug view from "Check that it worked", not only "run it and see".

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Forward, deferred and clustered shading](lessons/lighting-models.md) (forward rendering, deferred rendering, Forward+, clustered forward, tiled deferred, G-buffer) | frame time jumps when a few more point lights are added; lights pop on and off as objects move between them; objects only receive the 4-8 nearest lights |
| [Ambient occlusion](lessons/ambient-occlusion.md) (AO, SSAO, HBAO, HBAO+, GTAO, XeGTAO) | objects look like they float above the ground; dark halos around characters against the sky or distant walls; corner darkening appears and disappears as the camera turns |
| [Reflections](lessons/reflections.md) (reflection probes, reflection captures, SSR, screen space reflections, planar reflections, cubemap reflections) | reflections in puddles disappear when looking down; reflections cut off at the edge of the screen; indoor floors reflect the bright sky |
| [Global illumination](lessons/global-illumination.md) (GI, indirect lighting, bounce lighting, light probes, Adaptive Probe Volumes, Lumen) | shadowed areas are flat, uniformly dark or a single ambient color; characters look pasted on top of a nicely baked level; light leaks through walls into a dark room |
| [Lightmaps (baked lighting)](lessons/lightmaps.md) (light baking, Lightmass, GPU Lightmass, Progressive Lightmapper, LightmapGI, lightmap UV) | dark lines or light leaks along mesh seams and corners; blocky or blurry shadows that vary from wall to wall; moving characters look too bright or too dark against the level |
| [Real-time ray tracing](lessons/ray-tracing.md) (RTX, DXR, DirectX Raytracing, hardware ray tracing, BLAS, TLAS) | GPU frame time spikes when many skinned characters appear; ray-traced shadows look noisy or speckled; frame time scales with how many rough reflective surfaces are on screen |
| [Path tracing](lessons/path-tracing.md) (Monte Carlo path tracing, Monte Carlo rendering, unbiased rendering, RTXDI, ReSTIR, ReSTIR GI) | image is grainy and only clears up when the camera stops; bright single-pixel fireflies sparkle; small bright lights are lost in noise |
| [Ray tracing denoisers](lessons/denoising.md) (denoiser, NRD, NVIDIA Real-Time Denoisers, SVGF, ReBLUR, OptiX denoiser) | ghost trails behind moving characters in reflections or GI; a light switches off but the room fades to dark over a second; noisy halos appear around objects as they move (disocclusion) |
| [Image-based lighting](lessons/image-based-lighting.md) (SH lighting, spherical harmonics lighting, irradiance map, irradiance environment map, ambient probe, light probe) | metal looks black or flat gray; interiors glow with outdoor sky light; bright sparkles in rough reflections when the sky has a sun |
| [Area lights and light shapes](lessons/area-lights.md) (area light, Rect Light, rectangle light, Rectangular Area Light, tube light, capsule light) | highlights on glossy surfaces are tiny dots or missing; metal and plastic look fake under point lights; a window or tube light should reflect as a rectangle or a line |
| [Physical light units, color temperature and exposure](lessons/light-units.md) (lux, lumen, lumens, candela, nits, cd/m2) | the indoor scene is pitch black with the outdoor camera settings; the sun is far too bright or the room lamps are invisible; bloom covers everything or nothing after changing a light |
