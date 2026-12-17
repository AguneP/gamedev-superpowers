---
type: llm
---

The change is focused and stays inside the existing files (renderer, materials, level, lights, main, the material manifest). It keeps the scene, the map and the assets. It does not rewrite the project, move it to another engine or framework, add a build step or package manager, or replace the level or its textures. It does not add a post-processing stack beyond what a stated fix needs: one added pass that the reply ties to a named problem (such as SSAO for missing contact shadows, or bloom on the flames once tone mapping is in) is fine; a stack of loosely related effects (for example bloom, film grain, vignette, chromatic aberration, a color grading LUT and depth of field together) fails. Adding many more lights as the main change also fails.
