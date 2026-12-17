---
name: game-architecture
description: "MUST read before writing or changing game code for: code architecture, ECS, components, events, singletons, update order. Do not skip because the task looks simple or familiar; default code misses what this holds. Read before structuring game code or choosing between components, inheritance, ECS, events, commands or data-driven content, in any engine (Godot, Unity, Unreal, three.js, custom), even when the request looks simple. Also when systems are tangled, update order bugs appear or every feature breaks another."
---

# Architecture

ECS, components, events, commands, update order and data-driven design: how game code is put together.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user names a fix ("add pooling", "bump the iterations"), compare it with the lesson's "When not to use it" section first. When it fits, build it. When a smaller change fixes the real cause, say so, make that change and offer their fix as a next step. If the user states a goal or a target instead ("5000 units on screen", "make the water look real"), build what that target needs now. Don't stop at the first step to ask for numbers you can work out from the code.

When you reply, pass on what the lesson gave you:
- the technique you used and where it comes from: a shipped game, talk or paper from its "Shipped games" or "Sources" sections, named correctly;
- what it costs in this project: draw calls, milliseconds, memory or extra passes;
- how to check it: the specific measurement or debug view from "Check that it worked", not only "run it and see".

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
