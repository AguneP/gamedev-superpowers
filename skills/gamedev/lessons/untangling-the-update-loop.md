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

## Not when

Do not add your own phase system inside an engine that already has one; place code in the engine's phases. Do not split into many phases preemptively; add a phase when two things genuinely depend on each other.

## Targets and checks

Log the hero's screen-space offset from the camera target every frame for a minute with variable frame times and smoothing off (target: constant, 0 for a locked camera). Spawn a bullet from gameplay code and log its position: it must move exactly one step on its first gameplay update, never two. Print per-phase timings and counts: Input, PostPhysics and Render run once per frame, and Gameplay and Physics run the same number of times as the fixed step. Runnable recipes: [determinism](../../game-verify/determinism.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Define explicit frame phases and run them in a fixed order: Input -> Gameplay -> Physics -> PostPhysics (cameras, attachments, IK targets) -> Render. With a fixed timestep, Gameplay and Physics run together inside the step loop, 0 to n times a frame; the other phases run once a frame, and PostPhysics reads interpolated positions. Every updatable registers with one phase; within a phase, no update may depend on another's result from the same phase. Queue spawns and destroys during a phase and apply them between phases. Cameras update after everything they follow. Add a debug overlay that lists phases with per-phase time, and an assert that fires if an object updates in the same phase that created it.

- **Unity:** Use Update for gameplay, FixedUpdate for physics, LateUpdate for cameras and anything that follows; Cinemachine's brain defaults to Smart Update, which picks FixedUpdate or LateUpdate for each target by how that target moves. Avoid Script Execution Order numbers except for a few framework scripts. Destroy() already waits until the current Update loop is over (always before rendering); Instantiate runs at once.
- **Unreal:** Put actors and components in the right tick group (TG_PrePhysics, TG_DuringPhysics, TG_PostPhysics, TG_PostUpdateWork) and use AddTickPrerequisiteActor for real dependencies. The camera manager updates after TG_PostPhysics and before TG_PostUpdateWork, so use TG_PostUpdateWork for things that need this frame's camera. Destroy marks the actor at once and removes it at the end of the tick.
- **Godot:** _process and _physics_process are the two phases; set process_priority (lower runs first) for cameras or followers, or make the Camera2D a child of what it follows (Camera2D has built-in smoothing, Camera3D has none). queue_free defers deletion to the end of the frame.

## Traps

Relying on list or creation order, which changes when someone adds an object. Following the player with the camera in the same phase as the player, so it lags one frame depending on order. Creating or deleting objects while iterating the list, so some updates are skipped or doubled. Fixing order bugs with per-script priority numbers until nobody knows the real order. Reading another object's state in the same phase where it is being written, which is a data race the moment the phase goes multithreaded.

## In VR

One frame of camera lag in VR is felt, not just seen: the head pose must be read as late as possible and anything attached to the hands must update after the latest tracking data, or held objects swim.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Game Loop](https://gameprogrammingpatterns.com/game-loop.html) (Robert Nystrom, 2014). Why a game needs its own loop, and how input, update and render are separated in it.
- [Update Method](https://gameprogrammingpatterns.com/update-method.html) (Robert Nystrom, 2014). The per-object update and its traps: objects modified or deleted during iteration, and order-dependent results.
- [Double Buffer](https://gameprogrammingpatterns.com/double-buffer.html) (Robert Nystrom, 2014). Keeping a 'current' and a 'next' copy of state so everyone in a phase reads the same consistent world.
- ['Overwatch' Gameplay Architecture and Netcode](https://www.gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and) (Timothy Ford (Blizzard), 2017). Systems tick in a listed order and components hold only data. For the kill cam, the client feeds recorded network data into a second copy of the game world, so no system knows it is a replay.
- [Event function execution order](https://docs.unity3d.com/Manual/execution-order.html) (Unity Technologies, 2024). Unity's phases (FixedUpdate, Update, LateUpdate) and why cameras belong in LateUpdate.

Shipped games:

- **Overwatch**: An entity component system on a fixed tick made prediction and resimulation manageable: components hold state and no behavior, systems hold behavior and no state, and systems run in a set order. One-off state moved into singleton components. Large side effects such as impact effects are queued and created in one place later in the frame. ['Overwatch' Gameplay Architecture and Netcode](https://gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and)
