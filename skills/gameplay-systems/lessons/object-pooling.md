# Object pooling

A machine gun that fires ten times a second creates and throws away ten bullets a second. In C# or JavaScript the thrown-away ones pile up until the garbage collector stops the game to clean them. A pool makes all the bullets at load time. Firing takes one that is asleep, and hitting something puts it back to sleep. The top gun in the demo stutters whenever the collector runs. The bottom one creates nothing while you play.

## When to use it

Use it for things that come and go many times a second: bullets, hit effects, damage numbers, sounds, rows in a long list. Skip it for things created once per level. Measure first in C++ or Rust, where freeing memory does not pause the game and the gain is smaller.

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

## In VR

A GC spike is a dropped frame in the headset. Pool projectiles, impact effects, decals and audio sources, and pre-warm pools during loading screens.

## Sources

- [Game Programming Patterns](https://gameprogrammingpatterns.com/object-pool.html) (Robert Nystrom, 2014, Object Pool chapter). Free-list pools, fragmentation, what to do when the pool is empty, and when NOT to pool.
- [ObjectPool<T>](https://docs.unity3d.com/ScriptReference/Pool.ObjectPool_1.html) (Unity Scripting API, 2024). Built-in pool with create/get/release/destroy callbacks and a max size.
- [Game Engine Architecture, 3rd ed.](https://www.gameenginebook.com/) (Jason Gregory (Naughty Dog), 2018, Memory management chapter (pool allocators)). Engine-level pool allocators and why fixed-size blocks avoid fragmentation.
- [Project Orion: C++ Co-op Action Roguelike in Unreal Engine 5](https://tomlooman.com/unreal-engine-sample-game-action-roguelike/) (Tom Looman, 2026). Working actor pool: monster corpses (`ARogueMonsterCorpse`) are pre-spawned during the load screen and parked, and game code asks the pool for one instead of spawning.
- [Taking back control of Garbage Collection in Unreal Engine](https://tomlooman.com/unreal-engine-garbage-collection-subsystem/) (Tom Looman, 2026). Explains why pooling matters in Unreal beyond spawn cost: every destroyed actor or temporary UObject is garbage the collector must later process, which shows up as a GC hitch.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/object-pooling
