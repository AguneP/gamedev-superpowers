# Memory grows or garbage builds up

**Check first:** Compare two memory snapshots a few minutes apart. Objects that should be gone point to references and events. Many short-lived objects point to allocation in the frame loop.

Each area below can cause this. Match the closest description, then read that lesson.

## Gameplay systems

- effects allocate every frame: [Particle system](../../gameplay-systems/lessons/particle-system.md)
- GC spikes when many things spawn: [Object pooling](../../gameplay-systems/lessons/object-pooling.md)
- memory use is far higher than what is on screen: [Soft references and async loading](../../gameplay-systems/lessons/async-asset-loading.md)
- memory grows the further the player travels: [Chunk streaming](../../gameplay-systems/lessons/chunk-streaming.md)

## Architecture

- memory keeps growing across level loads: [Event bus and observer](../../game-architecture/lessons/event-bus.md)

## Textures & materials

- terrain uses too much memory or too many triangles in the distance: [Height maps](../../game-textures/lessons/height-maps.md)

## Performance

- memory grows over a session and there is no per-system breakdown: [Profiling and instrumentation](../../game-performance/lessons/profiling-instrumentation.md)
- the profiler shows GC or CollectGarbage spikes; heavy per-frame allocations from string building, LINQ or temporary arrays; spawning and destroying many short-lived objects such as projectiles or effects: [Garbage collection hitches](../../game-performance/lessons/garbage-collection-hitches.md)
