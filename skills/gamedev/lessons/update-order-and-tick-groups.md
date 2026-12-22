# Update order and tick groups

Also called: execution order, script execution order, LateUpdate, TickGroup, PrimaryActorTick, DefaultExecutionOrder, process_priority, camera lags one frame, one frame behind, PlayerLoop, UpdateBefore UpdateAfter, tick prerequisites.

Who runs first each frame decides whether things lag a frame behind. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/update-order-and-tick-groups/

## Symptoms

- camera or held object jitters while moving even at high frame rate
- a weapon visibly lags one frame behind the hand
- behavior differs between editor and build, or between runs
- physics objects stutter against a smoothly moving camera
- the profiler shows many small Update calls taking a large share of the frame

## Use it when

Always, but it matters most for cameras, attachments, characters with IK, physics-driven objects and anything that reads another object's transform. Decide it early; untangling it later is painful.

## Not when

Don't build a custom scheduler or add Script Execution Order entries across hundreds of scripts to cure one jitter bug. Most order bugs are one of three things: the camera updates before what it follows, physics results are read in the wrong phase, or frame-rate dependent motion is mixed into the fixed step. Fixing those is usually a few lines using the engine's own phases (Update/LateUpdate/FixedUpdate, Unreal tick groups and prerequisites, Godot process priority). Only move to manager-driven loops if per-object update calls show up in the profiler.

## Targets and checks

Log a frame number and timestamp from the player, held item and camera updates: in every frame the camera must run after the player and attachments. Measure the follow error, the distance between the position the camera used this frame and the target's final position this frame; it should be 0 (or under 1 mm). Record a held item's offset from the hand while strafing at full speed; it should stay constant. Repeat the test at 30 and 144 fps and check the camera-to-target offset varies by less than one pixel. Runnable recipes: [determinism](../../game-verify/determinism.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Define explicit update phases: Input, PreSimulation, FixedSimulation (physics, 0..n steps), Simulation, Animation/IK, PostAnimation (attachments, weapons on hands), Camera, UI, Render. Every system declares its phase and any dependency on other systems; the scheduler sorts by phase then dependency. Things that follow other things (cameras, held items, UI anchors) run after what they follow. Prefer a few manager-driven loops over thousands of per-object update callbacks. Add a debug overlay that prints the resolved order.

- **Unity:** Movement in Update or FixedUpdate, cameras and attachments in LateUpdate; [DefaultExecutionOrder] for the few scripts that must run early; PlayerLoop API to insert custom phases; Entities uses system groups with [UpdateBefore]/[UpdateAfter].
- **Unreal:** Set PrimaryActorTick.TickGroup per actor/component and AddTickPrerequisiteActor/Component for dependencies. Cameras update after pawns in the player camera manager; disable ticking on actors that do not need it.
- **Godot:** Use _physics_process for movement and physics, _process for visuals; process_priority and process_physics_priority (lower runs first) to order nodes. Cameras that follow can use physics interpolation in Godot 4.

## Traps

Cameras in Update instead of after movement and animation, causing jitter. Relying on the order objects happen to be created or loaded, which changes between editor and build. Reading physics results in the same phase they are written. Thousands of tiny per-object Update calls with high per-call overhead. Using script execution order or tick prerequisites as a band-aid on hundreds of scripts instead of fixing data flow. Mixing frame-rate dependent movement into the fixed physics step or the other way round.

## In VR

In VR the headset and controller poses are updated late in the frame (late latching or a pre-render pose update) on Quest/standalone, PC VR and PSVR2. Anything attached to hands or head (held items, hand UI, laser pointers) must read the pose after that update, or it will visibly lag or swim against the hand. Keep physics-driven hands in the fixed step and rendering-only attachments after the final pose.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Update Method](https://gameprogrammingpatterns.com/update-method.html) (Robert Nystrom, 2014). Per-object update, its ordering pitfalls and modifying the object list during update.
- [Game Loop](https://gameprogrammingpatterns.com/game-loop.html) (Robert Nystrom, 2014). The frame structure that update phases live in, including fixed steps and interpolation.
- [Event function execution order](https://docs.unity3d.com/6000.0/Documentation/Manual/execution-order.html) (Unity Technologies, 2024). The full Unity frame order: FixedUpdate, Update, animation, LateUpdate, rendering.
- [Actor Ticking in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/actor-ticking-in-unreal-engine) (Epic Games, 2024). Tick groups, tick dependencies and what is safe to read in each group.
- [Idle and Physics Processing](https://docs.godotengine.org/en/stable/tutorials/scripting/idle_and_physics_processing.html) (Godot Engine contributors, 2024). _process vs _physics_process and when each runs.
- [10000 Update() calls](https://unity.com/blog/engine-platform/10000-update-calls) (Valentin Simonov, 2015). Measured overhead of engine-called Update methods versus one manager looping over objects.
- [System groups](https://docs.unity3d.com/Packages/com.unity.entities@1.3/manual/systems-update-order.html) (Unity Technologies, 2024). Explicit ECS ordering with system groups and UpdateBefore/UpdateAfter attributes.
- [Overwatch Gameplay Architecture and Netcode](https://www.youtube.com/watch?v=W3aieHjyNvw) (Timothy Ford (Blizzard), 2017, Minute 2 for the order, 18 to 21 for deferred effects, 45 for entity creation). Order in a shipped entity component system: systems ticked in a listed order, large side effects put off to one place in the frame, and the one-frame delays that late entity creation caused.
