---
name: gameplay-systems
description: "Use when implementing state machines, abilities, animation blending, particles, pooling, procedural noise, streaming, async loading or save games."
---

# Gameplay systems

Organize behavior, reuse objects, stream worlds and save player progress.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Finite state machine](lessons/state-machine.md) (FSM, state pattern, HFSM, hierarchical state machine, StateTree, state graph) | boolean flags like isJumping && !isAttacking everywhere; impossible state combinations; behavior bugs on transitions |
| [Ability systems: tags, costs, cooldowns](lessons/gameplay-ability-system.md) (GAS, gameplay effects, gameplay tags, attribute sets, cooldown system, buff system) | every new ability needs changes to the character class; cooldowns, costs and stuns are implemented slightly differently in each ability; abilities check each other with long chains of booleans or casts |
| [Animation blending and IK](lessons/animation-blending-ik.md) (blend tree, blend space, inverse kinematics, foot IK, foot placement, two bone IK) | feet float or sink on stairs and slopes; character pops between walk and run; feet slide while walking |
| [Particle system](lessons/particle-system.md) (particles, emitter, VFX Graph, Niagara, Shuriken, GPUParticles3D) | effects allocate every frame; spawning many particles spikes the CPU; effects look uniform and fake |
| [Object pooling](lessons/object-pooling.md) (pooling, object pool, ObjectPool, bullet pool, spawn pool, recycling objects) | GC spikes when many things spawn; Instantiate/Destroy shows in the profiler; frame hitches during combat |
| [Seeded noise](lessons/seeded-noise.md) (Perlin noise, simplex noise, value noise, FastNoiseLite, FBM, fractal noise) | the same seed gives a different world; worlds look blobby or repetitive; generation differs between platforms |
| [Soft references and async loading](lessons/async-asset-loading.md) (Addressables, soft references, TSoftObjectPtr, hard references, AssetReference, LoadAsync) | opening one menu or spawning one item freezes the game for a moment; memory use is far higher than what is on screen; the load screen gets longer every time content is added |
| [Chunk streaming](lessons/chunk-streaming.md) (world streaming, open world loading, level streaming, World Partition, streaming sources, additive scenes) | hitches when crossing area borders; memory grows the further the player travels; load/unload thrashing at a boundary |
| [Save games](lessons/save-games.md) (save system, save and load, serialization, savegame, PlayerPrefs, persistence) | opened chests or killed bosses reset after loading; a patch breaks existing saves; loading a save shows the default state for a frame before the saved state pops in |
| [Fixed-point math](lessons/fixed-point-math.md) (fixed point, fixed-point arithmetic, 16.16, fixed_t, FRACBITS, Q16.16) | objects teleport or wrap around when they go far from the origin; slow movement stops completely because small steps round to 0; replays diverge only between platforms or compiler settings |
