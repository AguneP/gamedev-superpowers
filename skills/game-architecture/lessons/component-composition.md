# Component composition over inheritance

Also called: composition over inheritance, favor composition, component-based design, component pattern, deep class hierarchy, has-a vs is-a, UActorComponent, MonoBehaviour components, prefab variants, RequireComponent, inheritance vs composition.

The old way to model game objects was a deep class tree: GameObject, then Actor, then Character, then Enemy, then FlyingEnemy. It breaks as soon as you want something that sits in two branches, like a flying enemy that is also a pickup, or a door that can be damaged. Composition flips this: an object is a container, and behavior comes from the components you attach (Renderer, Collider, Health, AIController). Each component does one job and talks to others through small interfaces or messages. Designers can make new kinds of objects by combining parts, often without code. Unity's GameObject and MonoBehaviour, Unreal's Actor and ActorComponent, and Godot's node tree are all versions of this. It is not the same as ECS: here components usually still have methods and live inside their object; ECS goes further and splits data from behavior.

**Read first** [Component](https://gameprogrammingpatterns.com/component.html) by Robert Nystrom. The chapter on splitting one monolithic class into independent components, with the communication options between them.

## When to use it

Default for gameplay objects in Unity, Unreal and Godot. Use inheritance only for true 'is-a' relationships that will never need mixing, and keep it shallow. Move to ECS for very large counts of similar entities.

## When not to use it

Don't split a class into components when it has one owner and one behaviour, or for a few unique objects such as a boss or a menu: one readable script is better. If the real problem is a deep inheritance tree, flatten it to two levels; don't replace it with thirty tiny components. If you have many thousands of similar objects, per-object overhead is the issue and ECS or data-oriented code is the answer, not more composition. Engines like Unity, Unreal and Godot already are component systems, so don't build another on top.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Model game objects as a container plus attached components. Each component has a single responsibility, exposes a narrow interface, and finds siblings once at init (cache the reference, never search every frame). Prefer a shallow inheritance depth (at most 2 levels below the engine base class). Shared behaviors that cut across types (damageable, interactable, grabbable) are components or interfaces, not base classes. Configuration comes from data assets so designers can make variants without new classes.

- **Unity:** GameObject + MonoBehaviour components. Cache GetComponent results in Awake, use [RequireComponent] for hard dependencies, and prefab variants for designer-made combinations.
- **Unreal:** Actor + UActorComponent/USceneComponent. Put reusable behavior (health, interaction, inventory) in components rather than deep AActor subclasses; GAS itself is delivered as a component.
- **Godot:** Nodes are the components: add child nodes (Area3D, a Health node with a script) and save combinations as scenes. Talk upward with signals and downward with direct calls.

## Symptoms

- a new enemy type needs copy-pasted code from two existing classes
- base classes full of flags like canFly, isPickup, isDestructible
- changing a base class breaks unrelated objects
- one script file is thousands of lines and every bug fix touches it
- designers wait on programmers for every new object variant

## Mistakes to avoid

God components that do everything (PlayerController with 3,000 lines). Components calling GetComponent or tree searches every frame instead of caching. Hidden ordering dependencies between components on the same object. Rebuilding a class hierarchy out of component base classes. Tight coupling where a component reaches into another's private fields. Too many tiny components that cost more in overhead and wiring than they save.

## Check that it worked

Build one object that never existed in the old class tree (a damageable door, a flying pickup) using only prefabs or scenes and zero new classes; if it needs code, the split is not finished. Search the code for GetComponent, GetNode or FindComponent calls inside Update: the count should be 0 after caching at init. Check inheritance depth with grep or a small script: no more than 2 levels below the engine base class. Remove each component in turn in a test scene and confirm the others still run without null errors, or that a hard dependency is declared (for example RequireComponent).

## In VR

Interactables are a good fit for composition on every headset: a Grabbable, a Usable trigger action and a Haptic feedback component can be mixed onto any prop. Keep the hand/controller abstraction (Quest/standalone, PC VR runtimes via OpenXR, PSVR2) in one input component so props never ask which platform they run on.

## Sources

- [Component](https://gameprogrammingpatterns.com/component.html) (Robert Nystrom, 2014). The chapter on splitting one monolithic class into independent components, with the communication options between them.
- [Evolve Your Hierarchy: Refactoring Game Entities with Components](https://cowboyprogramming.com/2007/01/05/evolve-your-heirachy/) (Mick West, 2007). First-hand account of moving Tony Hawk-era Neversoft code from a deep hierarchy to components.
- [A Data-Driven Game Object System](https://www.gamedevs.org/uploads/data-driven-game-object-system.pdf) (Scott Bilas, 2002). Dungeon Siege's component-based object system, an early shipped example of composition defined in data.
- [Introduction to components](https://docs.unity3d.com/6000.0/Documentation/Manual/Components.html) (Unity Technologies, 2024). Unity's GameObject as a container of components.
- [Components in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/components-in-unreal-engine) (Epic Games, 2024). ActorComponent, SceneComponent and PrimitiveComponent and how Actors are assembled from them.
- [Scene organization](https://docs.godotengine.org/en/stable/tutorials/best_practices/scene_organization.html) (Godot Engine contributors, 2024). Godot's guidance on composing scenes from child nodes and keeping them loosely coupled.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/component-composition

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
