---
name: game-architecture
description: "Game code architecture: composition vs inheritance, events, commands, service locators, data-driven content, update order and tick groups, ECS and data-oriented design. Use when structuring game code or choosing between these patterns, when systems are tangled, a change breaks other features, or one object lags a frame behind another. Use it for small changes too: the lessons say when each pattern is not worth it. Not for making a slow game fast; measure first (use game-performance)."
---

# Architecture

How game code is put together: a frame in phases, components, events and commands, a stack of game states, data-driven design, ECS, data-oriented layout and memory allocated by lifetime.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [determinism](../game-verify/determinism.md), [performance](../game-verify/performance.md); per engine: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson. Not for making a slow game fast; measure first (use game-performance).

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Untangling the update loop](lessons/untangling-the-update-loop.md) (update loop, frame phases, update order, LateUpdate, tick groups, deferred destruction) | the camera jitters when following the player; the character shakes on screen but the world is smooth; bug only happens sometimes depending on spawn order |
| [Component composition over inheritance](lessons/component-composition.md) (composition over inheritance, favor composition, component-based design, component pattern, deep class hierarchy, has-a vs is-a) | a new enemy type needs copy-pasted code from two existing classes; base classes full of flags like canFly, isPickup, isDestructible; changing a base class breaks unrelated objects |
| [Data-driven design](lessons/data-driven-design.md) (ScriptableObject, ScriptableObjects, data assets, UPrimaryDataAsset, Data Tables, DataTable) | every balance change needs a programmer and a rebuild; the same numbers appear as magic constants in many scripts; a value tweaked in Play Mode is still changed after stopping (Unity) |
| [Event bus and observer](lessons/event-bus.md) (observer pattern, pub/sub, publish subscribe, signals, delegates, UnityEvent) | null reference errors from callbacks on objects that were already destroyed; a sound or achievement fires twice, or not at all, depending on load order; nobody can say what happens when the player dies without stepping through a debugger |
| [Command pattern](lessons/command-pattern.md) (undo redo, undo stack, command queue, input commands, rebindable controls, key rebinding) | replays slowly diverge from what happened; rebinding controls requires changing gameplay code; AI uses different code paths than the player and behaves inconsistently |
| [Game state stack](lessons/game-state-stack.md) (state stack, pushdown automaton, screen stack, menu stack, game states, pause menu) | enemies move while the menu is open; unpausing from a submenu resumes the game; escape closes two menus at once |
| [Update order and tick groups](lessons/update-order-and-tick-groups.md) (execution order, script execution order, LateUpdate, TickGroup, PrimaryActorTick, DefaultExecutionOrder) | camera or held object jitters while moving even at high frame rate; a weapon visibly lags one frame behind the hand; behavior differs between editor and build, or between runs |
| [Service locator and dependency injection](lessons/service-locator-and-dependency-injection.md) (singleton, singletons, DI container, IoC, inversion of control, Zenject) | NullReferenceException on Instance because a scene loaded in a different order; a test or tool cannot run without starting the whole game; porting to a new platform means editing dozens of files that call platform APIs |
| [Data-oriented design and ECS](lessons/data-oriented-design.md) (DOD, SoA, AoS, structure of arrays, array of structs, cache locality) | frame time grows linearly with entity count even when nothing happens; the profiler shows cache misses and pointer chasing in Update loops; thousands of MonoBehaviour/Actor ticks dominate the frame |
| [Entity Component System (ECS)](lessons/entity-component-system.md) (ECS, Unity DOTS, DOTS, Mass Entity, MassEntity, flecs) | frame time grows linearly with unit count and the profiler shows cache misses in Update calls; thousands of near-identical objects each with their own script and Update; hitches when many entities change type at once (adding/removing components) |
| [Memory arenas and pools](lessons/memory-arenas-and-pools.md) (memory arena, linear allocator, bump allocator, frame allocator, pool allocator, fragmentation) | allocation fails even though memory is free; too many mallocs per frame; garbage collector spikes every few seconds |
