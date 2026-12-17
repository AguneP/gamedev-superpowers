# Update order and tick groups

Also called: execution order, script execution order, LateUpdate, TickGroup, PrimaryActorTick, DefaultExecutionOrder, process_priority, camera lags one frame, one frame behind, PlayerLoop, UpdateBefore UpdateAfter, tick prerequisites.

Every frame the engine calls update on many objects, and the order matters. If the camera updates before the player moves, the camera shows last frame's position and the view jitters. If a weapon reads the hand position before animation and IK run, the weapon trails the hand by a frame. Engines give you phases: input, fixed physics steps, gameplay update, animation, late update, rendering. Unity has Update, FixedUpdate and LateUpdate plus Script Execution Order; Unreal has tick groups (PrePhysics, DuringPhysics, PostPhysics, PostUpdateWork) and tick prerequisites between actors; Godot has _process and _physics_process with priorities. A good architecture decides on purpose which phase each system belongs to, and makes data flow one way: input to simulation to animation to camera to render.

**Read first** [Update Method](https://gameprogrammingpatterns.com/update-method.html) by Robert Nystrom. Per-object update, its ordering pitfalls and modifying the object list during update.

## When to use it

Always, but it matters most for cameras, attachments, characters with IK, physics-driven objects and anything that reads another object's transform. Decide it early; untangling it later is painful.

## When not to use it

Don't build a custom scheduler or add Script Execution Order entries across hundreds of scripts to cure one jitter bug. Most order bugs are one of three things: the camera updates before what it follows, physics results are read in the wrong phase, or frame-rate dependent motion is mixed into the fixed step. Fixing those is usually a few lines using the engine's own phases (Update/LateUpdate/FixedUpdate, Unreal tick groups and prerequisites, Godot process priority). Only move to manager-driven loops if per-object update calls show up in the profiler.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Define explicit update phases: Input, PreSimulation, FixedSimulation (physics, 0..n steps), Simulation, Animation/IK, PostAnimation (attachments, weapons on hands), Camera, UI, Render. Every system declares its phase and any dependency on other systems; the scheduler sorts by phase then dependency. Things that follow other things (cameras, held items, UI anchors) run after what they follow. Prefer a few manager-driven loops over thousands of per-object update callbacks. Add a debug overlay that prints the resolved order.

- **Unity:** Movement in Update or FixedUpdate, cameras and attachments in LateUpdate; [DefaultExecutionOrder] for the few scripts that must run early; PlayerLoop API to insert custom phases; Entities uses system groups with [UpdateBefore]/[UpdateAfter].
- **Unreal:** Set PrimaryActorTick.TickGroup per actor/component and AddTickPrerequisiteActor/Component for dependencies. Cameras update after pawns in the player camera manager; disable ticking on actors that do not need it.
- **Godot:** Use _physics_process for movement and physics, _process for visuals; process_priority and process_physics_priority (lower runs first) to order nodes. Cameras that follow can use physics interpolation in Godot 4.

## Symptoms

- camera or held object jitters while moving even at high frame rate
- a weapon visibly lags one frame behind the hand
- behavior differs between editor and build, or between runs
- physics objects stutter against a smoothly moving camera
- the profiler shows many small Update calls taking a large share of the frame

## Mistakes to avoid

Cameras in Update instead of after movement and animation, causing jitter. Relying on the order objects happen to be created or loaded, which changes between editor and build. Reading physics results in the same phase they are written. Thousands of tiny per-object Update calls with high per-call overhead. Using script execution order or tick prerequisites as a band-aid on hundreds of scripts instead of fixing data flow. Mixing frame-rate dependent movement into the fixed physics step or the other way round.

## Check that it worked

Log a frame number and timestamp from the player, held item and camera updates: in every frame the camera must run after the player and attachments. Measure the follow error, the distance between the position the camera used this frame and the target's final position this frame; it should be 0 (or under 1 mm). Record a held item's offset from the hand while strafing at full speed; it should stay constant. Repeat the test at 30 and 144 fps and check the camera-to-target offset varies by less than one pixel.

## In VR

In VR the headset and controller poses are updated late in the frame (late latching or a pre-render pose update) on Quest/standalone, PC VR and PSVR2. Anything attached to hands or head (held items, hand UI, laser pointers) must read the pose after that update, or it will visibly lag or swim against the hand. Keep physics-driven hands in the fixed step and rendering-only attachments after the final pose.

## Sources

- [Update Method](https://gameprogrammingpatterns.com/update-method.html) (Robert Nystrom, 2014). Per-object update, its ordering pitfalls and modifying the object list during update.
- [Game Loop](https://gameprogrammingpatterns.com/game-loop.html) (Robert Nystrom, 2014). The frame structure that update phases live in, including fixed steps and interpolation.
- [Event function execution order](https://docs.unity3d.com/6000.0/Documentation/Manual/execution-order.html) (Unity Technologies, 2024). The full Unity frame order: FixedUpdate, Update, animation, LateUpdate, rendering.
- [Actor Ticking in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/actor-ticking-in-unreal-engine) (Epic Games, 2024). Tick groups, tick dependencies and what is safe to read in each group.
- [Idle and Physics Processing](https://docs.godotengine.org/en/stable/tutorials/scripting/idle_and_physics_processing.html) (Godot Engine contributors, 2024). _process vs _physics_process and when each runs.
- [10000 Update() calls](https://unity.com/blog/engine-platform/10000-update-calls) (Valentin Simonov, 2015). Measured overhead of engine-called Update methods versus one manager looping over objects.
- [System groups](https://docs.unity3d.com/Packages/com.unity.entities@1.3/manual/systems-update-order.html) (Unity Technologies, 2024). Explicit ECS ordering with system groups and UpdateBefore/UpdateAfter attributes.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/update-order-and-tick-groups

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
