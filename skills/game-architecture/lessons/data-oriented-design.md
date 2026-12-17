# Data-oriented design and ECS

Also called: DOD, SoA, AoS, structure of arrays, array of structs, cache locality, cache misses, cache friendly code, Burst compiler, C# Job System, data locality, hot cold splitting.

A CPU is fast at arithmetic but slow at fetching memory that is not already in its cache. Object-oriented code often scatters the data one loop needs across many heap objects, so each update waits on memory. Data-oriented design starts from the data: put the fields one system reads next to each other in arrays (structure of arrays), process them in tight loops with no virtual calls, and the hardware prefetcher keeps the cache full. Entity Component System (ECS) frameworks build this in: entities are IDs, components are plain data stored in packed chunks by archetype, and systems are loops over the components they need. That is how V Rising runs about 1,600 systems over a persistent open world.

**Read first** [Data-Oriented Design and C++](https://www.youtube.com/watch?v=rX0ItVEVjHc) by Mike Acton (Insomniac Games). The talk that popularized DOD: the data and its transforms are the program, so design for how the hardware reads memory.

## When to use it

Large counts of similar entities: projectiles, crowds, particles, physics bodies, building pieces, AI agents; and any loop that shows memory stalls in the profiler. Overkill for UI, menus and unique gameplay scripts, where readability beats cache layout.

## When not to use it

Don't restructure code into arrays and jobs until a profile of a release build shows one loop over thousands of similar elements dominating the frame with cache misses or allocations. Code that runs once per frame, UI, menus and unique gameplay logic should stay readable object code. Below a few thousand items the cause is often an allocation or an O(n²) lookup, which a local fix removes. In engines built around nodes or MonoBehaviours, apply it only to the hot loop (MultiMesh, servers, Burst jobs).

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

When a system updates thousands of similar things per frame, store the fields it needs in contiguous arrays (or ECS components grouped by archetype), iterate linearly, keep hot and cold data apart, avoid per-element allocation and virtual dispatch, and use the engine's job system and burst/SIMD compilation for the loop. Profile cache misses and time per entity before and after; keep ordinary object code for one-off gameplay logic.

- **Unity:** Entities (IComponentData, ISystem, SystemAPI.Query, archetype chunks), Burst compiler, C# Job System with NativeArray/NativeList.
- **Unreal:** Mass Entity framework (fragments, tags, UMassProcessor, archetypes); Mass Crowd/Mass AI for large agent counts.
- **Godot:** No ECS: go straight to servers (RenderingServer, PhysicsServer3D), MultiMeshInstance3D and Packed*Array buffers to process data in flat arrays instead of per-node _process.

## Symptoms

- frame time grows linearly with entity count even when nothing happens
- the profiler shows cache misses and pointer chasing in Update loops
- thousands of MonoBehaviour/Actor ticks dominate the frame
- hard to multithread because every object touches every other
- adding a feature means deep inheritance changes

## Mistakes to avoid

Converting everything to ECS, including code that runs once per frame and gains nothing. Structural changes (adding or removing components) inside hot loops, which move entities between chunks. Storing big rarely-used fields next to hot ones. Measuring with a debug build, where the gains do not show. Keeping references between entities as pointers instead of IDs.

## Check that it worked

Profile an optimised build (release, IL2CPP or equivalent), not the editor in debug. Record milliseconds for the system at 1k, 10k and 100k elements before and after; per-element time should fall and scale about linearly. Check that garbage allocated inside the loop is 0 bytes per frame, and look at cache-miss counters if your platform tool exposes them (for example VTune or perf). Run old and new versions for 600 ticks with the same seed and compare the results to make sure behaviour did not change.

## In VR

VR has to render two views at 72–120 Hz (11 ms or less per frame), so moving simulation (crowds, debris, physics props) into tight data-oriented jobs often decides whether a scene holds frame rate on Quest. Keep per-hand and per-eye data in flat arrays too, because the same transforms run twice.

## Shipped games

- **V Rising**: Adopting ECS early let a small team ship a persistent open world with thousands of interactive objects on PC and PS5. [V Rising: Behind the vampire realm built on 1,600 ECS systems](https://unity.com/resources/stunlock-studios-v-rising)
- **Overwatch**: An ECS architecture with a fixed simulation tick made prediction, rollback and resimulation manageable in a competitive shooter. ['Overwatch' Gameplay Architecture and Netcode](https://gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and)

## Sources

- [Data-Oriented Design and C++](https://www.youtube.com/watch?v=rX0ItVEVjHc) (Mike Acton (Insomniac Games), 2014). The talk that popularized DOD: the data and its transforms are the program, so design for how the hardware reads memory.
- [Data-Oriented Design: Software Engineering for Limited Resources and Short Schedules](https://www.dataorienteddesign.com/dodbook/) (Richard Fabian, 2018, Whole book (free HTML edition)). Already cited per concept; listed here so it shows in the library.
- [Data-Oriented Design (Or Why You Might Be Shooting Yourself in The Foot With OOP)](https://gamesfromwithin.com/data-oriented-design) (Noel Llopis, 2009). A short, early explanation of why object-per-thing code is slow on modern CPUs and how batching by data fixes it.
- ['Overwatch' Gameplay Architecture and Netcode](https://gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and) (Timothy Ford (Blizzard), 2017). A shipped ECS: components as pure data, systems as behavior, and how that made the netcode simpler.
- [Entities overview](https://docs.unity3d.com/Packages/com.unity.entities@1.3/manual/index.html) (Unity Technologies, 2024). Archetypes, chunks, components and systems: a production ECS with a cache-friendly layout you can try right away.
- [V Rising: Behind the vampire realm built on 1,600 ECS systems](https://unity.com/resources/stunlock-studios-v-rising) (Unity Technologies / Stunlock Studios, 2024). A shipped PC and PS5 game built on DOTS, with subscene baking and tools so non-programmers could work in the ECS codebase.
- [Project Orion: C++ Co-op Action Roguelike in Unreal Engine 5](https://tomlooman.com/unreal-engine-sample-game-action-roguelike/) (Tom Looman, 2026). Small, readable data-oriented examples inside an actor-based game: thousands of coin pickups stored as plain arrays and drawn with one InstancedStaticMeshComponent (`URoguePickupSubsystem`), and data-oriented projectiles updated in a subsystem tick instead of as actors.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/data-oriented-design

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
