---
name: gameplay-systems
description: "MUST read before building gameplay systems or fixing slow level loads and startup. Covers state machines, abilities, cooldowns, inventory, object pooling, particles, procedural noise, open world streaming, async asset loading and saves. Use even for simple requests."
---

# Gameplay systems

Organize behavior, reuse objects, stream worlds and save player progress.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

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
| [Chunk streaming](lessons/chunk-streaming.md) (world streaming, open world loading, level streaming, World Partition, streaming sources, additive scenes) | startup gets slower as the world grows; hitches when crossing area borders; memory grows the further the player travels |
| [Save games](lessons/save-games.md) (save system, save and load, serialization, savegame, PlayerPrefs, persistence) | opened chests or killed bosses reset after loading; a patch breaks existing saves; loading a save shows the default state for a frame before the saved state pops in |
| [Fixed-point math](lessons/fixed-point-math.md) (fixed point, fixed-point arithmetic, 16.16, fixed_t, FRACBITS, Q16.16) | objects teleport or wrap around when they go far from the origin; slow movement stops completely because small steps round to 0; replays diverge only between platforms or compiler settings |
