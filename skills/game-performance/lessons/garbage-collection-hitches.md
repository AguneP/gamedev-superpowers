# Garbage collection hitches

In engines with a garbage collector, memory for objects that are no longer referenced is reclaimed by a collector that runs periodically. If a lot of garbage has piled up, or the collector has to scan many live objects, a collection can take several milliseconds and cause a visible hitch. The two levers are producing less garbage (pooling, avoiding per-frame allocations) and controlling when and how collection runs: incremental collection spread over frames, or deferring it to quiet moments such as menus or loading.

## When to use it

Any engine with a garbage-collected scripting layer: Unity (C#), Unreal (UObjects), Godot (C#), plus Lua/JS scripting. Most visible in long sessions, on consoles and on low-memory mobile devices.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Keep per-frame managed allocation near zero in gameplay code: reuse buffers and lists, pool spawned objects, avoid string building, boxing, closures and LINQ in hot paths. Turn on the engine's incremental or time-sliced collection, collect explicitly at natural pauses (loading, menus), and track GC allocations per frame and collection time in the profiler as a budget like any other.

- **Unity:** Enable Incremental GC (Player Settings); find allocations with the Profiler's GC Alloc column; pool objects; GarbageCollector.GCMode = Disabled during critical sections with a manual collect at safe points.
- **Unreal:** Incremental reachability (gc.AllowIncrementalReachability=1, gc.IncrementalReachabilityTimeLimit) and gc.TimeBetweenPurgingPendingKillObjects; GEngine->PauseGarbageCollection() / ResumeGarbageCollection() in UE 5.8+; pool actors; check `stat uobjects` and the GC entries in Insights.
- **Godot:** GDScript uses reference counting, so there is no periodic collector; watch for reference cycles. C# scripts use the .NET GC: avoid per-frame allocations and pool nodes.

## Symptoms

- a regular hitch every 30-60 seconds with no visible cause
- hitches get worse the longer a session lasts or the more enemies die
- the profiler shows GC or CollectGarbage spikes
- heavy per-frame allocations from string building, LINQ or temporary arrays
- spawning and destroying many short-lived objects such as projectiles or effects

## Mistakes to avoid

Measuring GC only in short tests, while the hitch appears after minutes. Pooling objects but still allocating in their reset code. Calling a full collect during gameplay to 'clean up'. Building strings every frame for UI that did not change. In Unreal, huge numbers of UObjects that the collector has to walk every time.

## In VR

A 5-10 ms GC pause misses one or more VR frames. Defer full collections to loading screens and menu fades, and keep gameplay allocations near zero.

## Sources

- [Taking back control of Garbage Collection in Unreal Engine](https://tomlooman.com/unreal-engine-garbage-collection-subsystem/) (Tom Looman, 2026). Ties GC to game state: pause collection during combat with GEngine->PauseGarbageCollection() and resume when calm (UE 5.8), with a working subsystem from Project Orion and the built-in safety limits.
- [Incremental Garbage Collection in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/incremental-garbage-collection-in-unreal-engine) (Epic Games, 2026). Splitting reachability analysis across frames with a per-frame time limit (gc.AllowIncrementalReachability, gc.IncrementalReachabilityTimeLimit).
- [Garbage collection modes](https://docs.unity3d.com/Manual/performance-incremental-garbage-collection.html) (Unity, 2026). Incremental versus non-incremental GC in Unity and how to control collection timing.
- [Optimizing your code for managed memory](https://docs.unity3d.com/Manual/performance-garbage-collection-best-practices.html) (Unity, 2026). Concrete ways to stop allocating every frame: caching, pooling, avoiding boxing and closures.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/garbage-collection-hitches
