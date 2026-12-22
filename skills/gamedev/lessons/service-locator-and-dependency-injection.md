# Service locator and dependency injection

Also called: singleton, singletons, DI container, IoC, inversion of control, Zenject, VContainer, autoload, GameInstanceSubsystem, composition root, global manager, AudioManager.Instance.

How code finds audio, saves and analytics without global singletons. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/service-locator-and-dependency-injection/

## Symptoms

- NullReferenceException on Instance because a scene loaded in a different order
- a test or tool cannot run without starting the whole game
- porting to a new platform means editing dozens of files that call platform APIs
- state from the previous level leaks through a static manager
- nobody knows which classes use the save system

## Use it when

Use a locator or injection for cross-cutting services that differ by platform, build or test (save, achievements, platform services, audio backend, analytics). Plain direct references are better for things inside one feature. A singleton is acceptable only for truly global, stateless, engine-level utilities. Full DI containers pay off in larger codebases and teams; small projects can use a simple locator.

## Not when

Don't add a DI container or locator to a small project with a handful of managers. A bootstrap scene or autoload that passes references to the scenes that need them is enough. Don't replace a singleton just for style: if it has one implementation, never gets swapped and causes no test or load-order trouble, leave it. Reflection-based containers cost startup time and can break under IL2CPP stripping or on AOT-only consoles. Inside one feature, use plain serialized references.

## Targets and checks

Write a test that boots the core scene with fake services (null audio, in-memory save, no platform SDK) and runs 300 ticks with no errors. Search gameplay code for static `.Instance` or global service access; the count should fall to 0 for the services you moved. Register the services in two different orders and assert the game behaves the same. Log the time the composition root takes (a few milliseconds is expected), and remove one service to check it logs once and falls back to the null version instead of crashing. Runnable recipes: [determinism](../../game-verify/determinism.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Define each shared service as an interface (IAudio, ISaveStore, IAnalytics, IPlatform). Register concrete implementations at a single composition root at boot, chosen per platform and build type, with a null implementation as the fallback so a missing service logs once instead of crashing. Gameplay objects receive services through constructor or init injection; if the engine controls construction, resolve once in an init method and cache. No static Instance fields for gameplay services. Tests register fakes.

- **Unity:** A bootstrap scene or RuntimeInitializeOnLoadMethod as the composition root; VContainer or Zenject for DI; ScriptableObject-held services as a lighter option. Watch IL2CPP code stripping with reflection-based containers.
- **Unreal:** Use UGameInstanceSubsystem, UWorldSubsystem or ULocalPlayerSubsystem instead of static singletons; they are created and destroyed with their owner and fetched via GetSubsystem<T>(). Online services go through the Online Subsystem interfaces.
- **Godot:** Autoloads act as a service locator; keep them thin and hand references to scenes in an init method or via exported properties. Use platform checks (OS.has_feature) at the autoload to pick implementations.

## Traps

Calling the locator everywhere, which is just a singleton with extra steps and still hides dependencies. Services that depend on each other in a cycle at startup. Resolving services every frame instead of caching. Static singletons that survive scene reloads with stale state. Huge DI container setups with reflection costs on platforms with AOT compilation (IL2CPP, consoles) or slow startup. No null fallback, so a missing service crashes far from the cause.

## In VR

VR games target several runtimes and stores (Quest/standalone, PC VR via SteamVR/OpenXR, PSVR2), each with its own entitlement, achievements, save and haptics APIs. Put each behind an interface registered at boot so gameplay code is identical across platforms, and give every service a null version so the game still runs in the editor without a headset.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Service Locator](https://gameprogrammingpatterns.com/service-locator.html) (Robert Nystrom, 2014). The pattern for games, including the null service, logging decorators and scope choices.
- [Singleton](https://gameprogrammingpatterns.com/singleton.html) (Robert Nystrom, 2014). Why singletons are usually the wrong answer and what to use instead.
- [Inversion of Control Containers and the Dependency Injection pattern](https://martinfowler.com/articles/injection.html) (Martin Fowler, 2004). The article that named dependency injection and compared it directly to service locator.
- [Programming Subsystems in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/programming-subsystems-in-unreal-engine) (Epic Games, 2024). Engine-managed service objects with defined lifetimes (engine, game instance, world, local player).
- [Singletons (Autoload)](https://docs.godotengine.org/en/stable/tutorials/scripting/singletons_autoload.html) (Godot Engine contributors, 2024). Godot's global nodes, their uses and their trade-offs.
- [VContainer](https://vcontainer.hadashikick.jp/) (hadashiA, 2024). A lightweight Unity DI container built with IL2CPP and allocation cost in mind.
- [Effects of Dependency Injection on Maintainability](https://digitalcommons.calpoly.edu/csse_fac/34) (Ekaterina Razina, David S. Janzen, 2007). A measurement to weigh before adding a container: across 20 pairs of open-source projects, using dependency injection showed no correlation with coupling or cohesion, only a trend towards lower coupling where it was used more.
