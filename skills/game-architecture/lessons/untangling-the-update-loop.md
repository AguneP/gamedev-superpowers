# Untangling the update loop

Also called: update loop, frame phases, update order, LateUpdate, tick groups, deferred destruction, game loop architecture.

Run the frame in fixed phases so every object reads a consistent world. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/untangling-the-update-loop/

## Symptoms

- the camera jitters when following the player
- the character shakes on screen but the world is smooth
- bug only happens sometimes depending on spawn order
- bullets move twice on the frame they spawn
- objects deleted during update crash the game

## Use it when

Use phases from the first prototype that has a camera, physics and more than a handful of interacting objects. Engines already have them (Unity's Update/FixedUpdate/LateUpdate, Unreal's tick groups); the lesson is to put each script in the right one. When you find yourself writing 'execution order' numbers on dozens of scripts, the phases are too coarse: add one, rather than ordering scripts one by one.

## Do not use it when

Do not add your own phase system inside an engine that already has one; place code in the engine's phases. Do not split into many phases preemptively; add a phase when two things genuinely depend on each other.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Define explicit frame phases and run them in a fixed order: Input -> Gameplay (fixed step) -> Physics -> PostPhysics (cameras, attachments, IK targets) -> Render. Every updatable registers with one phase; within a phase, no update may depend on another's result from the same phase. Queue spawns and destroys during a phase and apply them between phases. Cameras update after everything they follow. Add a debug overlay that lists phases with per-phase time, and an assert that fires if an object is created and updated in the same frame.

- **Unity:** Use Update for gameplay, FixedUpdate for physics, LateUpdate for cameras and anything that follows; Cinemachine's brain updates in LateUpdate by default. Avoid Script Execution Order numbers except for a few framework scripts. Destroy() is already deferred to the end of the frame; Instantiate is not.
- **Unreal:** Put actors and components in the right tick group (TG_PrePhysics, TG_DuringPhysics, TG_PostPhysics, TG_PostUpdateWork) and use AddTickPrerequisiteActor for real dependencies. Camera managers update after pawns. Destroy is deferred to the end of the frame.
- **Godot:** _process and _physics_process are the two phases; set process_priority (lower runs first) for cameras or followers, or let Camera2D/3D smoothing handle following. queue_free defers deletion to the end of the frame.

## Traps

Relying on list or creation order, which changes when someone adds an object. Following the player with the camera in the same phase as the player, so it lags one frame depending on order. Creating or deleting objects while iterating the list, so some updates are skipped or doubled. Fixing order bugs with per-script priority numbers until nobody knows the real order. Reading another object's state in the same phase where it is being written, which is a data race the moment the phase goes multithreaded.

## Check that it worked

Log the hero's screen-space offset from the camera target every frame for a minute with variable frame times (target: constant, 0 for a locked camera). Add an assert or log when objects are spawned and updated in the same frame. Print per-phase timings and check each phase runs exactly once per frame.

## In VR

One frame of camera lag in VR is felt, not just seen: the head pose must be read as late as possible and anything attached to the hands must update after the latest tracking data, or held objects swim.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Game Loop](https://gameprogrammingpatterns.com/game-loop.html) (Robert Nystrom, 2014). Why a game needs its own loop, and how input, update and render are separated in it.
- [Update Method](https://gameprogrammingpatterns.com/update-method.html) (Robert Nystrom, 2014). The per-object update and its traps: objects modified or deleted during iteration, and order-dependent results.
- [Double Buffer](https://gameprogrammingpatterns.com/double-buffer.html) (Robert Nystrom, 2014). Keeping a 'current' and a 'next' copy of state so everyone in a phase reads the same consistent world.
- ['Overwatch' Gameplay Architecture and Netcode](https://www.gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and) (Timothy Ford, 2017). Overwatch's ECS: systems run in a fixed order each tick, components hold only data, and that order is what makes prediction and replays (the kill cam) possible.
- [Event function execution order](https://docs.unity3d.com/Manual/execution-order.html) (Unity Technologies, 2024). Unity's phases (FixedUpdate, Update, LateUpdate) and why cameras belong in LateUpdate.
