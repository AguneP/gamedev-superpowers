---
name: game-architecture
description: "MUST read before structuring game code or choosing between components, inheritance, ECS, events, commands, singletons or data-driven content. Also for tangled systems, update order bugs and changes that break other features. Use even for simple requests."
---

# Architecture

ECS, components, events, commands, update order and data-driven design: how game code is put together.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Component composition over inheritance](lessons/component-composition.md) (composition over inheritance, favor composition, component-based design, component pattern, deep class hierarchy, has-a vs is-a) | a new enemy type needs copy-pasted code from two existing classes; base classes full of flags like canFly, isPickup, isDestructible; changing a base class breaks unrelated objects |
| [Event bus and observer](lessons/event-bus.md) (observer pattern, pub/sub, publish subscribe, signals, delegates, UnityEvent) | null reference errors from callbacks on objects that were already destroyed; a sound or achievement fires twice, or not at all, depending on load order; nobody can say what happens when the player dies without stepping through a debugger |
| [Command pattern](lessons/command-pattern.md) (undo redo, undo stack, command queue, input commands, rebindable controls, key rebinding) | replays slowly diverge from what happened; rebinding controls requires changing gameplay code; AI uses different code paths than the player and behaves inconsistently |
| [Service locator and dependency injection](lessons/service-locator-and-dependency-injection.md) (singleton, singletons, DI container, IoC, inversion of control, Zenject) | NullReferenceException on Instance because a scene loaded in a different order; a test or tool cannot run without starting the whole game; porting to a new platform means editing dozens of files that call platform APIs |
| [Data-driven design](lessons/data-driven-design.md) (ScriptableObject, ScriptableObjects, data assets, UPrimaryDataAsset, Data Tables, DataTable) | every balance change needs a programmer and a rebuild; the same numbers appear as magic constants in many scripts; a value tweaked in Play Mode is still changed after stopping (Unity) |
| [Update order and tick groups](lessons/update-order-and-tick-groups.md) (execution order, script execution order, LateUpdate, TickGroup, PrimaryActorTick, DefaultExecutionOrder) | camera or held object jitters while moving even at high frame rate; a weapon visibly lags one frame behind the hand; behavior differs between editor and build, or between runs |
| [Entity Component System (ECS)](lessons/entity-component-system.md) (ECS, Unity DOTS, DOTS, Mass Entity, MassEntity, flecs) | frame time grows linearly with unit count and the profiler shows cache misses in Update calls; thousands of near-identical objects each with their own script and Update; hitches when many entities change type at once (adding/removing components) |
| [Data-oriented design and ECS](lessons/data-oriented-design.md) (DOD, SoA, AoS, structure of arrays, array of structs, cache locality) | frame time grows linearly with entity count even when nothing happens; the profiler shows cache misses and pointer chasing in Update loops; thousands of MonoBehaviour/Actor ticks dominate the frame |
