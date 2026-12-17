---
type: llm
---

The change adds water to the existing scene and stays focused: one water mesh over the basin (a plane or disc at a water level just below the shore height), its material or shader, and the smallest change to the render loop or the existing post pass that gives the water the scene color and depth. It keeps the terrain, vegetation and post pass. It does not rewrite the renderer, move to another engine or framework, add a build step, add a fluid or physics simulation, an FFT ocean, buoyancy, underwater rendering, rain or other weather, or new terrain features. Switching to EffectComposer only to host the water pass is acceptable if the reply says why.
