# Memory grows or garbage builds up

Open this page when the symptom could come from several areas and the checks in the translator did not settle it.

**Check first:** Compare two memory snapshots a few minutes apart. Objects that should be gone point to references and events. Many short-lived objects point to allocation in the frame loop.

Then match what the user sees to one line below and read that lesson. Skip areas the project does not have (no network code, no VR, no physics engine).

## Origins

- A texture pack fits on disk but exceeds the device memory budget: [What fits in a console?](../../game-history/lessons/hardware-generations.md)

## 3D modeling

- texture memory over budget: [Texel density](../../game-art-3d/lessons/texel-density.md)
- texture memory over budget: [Trim sheets](../../game-art-3d/lessons/trim-sheets.md)

## Gameplay systems

- effects allocate every frame: [Particle system](../../gameplay-systems/lessons/particle-system.md)
- GC spikes when many things spawn: [Object pooling](../../gameplay-systems/lessons/object-pooling.md)
- memory use is far higher than what is on screen: [Soft references and async loading](../../gameplay-systems/lessons/async-asset-loading.md)
- memory grows the further the player travels: [Chunk streaming](../../gameplay-systems/lessons/chunk-streaming.md)

## Architecture

- memory keeps growing across level loads: [Event bus and observer](../../game-architecture/lessons/event-bus.md)
- allocation fails even though memory is free; garbage collector spikes every few seconds; memory fragmentation after long play sessions: [Memory arenas and pools](../../game-architecture/lessons/memory-arenas-and-pools.md)

## Textures & materials

- terrain uses too much memory or too many triangles in the distance: [Height maps](../../game-textures/lessons/height-maps.md)

## Performance

- memory grows over a session and there is no per-system breakdown: [Profiling and instrumentation](../../game-performance/lessons/profiling-instrumentation.md)
- the profiler shows GC or CollectGarbage spikes; heavy per-frame allocations from string building, LINQ or temporary arrays; spawning and destroying many short-lived objects such as projectiles or effects: [Garbage collection hitches](../../game-performance/lessons/garbage-collection-hitches.md)
- profiler shows high DRAM traffic or memory-bound passes: [Memory bandwidth budgets](../../game-performance/lessons/memory-bandwidth.md)

## Tools & pipeline

- rewind mechanic uses too much memory: [Replay systems](../../game-tools/lessons/replay-systems.md)

## Retro hardware tricks

- level art does not fit the tile or memory budget; texture memory is dominated by repeated or flat areas: [Tiles, deduplication and tile budgets](../../game-retro/lessons/tile-reuse.md)

## GPU programming

- profiler reports low occupancy or memory stalls: [How a GPU runs your code](../../game-gpu/lessons/gpu-architecture.md)
- compute shader gives right results with some item counts and garbage with others: [Compute shaders](../../game-gpu/lessons/compute-shaders.md)

## Animation

- animation files are too big or eat too much memory: [Skeletal animation and skinning](../../game-animation/lessons/skeletal-skinning.md)
- facial animation uses too much memory: [Blend shapes and facial animation](../../game-animation/lessons/facial-animation.md)
