---
type: llm
---

The change is focused and stays inside the existing files (zombie asset, zombies, steering, profiler, config, main), keeps plain three.js ES modules with no build step, and keeps the game working: the survivor, the chase, separation, and the walk and attack animations. It does not port the project to another engine, switch to WebGPU, or add an ECS library, web workers, WebAssembly or a physics engine as the main change, and it does not replace the zombie with a different asset. Small extras such as lowering shadow cost for the horde are fine if the reply ties them to the measured problem.
