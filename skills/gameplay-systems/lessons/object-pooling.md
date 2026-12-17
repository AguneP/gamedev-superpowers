# Object pooling

Also called: pooling, object pool, ObjectPool, bullet pool, spawn pool, recycling objects, avoid Instantiate, avoid Destroy, queue_free, pre-spawn, instantiate hitches, actor pooling.

A machine gun that fires ten times a second creates and throws away ten bullets a second. In C# or JavaScript the thrown-away ones pile up until the garbage collector stops the game to clean them. A pool makes all the bullets at load time. Firing takes one that is asleep, and hitting something puts it back to sleep. The top gun in the demo stutters whenever the collector runs. The bottom one creates nothing while you play.

**Read first** [Game Programming Patterns](https://gameprogrammingpatterns.com/object-pool.html) by Robert Nystrom. Free-list pools, fragmentation, what to do when the pool is empty, and when NOT to pool.

## When to use it

Use it for things that come and go many times a second: bullets, hit effects, damage numbers, sounds, rows in a long list. Skip it for things created once per level. Measure first in C++ or Rust, where freeing memory does not pause the game and the gain is smaller.

## When not to use it

Pooling fixes repeated short garbage-collection or instantiate spikes during play: things created and destroyed many times a second, such as bullets, hit effects and damage numbers. It does not fix a one-time freeze on first use or at load time. That is asset loading (large textures, scenes, meshes read when first needed), where async loading and preloading fix it, or shader compilation, where a warm-up fixes it. A pool of objects whose assets are not loaded stalls just the same. Tell them apart: if the stall happens only the first time and the profiler shows load, deserialize or texture upload, do not pool; if it repeats and the profiler shows GC.Alloc growth, Instantiate or Destroy cost or GC spikes, pool. Also skip it for things made once per level, for C++ or Rust code with no collector pause, and for spawn rates of a few per second.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Create the expected maximum at load time. To spawn, take an inactive object, reset every field and activate it. To despawn, deactivate it and return it. Decide what happens when the pool is empty: skip the spawn, take over the oldest object, or grow and log a warning. Record the highest count used so you can size the pool.

- **Unity:** UnityEngine.Pool.ObjectPool<T>; reset state in actionOnGet; prefer SetActive over Destroy. Turn on Incremental GC as a second line of defense.
- **Unreal:** No generic actor pool; write one (hide, disable collision and tick, park at a fixed spot) and pre-spawn during loading. Project Orion has a reference implementation. Pooling also cuts garbage for the UObject GC. Niagara has its own component pooling (Pooling Method on spawn).
- **Godot:** Manual pools: remove_child / add_child or set process_mode = DISABLED and hide, instead of queue_free().

## Symptoms

- GC spikes when many things spawn
- Instantiate/Destroy shows in the profiler
- frame hitches during combat

## Mistakes to avoid

Resetting the position but not the rest, so a new bullet appears with an old trail, an old target or half its life gone. Returning the same object twice, which hands it to two owners. Keeping a reference to a missile after it went back, and then following whatever it became. Making the pool huge just in case and paying for memory nobody uses.

## Check that it worked

Run a stress test at your highest expected spawn rate (for example 500 spawns per second) for 60 s. After warm-up, assert Instantiate calls are 0, GC allocation per frame is near 0 B and no frame is above 2x the median. Compare GC collection count and allocated bytes per minute before and after. Log the pool's high-water mark and assert it never exceeds the pool size and 'pool empty' events are 0 in normal play. Correctness test: return an object twice and assert it is ignored, and compare every field of a reused object against a fresh one.

## In VR

A GC spike is a dropped frame in the headset. Pool projectiles, impact effects, decals and audio sources, and pre-warm pools during loading screens.

## Sources

- [Game Programming Patterns](https://gameprogrammingpatterns.com/object-pool.html) (Robert Nystrom, 2014, Object Pool chapter). Free-list pools, fragmentation, what to do when the pool is empty, and when NOT to pool.
- [ObjectPool<T>](https://docs.unity3d.com/ScriptReference/Pool.ObjectPool_1.html) (Unity Scripting API, 2024). Built-in pool with create/get/release/destroy callbacks and a max size.
- [Game Engine Architecture, 3rd ed.](https://www.gameenginebook.com/) (Jason Gregory (Naughty Dog), 2018, Section 6.2 Memory Management (pool allocators)). Engine-level pool allocators and why fixed-size blocks avoid fragmentation.
- [Project Orion: C++ Co-op Action Roguelike in Unreal Engine 5](https://tomlooman.com/unreal-engine-sample-game-action-roguelike/) (Tom Looman, 2026). Working actor pool: monster corpses (`ARogueMonsterCorpse`) are pre-spawned during the load screen and parked, and game code asks the pool for one instead of spawning.
- [Taking back control of Garbage Collection in Unreal Engine](https://tomlooman.com/unreal-engine-garbage-collection-subsystem/) (Tom Looman, 2026). Explains why pooling matters in Unreal beyond spawn cost: every destroyed actor or temporary UObject is garbage the collector must later process, which shows up as a GC hitch.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/object-pooling

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
