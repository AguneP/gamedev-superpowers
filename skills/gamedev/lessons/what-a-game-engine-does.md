# What a game engine does

Also called: game engine, engine architecture, main loop, player loop, scene, gameplay code, subsystem, runtime, editor.

Walk into a crate and count the parts that answer. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/what-a-game-engine-does/

## Symptoms

- i don't know what the engine does and what we have to write
- the code reimplements things the engine already does
- should we write our own physics or use the engine's
- scripts update in the wrong order and something lags a frame behind

## Use it when

Use the list of parts when you start a project or join one. Mark which parts the engine gives you, which come from a library and which your team writes. A part with no mark is a surprise waiting for you.

## Not when

Do not add a library for a job the engine already does without naming what the engine's version fails at. Do not edit engine source to hold a rule that belongs to one game.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Which provider does the job: engine, library or project code
- Update order: which system reads another's result this frame or the next
- Fixed step rate and frame rate: what each callback can assume
- Extension point or engine edit: what it costs to update the engine later
- Data or code: whether a change needs a programmer

## Targets and checks

List each part the feature touches with its provider and the file or setting that shows it. Run the scene and log one frame: the order in which input is read, game logic runs, physics steps and the frame is drawn. Count calls of the per-frame and fixed-step callbacks over one second and report both rates.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Before building a feature, find out what the project's engine already provides. Read the engine name and version from the project files, then for each part the feature touches (frame loop, input, physics, collision, audio, scene objects, scripting, asset import, editor tooling) record who provides it: the engine, a third-party library, or the project's own code, with the file or setting that shows it. Use the engine's path for anything it provides. Put the game's rules in game code. Change engine or third-party package files only when no extension point can do the job, and record the change. If someone asks you to write or replace 'the engine', ask which they mean: one library, the runtime that owns the loop, or the editor.

- **Unity:** PlayerLoop.GetCurrentPlayerLoop returns the systems that run each frame, in order. Order your own scripts with Script Execution Order instead of relying on the order Update happens to run in.
- **Unreal:** Actors and components tick in tick groups around the physics step (TG_PrePhysics, TG_DuringPhysics, TG_PostPhysics). Choose the group by whether the code needs this frame's physics result.
- **Godot:** _process runs every drawn frame and _physics_process at a fixed rate, 60 per second by default. Most subsystems live in servers under the scene layer.

## Traps

Writing a system the engine already has. Editing the engine to hold one game's rules. Relying on the order your objects happen to update in: Unity, for one, does not promise which of two objects gets its Update call first. You can set an order between script types, not between two copies of one script.

## In VR

Use the engine's XR support for head tracking and stereo rendering. Do not move or rotate the tracked camera from game code.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Godot's architecture overview](https://docs.godotengine.org/en/stable/engine_details/architecture/godot_architecture_diagram.html) (Godot Engine). One page that shows a real engine as layers: scenes, servers, drivers and platform, core and main loop.
- [Game Engine Architecture, 3rd ed.](https://www.gameenginebook.com/) (Jason Gregory (Naughty Dog), 2018, Chapter 1, Introduction). Gregory's book-length tour of engine parts starts with what an engine is and why the term appeared.
- [Classic Game Postmortem: Maniac Mansion](https://www.youtube.com/watch?v=WD64ExGHBWE) (Ron Gilbert, 2011). Gilbert describes names, colors and verbs built into the first SCUMM engine and later moved out.
- [PlayerLoop](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/LowLevel.PlayerLoop.html) (Unity Technologies). Unity's frame as a list of systems that run in order, which a script can read and change.
- [Event function execution order](https://docs.unity3d.com/6000.0/Documentation/Manual/execution-order.html) (Unity Technologies). When Unity calls your code, and which orders it does not promise.
- [Actor Ticking](https://dev.epicgames.com/documentation/unreal-engine/actor-ticking-in-unreal-engine) (Epic Games). How Unreal groups per-frame work around the physics step.
- [Unreal Engine Terminology](https://dev.epicgames.com/documentation/unreal-engine/unreal-engine-terminology) (Epic Games). Unreal's names for things in the world: Actor, Component, Level and more.
- [Overview of Godot's key concepts](https://docs.godotengine.org/en/stable/getting_started/introduction/key_concepts_overview.html) (Godot Engine). Nodes, scenes, the scene tree and signals.
- [Idle and Physics Processing](https://docs.godotengine.org/en/stable/tutorials/scripting/idle_and_physics_processing.html) (Godot Engine). The two callbacks of a Godot frame and the fixed physics rate.
- [Jolt Physics](https://github.com/jrouwe/JoltPhysics) (Jorrit Rouwe). A physics library on its own, the clearest example of a part that is not an engine.
