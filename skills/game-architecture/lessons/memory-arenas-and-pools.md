# Memory arenas and pools

Also called: memory arena, linear allocator, bump allocator, frame allocator, pool allocator, fragmentation, Allocator.Temp, FMemStack, region allocation.

Allocate by lifetime: a frame arena that resets, pools for same-size objects. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/memory-arenas-and-pools/

## Symptoms

- allocation fails even though memory is free
- too many mallocs per frame
- garbage collector spikes every few seconds
- memory fragmentation after long play sessions
- use after free crash on a reused object

## Use it when

Use a frame arena for anything that dies within the frame: temporary strings, query results, command lists, scratch arrays in systems. Use a level or scene arena for data that lives exactly as long as a level. Use pools for many objects of one type created and destroyed often: bullets, particles, network messages, pathfinding nodes. Keep the general heap for rare, long-lived or variable-size data. In managed languages (C#, GDScript) the same idea is object pooling and reusing buffers to avoid garbage collector spikes.

## Do not use it when

Do not write custom allocators before a profiler shows allocation cost or fragmentation. Do not use an arena for data with unpredictable lifetimes; the rules will be broken. In managed engines, prefer the engine's pools and native containers to unsafe custom memory.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Replace per-frame heap traffic with lifetime-based allocators. FrameArena: one big block (size from profiling peak x 1.5), alloc(size, align) bumps an offset, reset() at end of frame, assert on overflow; double-buffer it if data must live into the next frame (GPU upload). LevelArena: reset on level unload. Pool<T>: fixed capacity array + intrusive free list, O(1) alloc/free, generation counters in handles to catch use-after-free. Track per-allocator high-water marks and print them. In debug builds, fill reset arenas with a pattern (0xCD) to expose dangling pointers.

- **Unity:** Use NativeArray with Allocator.Temp (frame) or TempJob (up to 4 frames) in jobs and Burst code; pool GameObjects with UnityEngine.Pool.ObjectPool<T>; avoid per-frame managed allocations (check GC Alloc in the Profiler).
- **Unreal:** FMemStack (FMemMark) is a scoped stack arena; TInlineAllocator and TFixedAllocator keep small arrays off the heap; use object pools for actors (or Mass entities). Track allocations with Memory Insights (-trace=memory).
- **Godot:** Engine memory is managed internally; in GDScript and C# reuse arrays and PackedArrays instead of creating them per frame, and pool nodes (hide and reuse) instead of instancing and freeing them often. In C++ modules, use your own arenas.

## Traps

Keeping a pointer into the frame arena past the end of the frame (caching it on an entity); give arena data a lifetime you can check, and fill reset memory with a pattern in debug. Ignoring alignment, which crashes or slows SIMD code on some platforms. Sizing arenas by guess instead of a measured high-water mark. A pool without handle generations, so a freed and reused slot is mistaken for the old object. Pooling objects that are created once, which only adds complexity.

## Check that it worked

Count heap allocations per frame (Unity Profiler GC Alloc, Unreal Memory Insights, a malloc hook in C++); target 0 in steady gameplay. Record each arena's high-water mark over a long session and size it with margin. Run a long soak test and track the largest free block over time; it should not shrink.

## In VR

VR frame budgets (11 ms at 90 Hz) leave no room for allocator stalls or garbage collector pauses; a 3 ms GC spike is a dropped frame the player feels. Treat zero per-frame heap allocations as a requirement in VR.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Fast allocation and deallocation of memory based on object lifetimes](https://doi.org/10.1002/spe.4380200104) (David R. Hanson, 1990). The arena idea in print: group allocations by lifetime and free each group at once, with measurements against malloc.
- [Untangling Lifetimes: The Arena Allocator](https://www.rfleury.com/p/untangling-lifetimes-the-arena-allocator) (Ryan Fleury, 2022). A clear modern argument for arenas: how they simplify code and ownership, not only speed it up.
- [Memory Allocation Strategies](https://www.gingerbill.org/series/memory-allocation-strategies/) (Ginger Bill, 2019). A series with complete code for linear, stack, pool and free-list allocators, including alignment.
- [Parallelizing the Naughty Dog Engine Using Fibers](https://www.gdcvault.com/play/1022186/Parallelizing-the-Naughty-Dog-Engine) (Christian Gyrling, 2015). Shipped engine memory design: tagged per-frame heaps that are freed in bulk once the frames using them are done.
- [Allocator overview](https://docs.unity3d.com/Packages/com.unity.collections@2.5/manual/allocator-overview.html) (Unity Technologies, 2024). Allocator.Temp, TempJob and Persistent in Unity's Collections package: lifetime-based allocators exposed to C#.
