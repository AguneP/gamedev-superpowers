---
name: gameplay-systems
description: "Gameplay systems: state machines, abilities and cooldowns, animation blending and IK, particles, object pooling, seeded noise, async asset loading, open-world chunk streaming, save games and fixed-point math. Use when building these systems, or when level loads, startup or a menu freeze while assets load. Use it for small changes too: the lessons list starting values and engine traps. Not for a low frame rate in general (use game-performance)."
---

# Gameplay systems

Route inputs, select cameras, reuse objects, stream worlds, migrate saves and run scripts.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [performance](../game-verify/performance.md), [determinism](../game-verify/determinism.md); per engine: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson. Not for a low frame rate in general (use game-performance).

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Input actions and bindings](lessons/input-actions.md) (action mapping, input context, pressed edge) | Jump fires twice when two bound buttons overlap; Releasing a gamepad button cancels a held keyboard action |
| [Finite state machine](lessons/state-machine.md) (FSM, state pattern, HFSM, hierarchical state machine, StateTree, state graph) | boolean flags like isJumping && !isAttacking everywhere; impossible state combinations; behavior bugs on transitions |
| [Camera selection and blending](lessons/camera-system.md) (camera priority, view target, virtual camera) | A cinematic interrupted halfway jumps back toward the player before moving on; Two active cameras fight for the last update |
| [Particle system](lessons/particle-system.md) (particles, emitter, VFX Graph, Niagara, Shuriken, GPUParticles3D) | effects allocate every frame; spawning many particles spikes the CPU; effects look uniform and fake |
| [Object pooling](lessons/object-pooling.md) (pooling, object pool, ObjectPool, bullet pool, spawn pool, recycling objects) | GC spikes when many things spawn; Instantiate/Destroy shows in the profiler; frame hitches during combat |
| [Seeded noise](lessons/seeded-noise.md) (Perlin noise, simplex noise, value noise, FastNoiseLite, FBM, fractal noise) | the same seed gives a different world; worlds look blobby or repetitive; generation differs between platforms |
| [Ability systems: tags, costs, cooldowns](lessons/gameplay-ability-system.md) (GAS, gameplay effects, gameplay tags, attribute sets, cooldown system, buff system) | every new ability needs changes to the character class; cooldowns, costs and stuns are implemented slightly differently in each ability; abilities check each other with long chains of booleans or casts |
| [Animation blending and IK](lessons/animation-blending-ik.md) (blend tree, blend space, inverse kinematics, foot IK, foot placement, two bone IK) | feet float or sink on stairs and slopes; character pops between walk and run; feet slide while walking |
| [Soft references and async loading](lessons/async-asset-loading.md) (Addressables, soft references, TSoftObjectPtr, hard references, AssetReference, LoadAsync) | opening one menu or spawning one item freezes the game for a moment; memory use is far higher than what is on screen; the load screen gets longer every time content is added |
| [Chunk streaming](lessons/chunk-streaming.md) (world streaming, open world loading, level streaming, World Partition, streaming sources, additive scenes) | startup gets slower as the world grows; hitches when crossing area borders; memory grows the further the player travels |
| [Save games](lessons/save-games.md) (save system, save and load, serialization, savegame, PlayerPrefs, persistence) | opened chests or killed bosses reset after loading; a patch breaks existing saves; loading a save shows the default state for a frame before the saved state pops in |
| [Save formats and migrations](lessons/save-migrations.md) (schema evolution, serialization, save version) | A reordered catalog corrupts old numeric inventory IDs; A missing count defaults to zero and deletes old items |
| [A tiny scripting VM](lessons/script-vm.md) (bytecode, program counter, instruction budget) | A script jumps to itself and never executes WAIT; One guard waiting at a gate blocks all patrols |
| [Fixed-point math](lessons/fixed-point-math.md) (fixed point, fixed-point arithmetic, 16.16, fixed_t, FRACBITS, Q16.16) | objects teleport or wrap around when they go far from the origin; slow movement stops completely because small steps round to 0; replays diverge only between platforms or compiler settings |
