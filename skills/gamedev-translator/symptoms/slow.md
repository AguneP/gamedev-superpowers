# Low frame rate

Open this page when the symptom could come from several areas and the checks in the translator did not settle it.

**Check first:** Measure before you change anything. Lower the resolution: if the frame rate rises, the GPU is the limit, otherwise the CPU is. Then find what the cost grows with.

Then match what the user sees to one line below and read that lesson. Skip areas the project does not have (no network code, no VR, no physics engine).

## Systems design

- late-game resources grow without bound: [Resource flow diagrams (Machinations)](../../game-balance/lessons/resource-flow-diagrams.md)

## Audio

- dozens of raycasts per sound every frame show up in the profiler: [Sound occlusion and obstruction](../../game-audio/lessons/sound-occlusion.md)
- audio CPU spikes when many emitters are in range: [Voice limiting and priority](../../game-audio/lessons/voice-limiting.md)

## Game loop & time

- frame rate drops but you don't know why; CPU and GPU both look busy: [Frame budget](../../game-loop/lessons/frame-budget.md)
- cost scales with agent count: [Time slicing](../../game-loop/lessons/time-slicing.md)
- Aim lags behind the mouse when the GPU queue fills: [From click to photon](../../game-loop/lessons/input-latency.md)
- A replay awards a pickup to the wrong player on another CPU: [Deterministic simulation](../../game-loop/lessons/simulation-determinism.md)

## Collisions & queries

- collision or proximity checks scale as N²; 'find enemies near me' is slow; frame time grows with object count: [Spatial partitioning](../../game-collision/lessons/spatial-partitioning.md)

## Gameplay systems

- Jump fires twice when two bound buttons overlap: [Input actions and bindings](../../gameplay-systems/lessons/input-actions.md)
- spawning many particles spikes the CPU: [Particle system](../../gameplay-systems/lessons/particle-system.md)
- Instantiate/Destroy shows in the profiler: [Object pooling](../../gameplay-systems/lessons/object-pooling.md)
- startup gets slower as the world grows: [Chunk streaming](../../gameplay-systems/lessons/chunk-streaming.md)

## AI & navigation

- paths are slow to compute: [A* pathfinding](../../game-ai/lessons/pathfinding.md)
- AI tick is expensive with many NPCs: [Behavior trees and utility AI](../../game-ai/lessons/behavior-trees.md)
- pathfinding cost grows with unit count instead of with goal count: [Flow fields](../../game-ai/lessons/flow-fields.md)
- pathfinding is slow on a big map: [Navigation mesh generation](../../game-ai/lessons/navmesh-generation.md)
- crowd avoidance is slow with many agents: [Reciprocal collision avoidance (RVO/ORCA)](../../game-ai/lessons/rvo-crowd-avoidance.md)

## Architecture

- the profiler shows many small Update calls taking a large share of the frame: [Update order and tick groups](../../game-architecture/lessons/update-order-and-tick-groups.md)
- frame time grows linearly with entity count even when nothing happens; the profiler shows cache misses and pointer chasing in Update loops: [Data-oriented design and ECS](../../game-architecture/lessons/data-oriented-design.md)
- frame time grows linearly with unit count and the profiler shows cache misses in Update calls: [Entity Component System (ECS)](../../game-architecture/lessons/entity-component-system.md)

## 3D graphics

- GPU time dominated by pixel cost: [Fragment shader](../../game-rendering/lessons/fragment-shader.md)

## Textures & materials

- hundreds of draw calls for sprites or UI: [Texture atlas](../../game-textures/lessons/texture-atlas.md)
- terrain uses too much memory or too many triangles in the distance: [Height maps](../../game-textures/lessons/height-maps.md)

## Lighting & ray tracing

- frame time jumps when a few more point lights are added; high GPU bandwidth even with simple materials: [Forward, deferred and clustered shading](../../game-lighting/lessons/lighting-models.md)
- GPU frame time spikes when many skinned characters appear; frame time scales with how many rough reflective surfaces are on screen; foliage makes ray tracing much slower: [Real-time ray tracing](../../game-lighting/lessons/ray-tracing.md)
- global illumination cost grows with the number of lights: [Radiance cascades](../../game-lighting/lessons/radiance-cascades.md)

## Performance

- the game is slow but the GPU usage is low; frame rate drops in crowded scenes only: [CPU-bound or GPU-bound: where did my frame go](../../game-performance/lessons/cpu-vs-gpu-bound.md)
- render thread / CPU-bound with a cheap GPU frame; thousands of draw calls for repeated props; SetPass calls high in Unity stats: [Draw calls](../../game-performance/lessons/draw-calls.md)
- culling cost itself is high: [Frustum culling](../../game-performance/lessons/frustum-culling.md)
- GPU-bound when smoke or particles fill the screen; frame drops when close to transparent effects; fill rate bound on high resolutions: [Overdraw](../../game-performance/lessons/overdraw.md)
- too many triangles in the distance: [Level of detail](../../game-performance/lessons/level-of-detail.md)
- frame drops but nobody can say which system causes them; the profiler shows one large Tick or Update block with nothing named inside: [Profiling and instrumentation](../../game-performance/lessons/profiling-instrumentation.md)
- GPU-bound at native resolution; frame rate drops in heavy scenes only: [Render scale and dynamic resolution](../../game-performance/lessons/render-scale.md)
- draw calls stay high in interiors and cities even though little is visible; frame time does not drop when looking at a wall: [Occlusion culling](../../game-performance/lessons/occlusion-culling.md)
- the frame cost barely drops when walking into a small closed room: [Potentially visible sets (PVS)](../../game-performance/lessons/potentially-visible-sets.md)
- frame time doubles whenever a portal is on screen: [Portal rendering](../../game-performance/lessons/portal-rendering.md)
- one CPU core is busy while the rest are idle: [Multithreading and job systems](../../game-performance/lessons/multithreading.md)
- the frame is slow but i do not know which pass costs the most; gpu bound at native resolution but the cpu profiler shows nothing; i optimized a shader and the frame time did not change; stat unit shows the gpu near the frame time and i need to know why: [GPU frame captures](../../game-performance/lessons/gpu-frame-captures.md)
- a simple post effect got much slower at 4K; the game is slow on handhelds or phones but fine on desktop; GPU time does not drop when shaders get cheaper; G-buffer pass is expensive; profiler shows high DRAM traffic or memory-bound passes: [Memory bandwidth budgets](../../game-performance/lessons/memory-bandwidth.md)
- objects behind walls still cost draw calls; occlusion queries stall the CPU; frame time does not drop indoors: [Hi-Z occlusion culling](../../game-performance/lessons/hi-z-occlusion-culling.md)
- pixel shading cost dominates the GPU frame; 4K output is too expensive: [Variable rate shading](../../game-performance/lessons/variable-rate-shading.md)
- GPU-driven culling is per object and too coarse; need to generate geometry on the GPU: [Meshlets and mesh shaders](../../game-performance/lessons/mesh-shaders.md)
- tiny triangles make the GPU slow: [Virtualized geometry (Nanite)](../../game-performance/lessons/virtualized-geometry.md)

## VR

- CPU render thread doubles in VR; draw calls twice as high as the flat build: [Single-pass stereo](../../game-vr/lessons/single-pass-stereo.md)
- GPU-bound in VR even though the scene is simple; standalone headset too hot or dropping frames on fill-rate heavy scenes: [Foveated rendering](../../game-vr/lessons/foveated-rendering.md)
- VR frame rate drops: [VR frame budgets](../../game-vr/lessons/vr-frame-budget.md)

## Procedural generation

- i reroll levels until one is valid and it is slow: [Room templates (Spelunky-style)](../../game-procgen/lessons/room-templates.md)

## Retro hardware tricks

- distant trees or buildings cost too many triangles; fixed-camera game looks flat or too expensive to render: [Pre-rendered views and impostors](../../game-retro/lessons/prerendered-views.md)

## GPU programming

- a shader got slower after removing math; GPU utilization is high but throughput is low; compute shader is slower than the CPU version; branchy shader is much slower than expected; profiler reports low occupancy or memory stalls: [How a GPU runs your code](../../game-gpu/lessons/gpu-architecture.md)
- a cpu loop over tens of thousands of particles, agents or vertices dominates the frame; data already lives on the gpu but is copied to the cpu and back every frame; compute pass is slower than the cpu loop it replaced: [Compute shaders](../../game-gpu/lessons/compute-shaders.md)
- webgl2 build is cpu-bound by draw calls and state changes; navigator.gpu is undefined on some players' devices: [WebGPU for games](../../game-gpu/lessons/webgpu.md)
- particle update takes several milliseconds on the CPU; uploading particle positions every frame is slow; GPU particle count flickers or stalls the frame: [GPU particles](../../game-gpu/lessons/gpu-particles.md)
- need to pack live items without a CPU round trip; GPU scan gives wrong results at tile boundaries; compaction is the slowest pass in a GPU pipeline; need per-item output offsets on the GPU: [Parallel prefix sum (scan)](../../game-gpu/lessons/parallel-prefix-sum.md)
- GPU profiler shows units idle during shadow or depth passes; async compute made the frame slower; frame time did not improve after moving work to a compute queue: [Async compute](../../game-gpu/lessons/async-compute.md)
- sorting on the CPU stalls the frame; GPU sort result is almost sorted but wrong: [GPU radix sort](../../game-gpu/lessons/gpu-radix-sort.md)
- render thread is saturated by draw calls and culling while the gpu is not busy; culling tens of thousands of instances takes milliseconds on the cpu; draw calls grow with the number of objects even after instancing; frame time is dominated by triangles smaller than a pixel; dense city or forest scene runs out of draw call budget: [GPU-driven rendering](../../game-gpu/lessons/gpu-driven-rendering.md)

## Shaders & post-processing

- raymarched scene is slow or noisy at the edges: [Raymarching signed distance fields](../../game-shaders/lessons/raymarching-sdf.md)

## Animation

- skinned characters are expensive on the cpu or gpu: [Skeletal animation and skinning](../../game-animation/lessons/skeletal-skinning.md)

## Materials & surfaces

- frame time rises when many decals overlap or one decal covers the screen: [Decals](../../game-materials/lessons/decals.md)

## Environment rendering

- rain particles are too expensive: [Rain, snow and wet weather](../../game-environment/lessons/weather-effects.md)
- forests cost too many triangles: [Vegetation impostors](../../game-environment/lessons/vegetation-impostors.md)
