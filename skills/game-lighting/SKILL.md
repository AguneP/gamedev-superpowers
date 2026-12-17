---
name: game-lighting
description: "MUST read before adding lights or improving scene lighting in Unity, Unreal, Godot, three.js or custom renderers. Also when scenes look flat or dark. Covers exposure, shadow cost, image-based lighting, reflections, ambient occlusion, global illumination, lightmaps, area lights, light units, ray tracing and denoising. Use even for simple requests."
---

# Lighting & ray tracing

Shading many lights, bounce light, AO, reflections, ray and path tracing, and denoising.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Forward, deferred and clustered shading](lessons/lighting-models.md) (forward rendering, deferred rendering, Forward+, clustered forward, tiled deferred, G-buffer) | frame time jumps when a few more point lights are added; lights pop on and off as objects move between them; objects only receive the 4-8 nearest lights |
| [Ambient occlusion](lessons/ambient-occlusion.md) (AO, SSAO, HBAO, HBAO+, GTAO, XeGTAO) | objects look like they float above the ground; dark halos around characters against the sky or distant walls; corner darkening appears and disappears as the camera turns |
| [Reflections](lessons/reflections.md) (reflection probes, reflection captures, SSR, screen space reflections, planar reflections, cubemap reflections) | reflections in puddles disappear when looking down; reflections cut off at the edge of the screen; indoor floors reflect the bright sky |
| [Global illumination](lessons/global-illumination.md) (GI, indirect lighting, bounce lighting, light probes, Adaptive Probe Volumes, Lumen) | lighting looks flat and shadows are filled with one ambient color; characters look pasted on top of a nicely baked level; light leaks through walls into a dark room |
| [Lightmaps (baked lighting)](lessons/lightmaps.md) (light baking, Lightmass, GPU Lightmass, Progressive Lightmapper, LightmapGI, lightmap UV) | dark lines or light leaks along mesh seams and corners; blocky or blurry shadows that vary from wall to wall; moving characters look too bright or too dark against the level |
| [Real-time ray tracing](lessons/ray-tracing.md) (RTX, DXR, DirectX Raytracing, hardware ray tracing, BLAS, TLAS) | GPU frame time spikes when many skinned characters appear; ray-traced shadows look noisy or speckled; frame time scales with how many rough reflective surfaces are on screen |
| [Path tracing](lessons/path-tracing.md) (Monte Carlo path tracing, Monte Carlo rendering, unbiased rendering, RTXDI, ReSTIR, ReSTIR GI) | image is grainy and only clears up when the camera stops; bright single-pixel fireflies sparkle; small bright lights are lost in noise |
| [Ray tracing denoisers](lessons/denoising.md) (denoiser, NRD, NVIDIA Real-Time Denoisers, SVGF, ReBLUR, OptiX denoiser) | ghost trails behind moving characters in reflections or GI; a light switches off but the room fades to dark over a second; noisy halos appear around objects as they move (disocclusion) |
| [Image-based lighting](lessons/image-based-lighting.md) (SH lighting, spherical harmonics lighting, irradiance map, irradiance environment map, ambient probe, light probe) | indoor lighting looks flat and dull even with several lights; metal looks black or flat gray; interiors glow with outdoor sky light |
| [Area lights and light shapes](lessons/area-lights.md) (area light, Rect Light, rectangle light, Rectangular Area Light, tube light, capsule light) | highlights on glossy surfaces are tiny dots or missing; metal and plastic look fake under point lights; a window or tube light should reflect as a rectangle or a line |
| [Physical light units, color temperature and exposure](lessons/light-units.md) (lux, lumen, lumens, candela, nits, cd/m2) | the indoor scene is pitch black with the outdoor camera settings; the sun is far too bright or the room lamps are invisible; bloom covers everything or nothing after changing a light |
