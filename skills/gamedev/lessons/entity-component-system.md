# Entity Component System (ECS)

Also called: ECS, Unity DOTS, DOTS, Mass Entity, MassEntity, flecs, EnTT, Bevy ECS, archetypes, IComponentData, IJobEntity, entities and components.

Entities are IDs, components are plain data, systems are loops. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/entity-component-system/

## Symptoms

- frame time grows linearly with unit count and the profiler shows cache misses in Update calls
- thousands of near-identical objects each with their own script and Update
- hitches when many entities change type at once (adding/removing components)
- crashes or skipped entities when systems destroy things while iterating
- stale handle bugs: a dead enemy's ID now controls a newly spawned one

## Use it when

Use for large numbers of similar simulated things: crowds, projectiles, particles that need gameplay logic, RTS units, boids, destructible debris. Also good when you need deterministic, easily serialized state (networking, rollback). Avoid as the only model for a small number of bespoke objects (bosses, UI, the player rig) where per-object scripting is clearer; hybrid setups are normal.

## Not when

Don't convert to ECS to fix a slowdown until a profiler shows the cost is spread across many similar objects. With under a few thousand entities the usual cause is one expensive loop (an O(n²) search, a per-frame allocation) that a local fix removes. ECS also fights engines built around scene nodes (Godot nodes, Unity GameObjects with MonoBehaviours) unless you use the engine's own ECS. Offer it as a later step when entity counts reach tens of thousands, and keep the player, UI and bosses in the normal object model.

## Targets and checks

Before converting, capture the slow frame in the profiler (Unity Profiler, Unreal Insights, Godot profiler) and write down the top cost; after, run a stress test at 1k, 10k and 100k entities and print milliseconds per system per frame. Cost should grow about linearly and the per-entity time should be clearly lower than the old version. Run old and new for 600 ticks with the same seed and compare a hash of final positions to prove behaviour matches. Count structural changes per frame (should be near zero in steady state), and test stale handles: destroy an entity, spawn another into the same slot, and assert the old ID is rejected. Runnable recipes: [determinism](../../game-verify/determinism.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Implement an archetype-style ECS: entities are 32-bit index + 32-bit generation IDs; each archetype owns a table with one tightly packed array per component type plus an entity array; a query caches the list of matching archetypes and iterates their arrays linearly. Structural changes (add/remove component, create/destroy) during iteration go into a command buffer that is played back at a sync point after the system finishes. Systems declare read/write access per component so a scheduler can run non-conflicting systems in parallel. Ship a debug view listing archetypes, entity counts and per-system time.

- **Unity:** Unity Entities (DOTS) with Burst and the Job System; author in GameObjects and bake to entities via subscenes. Use IJobEntity or SystemAPI.Query; use EntityCommandBuffer for structural changes, and IEnableableComponent for states that switch on and off often (no structural change). Keep MonoBehaviours for one-off objects and UI.
- **Unreal:** Mass (the MassEntity engine module plus the MassGameplay, MassAI and MassCrowd plugins): fragments are components, processors are systems, used by City Sample crowds and traffic. For gameplay actors, the regular Actor/Component model is still the default.
- **Godot:** No built-in ECS. Use servers directly (PhysicsServer3D, RenderingServer with MultiMesh) for thousands of things, or a GDExtension wrapper around flecs or EnTT. For most Godot games, nodes plus pooling are enough.

## Traps

Putting logic or references to other objects inside components, which brings back pointer chasing. Adding and removing tag components every frame in an archetype ECS, which moves entities between tables constantly. Creating or destroying entities in the middle of a query without a command buffer. Converting a whole small game to ECS for speed it never needed. Very fine-grained components that every system needs together, so you gain nothing but query overhead. Reusing entity IDs without a generation counter, so stale handles point at a new entity.

## In VR

VR has a hard frame budget (72-90 Hz on Quest/standalone, 90-144 Hz on PC VR, 90-120 Hz on PSVR2), so ECS is useful for crowds, debris and projectiles, especially on standalone mobile CPUs. Keep the player rig, hands and grabbed objects in the regular object model: they are few and need tight per-frame ordering with tracking data.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [ECS FAQ: Frequently asked questions about Entity Component Systems](https://github.com/SanderMertens/ecs-faq) (Sander Mertens, 2019). Clear definitions plus the archetype vs sparse-set vs bitset storage comparison, listing which engines use which.
- ['Overwatch' Gameplay Architecture and Netcode](https://www.gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and) (Timothy Ford (Blizzard), 2017). A shipped competitive shooter built on ECS; shows how systems, singleton components and netcode fit together.
- [Overwatch Gameplay Architecture and Netcode](https://www.youtube.com/watch?v=W3aieHjyNvw) (Timothy Ford (Blizzard), 2017). Free recording of the same talk.
- [Archetypes concepts](https://docs.unity3d.com/Packages/com.unity.entities@1.3/manual/concepts-archetypes.html) (Unity Technologies, 2024). How Unity stores entities with the same component set in 16 KiB chunks, and why structural changes cost a move.
- [Overview of Mass Entity in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/overview-of-mass-entity-in-unreal-engine) (Epic Games). Unreal's archetype-based ECS (fragments, processors) used for crowds and traffic.
- [ECS](https://bevy.org/learn/quick-start/getting-started/ecs/) (Bevy contributors, 2024). Short, readable introduction to entities, components, systems and queries in an engine that is ECS all the way down.
- [Data Locality](https://gameprogrammingpatterns.com/data-locality.html) (Robert Nystrom, 2014). Why contiguous arrays beat pointer chasing; the cache argument behind ECS.

Shipped games:

- **V Rising**: Adopting ECS early let a small team ship a persistent open world with thousands of interactive objects on PC and PS5. [V Rising: Behind the vampire realm built on 1,600 ECS systems](https://unity.com/resources/stunlock-studios-v-rising)
- **Overwatch**: An entity component system on a fixed tick made prediction and resimulation manageable: components hold state and no behavior, systems hold behavior and no state, and systems run in a set order. One-off state moved into singleton components. Large side effects such as impact effects are queued and created in one place later in the frame. ['Overwatch' Gameplay Architecture and Netcode](https://gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and)
