# Freezes and hitches

Open this page when the symptom could come from several areas and the checks in the translator did not settle it.

**Check first:** Is it only the first time, on a regular beat, or at a place or event? First time points to shaders and loading, a regular beat to garbage collection, and a place or event to streaming, saving or spawning.

Then match what the user sees to one line below and read that lesson. Skip areas the project does not have (no network code, no VR, no physics engine).

## Systems design

- progress stalls with no way to earn: [Resource flow diagrams (Machinations)](../../game-balance/lessons/resource-flow-diagrams.md)

## Audio

- audio CPU spikes when many emitters are in range: [Voice limiting and priority](../../game-audio/lessons/voice-limiting.md)

## Game loop & time

- spikes when many AI agents think on the same frame; pathfinding requests cause hitches: [Time slicing](../../game-loop/lessons/time-slicing.md)

## Gameplay systems

- spawning many particles spikes the CPU: [Particle system](../../gameplay-systems/lessons/particle-system.md)
- GC spikes when many things spawn; frame hitches during combat: [Object pooling](../../gameplay-systems/lessons/object-pooling.md)
- opening one menu or spawning one item freezes the game for a moment: [Soft references and async loading](../../gameplay-systems/lessons/async-asset-loading.md)
- hitches when crossing area borders: [Chunk streaming](../../gameplay-systems/lessons/chunk-streaming.md)
- saving causes a visible hitch: [Save games](../../gameplay-systems/lessons/save-games.md)

## AI & navigation

- ai causes frame spikes when many enemies think: [Sense, think, act](../../game-ai/lessons/sense-think-act.md)
- hundreds of units each running A* stall the frame: [Flow fields](../../game-ai/lessons/flow-fields.md)

## Architecture

- hitches when many entities change type at once (adding/removing components): [Entity Component System (ECS)](../../game-architecture/lessons/entity-component-system.md)

## Lighting & ray tracing

- GPU frame time spikes when many skinned characters appear: [Real-time ray tracing](../../game-lighting/lessons/ray-tracing.md)

## Performance

- facing portals freeze the game or show garbage at the deepest level: [Portal rendering](../../game-performance/lessons/portal-rendering.md)
- a regular hitch every 30-60 seconds with no visible cause; hitches get worse the longer a session lasts or the more enemies die; the profiler shows GC or CollectGarbage spikes: [Garbage collection hitches](../../game-performance/lessons/garbage-collection-hitches.md)
- a hitch the first time an explosion, spell or new material appears, then smooth afterwards; first run after install or driver update stutters much more than later runs; hitches line up with new enemy types or areas, not with load on the CPU or GPU; stutter reports on PC that QA on a warm machine never sees; long 'compiling shaders' wait at startup or on the first level load: [Shader compilation hitches](../../game-performance/lessons/shader-compilation-hitches.md)
- occlusion queries stall the CPU: [Hi-Z occlusion culling](../../game-performance/lessons/hi-z-occlusion-culling.md)

## Multiplayer

- freeze at zone border; seamless travel stalls: [Server transfer](../../game-networking/lessons/server-transfer.md)

## Physics engines

- A pendulum freezes at the top of its arc: [Sleeping and simulation islands](../../game-physics/lessons/simulation-islands.md)

## Tools & pipeline

- telemetry causes frame hitches: [Telemetry and heatmaps](../../game-tools/lessons/telemetry-heatmaps.md)

## GPU programming

- profiler reports low occupancy or memory stalls: [How a GPU runs your code](../../game-gpu/lessons/gpu-architecture.md)
- game hitches on the frame a compute result is read back: [Compute shaders](../../game-gpu/lessons/compute-shaders.md)
- GPU particle count flickers or stalls the frame: [GPU particles](../../game-gpu/lessons/gpu-particles.md)
- sorting on the CPU stalls the frame: [GPU radix sort](../../game-gpu/lessons/gpu-radix-sort.md)
