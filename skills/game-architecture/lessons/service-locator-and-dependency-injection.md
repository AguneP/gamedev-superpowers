# Service locator and dependency injection

Also called: singleton, singletons, DI container, IoC, inversion of control, Zenject, VContainer, autoload, GameInstanceSubsystem, composition root, global manager, AudioManager.Instance.

Most games have services many objects need: audio, save system, analytics, input, online platform. The quick fix is a singleton (AudioManager.Instance), but singletons are hidden global state: any code can touch them, they make load order fragile, and they are hard to replace in tests or per platform. A service locator is a registry: services are registered once at startup and code asks the locator for an interface (IAudio). You can swap implementations (a null audio service for tests, a platform-specific save service) in one place. Dependency injection (DI) goes further: objects receive what they need through their constructor or fields, set up by a composition root or container, so dependencies are visible and nothing reaches out to a global. Engines offer their own versions: Unreal subsystems, Godot autoloads, Unity frameworks like VContainer or Zenject.

**Read first** [Service Locator](https://gameprogrammingpatterns.com/service-locator.html) by Robert Nystrom. The pattern for games, including the null service, logging decorators and scope choices.

## When to use it

Use a locator or injection for cross-cutting services that differ by platform, build or test (save, achievements, platform services, audio backend, analytics). Plain direct references are better for things inside one feature. A singleton is acceptable only for truly global, stateless, engine-level utilities. Full DI containers pay off in larger codebases and teams; small projects can use a simple locator.

## When not to use it

Don't add a DI container or locator to a small project with a handful of managers. A bootstrap scene or autoload that passes references to the scenes that need them is enough. Don't replace a singleton just for style: if it has one implementation, never gets swapped and causes no test or load-order trouble, leave it. Reflection-based containers cost startup time and can break under IL2CPP stripping or on AOT-only consoles. Inside one feature, use plain serialized references.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Define each shared service as an interface (IAudio, ISaveStore, IAnalytics, IPlatform). Register concrete implementations at a single composition root at boot, chosen per platform and build type, with a null implementation as the fallback so a missing service logs once instead of crashing. Gameplay objects receive services through constructor or init injection; if the engine controls construction, resolve once in an init method and cache. No static Instance fields for gameplay services. Tests register fakes.

- **Unity:** A bootstrap scene or RuntimeInitializeOnLoadMethod as the composition root; VContainer or Zenject for DI; ScriptableObject-held services as a lighter option. Watch IL2CPP code stripping with reflection-based containers.
- **Unreal:** Use UGameInstanceSubsystem, UWorldSubsystem or ULocalPlayerSubsystem instead of static singletons; they are created and destroyed with their owner and fetched via GetSubsystem<T>(). Online services go through the Online Subsystem interfaces.
- **Godot:** Autoloads act as a service locator; keep them thin and hand references to scenes in an init method or via exported properties. Use platform checks (OS.has_feature) at the autoload to pick implementations.

## Symptoms

- NullReferenceException on Instance because a scene loaded in a different order
- a test or tool cannot run without starting the whole game
- porting to a new platform means editing dozens of files that call platform APIs
- state from the previous level leaks through a static manager
- nobody knows which classes use the save system

## Mistakes to avoid

Calling the locator everywhere, which is just a singleton with extra steps and still hides dependencies. Services that depend on each other in a cycle at startup. Resolving services every frame instead of caching. Static singletons that survive scene reloads with stale state. Huge DI container setups with reflection costs on platforms with AOT compilation (IL2CPP, consoles) or slow startup. No null fallback, so a missing service crashes far from the cause.

## Check that it worked

Write a test that boots the core scene with fake services (null audio, in-memory save, no platform SDK) and runs 300 ticks with no errors. Search gameplay code for static `.Instance` or global service access; the count should fall to 0 for the services you moved. Register the services in two different orders and assert the game behaves the same. Log the time the composition root takes (a few milliseconds is expected), and remove one service to check it logs once and falls back to the null version instead of crashing.

## In VR

VR games target several runtimes and stores (Quest/standalone, PC VR via SteamVR/OpenXR, PSVR2), each with its own entitlement, achievements, save and haptics APIs. Put each behind an interface registered at boot so gameplay code is identical across platforms, and give every service a null version so the game still runs in the editor without a headset.

## Sources

- [Service Locator](https://gameprogrammingpatterns.com/service-locator.html) (Robert Nystrom, 2014). The pattern for games, including the null service, logging decorators and scope choices.
- [Singleton](https://gameprogrammingpatterns.com/singleton.html) (Robert Nystrom, 2014). Why singletons are usually the wrong answer and what to use instead.
- [Inversion of Control Containers and the Dependency Injection pattern](https://martinfowler.com/articles/injection.html) (Martin Fowler, 2004). The article that named dependency injection and compared it directly to service locator.
- [Programming Subsystems in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/programming-subsystems-in-unreal-engine) (Epic Games, 2024). Engine-managed service objects with defined lifetimes (engine, game instance, world, local player).
- [Singletons (Autoload)](https://docs.godotengine.org/en/stable/tutorials/scripting/singletons_autoload.html) (Godot Engine contributors, 2024). Godot's global nodes, their uses and their trade-offs.
- [VContainer](https://vcontainer.hadashikick.jp/) (hadashiA, 2024). A lightweight Unity DI container built with IL2CPP and allocation cost in mind.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/service-locator-and-dependency-injection

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
