# Multicore physics

Also called: Jolt Physics, islands, union find, lock-free broadphase, job system, quad tree, large island splitting, graph coloring.

Islands, a broadphase that never locks, and the one big pile. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/multicore-physics/

## Symptoms

- physics only uses one core
- frame spikes when a level streams in
- raycasts stall waiting for the physics thread
- one big pile of boxes kills the frame rate even on 16 cores
- simulation gives different results with more threads

## Use it when

Engines do this already, so the job for most games is to stay out of its way: add and remove bodies in batches, keep static and moving objects in separate broadphase layers, and query from worker threads only through the engine's thread-safe calls. Write your own job system for physics when you own the physics, and profile first: under a few hundred active bodies the scheduling can cost more than the solve.

## Not when

Do not thread a small simulation: with a few dozen bodies the single-threaded solve is faster and simpler. Do not write a job system for physics on top of an engine that has one. Do not promise determinism across thread counts unless constraint order is fixed by ids.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- worker count: parallel phases only, until memory bandwidth saturates
- island size distribution: one big island serializes the solve
- job batch size: scheduling cost against balance
- broadphase layers: how much each query and rebuild touches
- batched body insertion: tree quality after streaming
- body lock granularity: how long game threads wait
- sleeping: how many bodies are in the step at all
- step rate: how many steps the frame pays for

## Shipping bar

What a shipped version does that a first working version leaves out: Lock-free broadphase updates with a tree rebuilt in the background, islands built during contact finding, large islands split into batches, and queries from other threads that hold a body lock only briefly.

Signs of the first-try version, to look for in a render or a run:
- one mutex around the physics world
- islands built by a single-threaded flood fill after collision
- one job per island
- bodies streamed in one at a time

Measured cost: On a PS5 with 13 worker threads, threads each lost about 0.5 ms waiting on one world lock and about 10 microseconds with 32 body mutexes.

From [Architecting Jolt Physics for 'Horizon Forbidden West'](https://jrouwe.nl/architectingjolt/ArchitectingJoltPhysics_Rouwe_Jorrit_Notes.pdf).

## Targets and checks

Run the same scene with 1, 2, 4 and 8 workers and record step time, the longest job and time waiting on locks. Add a scene that is one large pile. With determinism required, compare a hash of all body states after 1,000 steps across thread counts and across runs. Add and remove a streamed block of bodies while other threads raycast: no query may miss a body that exists, and no frame may spike. Runnable recipes: [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Capture a threaded profile of one physics step before changing anything, and name which of these is the long bar: broadphase, narrowphase, island building, solve, the largest single island, or game threads waiting on the physics lock. If owning the physics: run broadphase pairs and narrowphase as batched jobs; union bodies into islands lock-free as contacts appear (union by lowest active index, compare-exchange, atomic-min path compression), then number islands in one ascending pass; solve small islands as jobs, batching several per job; split an island above a threshold into batches in which no two constraints write the same dynamic body, with a serial batch for the rest, and synchronize between batches. For queries during the step, lock individual bodies for as short as copying shape and transform. Sort everything that affects results by stable ids, not by arrival order.

- **Unity:** Project Settings > Physics: Broadphase Type chooses sweep and prune, multibox pruning or automatic box pruning. Use the Profiler and the Physics Debug window to find the phase that costs.
- **Unreal:** Project Settings > Physics has Tick Physics Async with a fixed Async Fixed Time Step Size, both marked experimental, and Chaos has its own Default Threading Model setting.
- **Godot:** physics/3d/run_on_separate_thread moves the 3D physics server off the main thread and restricts API access to physics processing.

## Traps

Guarding the whole physics world with one mutex, so a raycast from the animation job waits for a body being added. Adding streamed bodies one at a time, which leaves a lopsided tree. Creating one job per tiny island, so scheduling outweighs solving. Expecting more cores to help a single large pile. Reading results in the order threads happened to finish, which changes the game from run to run. Counting threads as speedup: Guerrilla measured the step scaling to about 16 threads, where memory bandwidth ran out.

## In VR

A VR frame has little slack, so a physics step that only meets budget with every core busy will miss when the renderer needs them. Measure with rendering running.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Architecting Jolt Physics for 'Horizon Forbidden West'](https://jrouwe.nl/architectingjolt/ArchitectingJoltPhysics_Rouwe_Jorrit_Notes.pdf) (Jorrit Rouwe (Guerrilla), 2022). Slides with notes: the lock-free tree, the island builder and what both measured. Start here.
- [Jolt Physics architecture](https://github.com/jrouwe/JoltPhysics/blob/master/Docs/Architecture.md) (Jorrit Rouwe, 2024). The job graph of one step, broadphase layers, large island splitting and the rules for determinism.
- [Jolt IslandBuilder.cpp](https://github.com/jrouwe/JoltPhysics/blob/master/Jolt/Physics/IslandBuilder.cpp) (Jorrit Rouwe, 2024). The union and the final numbering as shipped.
- [Jolt LargeIslandSplitter.h](https://github.com/jrouwe/JoltPhysics/blob/master/Jolt/Physics/LargeIslandSplitter.h) (Jorrit Rouwe, 2024). When an island is large enough to split, and how the batches are stored.
- [Releasing Box2D 3.0](https://box2d.org/posts/2024/08/releasing-box2d-3.0/) (Erin Catto, 2024). How Box2D 3.0 removed single-threaded bottlenecks: persistent islands, a threaded broadphase and graph coloring.
- [Box2D documentation: Simulation](https://box2d.org/documentation/md_simulation.html) (Erin Catto, 2024). Worker counts, the task system hooks and what multithreaded determinism depends on.
- [Unity Manual: Physics settings](https://docs.unity3d.com/Manual/class-PhysicsManager.html) (Unity Technologies, 2024). What Unity's broadphase types and simulation modes do.

Shipped games:

- **Horizon Forbidden West**: Jolt splits physics work into jobs. Independent groups can make progress in parallel, while one large connected group needs a different scheduling strategy. [Architecting Jolt Physics for 'Horizon Forbidden West'](https://gdcvault.com/play/1027891/Canadian-Gaming-Technology-Conferences)
