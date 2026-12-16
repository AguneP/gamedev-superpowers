---
name: game-lighting
description: "Use when choosing or debugging lighting: forward or deferred shading, ambient occlusion, reflections, global illumination, lightmaps, ray tracing and denoising."
---

# Lighting & ray tracing

Shading many lights, bounce light, AO, reflections, ray and path tracing, and denoising.

Find the closest match below and read that lesson. Each one has an implementation spec with starting values, notes for Unity, Unreal and Godot, common mistakes and sources.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

| Lesson | Read it when |
| --- | --- |
| [Forward, deferred and clustered shading](lessons/lighting-models.md) | frame time jumps when a few more point lights are added; lights pop on and off as objects move between them; objects only receive the 4-8 nearest lights |
| [Ambient occlusion](lessons/ambient-occlusion.md) | objects look like they float above the ground; dark halos around characters against the sky or distant walls; corner darkening appears and disappears as the camera turns |
| [Reflections](lessons/reflections.md) | reflections in puddles disappear when looking down; reflections cut off at the edge of the screen; indoor floors reflect the bright sky |
| [Global illumination](lessons/global-illumination.md) | shadowed areas are flat, uniformly dark or a single ambient color; characters look pasted on top of a nicely baked level; light leaks through walls into a dark room |
| [Lightmaps (baked lighting)](lessons/lightmaps.md) | dark lines or light leaks along mesh seams and corners; blocky or blurry shadows that vary from wall to wall; moving characters look too bright or too dark against the level |
| [Real-time ray tracing](lessons/ray-tracing.md) | GPU frame time spikes when many skinned characters appear; ray-traced shadows look noisy or speckled; frame time scales with how many rough reflective surfaces are on screen |
| [Path tracing](lessons/path-tracing.md) | image is grainy and only clears up when the camera stops; bright single-pixel fireflies sparkle; small bright lights are lost in noise |
| [Ray tracing denoisers](lessons/denoising.md) | ghost trails behind moving characters in reflections or GI; a light switches off but the room fades to dark over a second; noisy halos appear around objects as they move (disocclusion) |
