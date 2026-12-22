# Command pattern

Also called: undo redo, undo stack, command queue, input commands, rebindable controls, key rebinding, action queue, macro recording, ICommandData, Enhanced Input, Unity Input System, EditorUndoRedoManager.

Turn actions into data you can queue, undo, replay and send. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/command-pattern/

## Symptoms

- replays slowly diverge from what happened
- rebinding controls requires changing gameplay code
- AI uses different code paths than the player and behaves inconsistently
- undo leaves objects slightly off from where they started
- network desyncs that cannot be reproduced locally

## Use it when

Use for undo/redo in editors and puzzle or strategy games, input remapping, replays and kill-cams, turn-based and RTS games, lockstep or rollback networking, and AI that should drive the same interface as the player. Overkill for a simple action game where input directly drives a character controller and nothing needs recording.

## Not when

Don't wrap every input in a command object for a simple action game where the controller reads input and moves a character, and nothing needs undo, replay or networking. Remapping alone can be done with the engine's input action system. Don't turn continuous analog input into one command per frame unless you need to record or send it; sample it into one input struct per tick instead. If state is small, saving and restoring a snapshot is simpler than writing an Undo method for each action.

## Targets and checks

Record the command stream, seed and starting state of a 60-second session, replay it in a fresh run, and compare a state hash every 60 ticks; the first mismatch tells you the tick where the replay drifts. For undo, apply 100 random commands, undo them all and assert the state equals the starting snapshot exactly, then redo all and assert it equals the final state. Serialize every command type to bytes and back and assert equality. Confirm the undo stack has a size cap and that a new command clears the redo stack. Runnable recipes: [determinism](../../game-verify/determinism.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Route all gameplay-changing input through commands. A command is a small serializable struct with a type, target ID, parameters and the simulation tick it applies to. Input maps device actions to commands; AI and network produce the same commands. A command processor validates and executes them in tick order. For editor tools, each command implements Do and Undo (or stores a before-state, read when it executes, not when it is created) and is pushed on an undo stack; new commands clear the redo stack. Record the command stream plus initial state and RNG seed so a session can be replayed exactly.

- **Unity:** Input System actions map to your own command structs; for editor tools use Undo.RecordObject. Netcode for Entities sends one input struct per tick: implement IInputComponentData, or ICommandData to fill the buffer yourself.
- **Unreal:** Enhanced Input actions feed gameplay; GAS abilities act like commands with activation and cancel. Editor undo uses FScopedTransaction plus Modify(). Replays use the DemoNetDriver (records network traffic rather than commands).
- **Godot:** InputMap actions produce commands in _unhandled_input; UndoRedo (or EditorUndoRedoManager in plugins) for undo; store commands as Resources or Dictionaries for save and replay.

## Traps

Commands that hold live object references instead of IDs, so they cannot be saved, sent or replayed. Undo implemented by reversing math that is not exactly reversible (floats, clamping); store the old value instead. Replays that drift because something outside the command stream (frame-rate-dependent physics, unseeded random, iteration over unordered sets) affects the simulation. Undo stacks with no size cap. Making every tiny UI action a command.

## In VR

VR input is continuous (6DoF hand poses every frame), so commands work best for discrete actions (grab, release, fire, teleport) while poses are streamed or sampled per tick. For replays and multiplayer on Quest/standalone, PC VR and PSVR2, record poses at a fixed tick rate alongside discrete commands, and keep one platform-neutral command set fed by each platform's input layer.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Command](https://gameprogrammingpatterns.com/command.html) (Robert Nystrom, 2014). Input handling, actor commands, undo/redo and why commands are an object-oriented replacement for callbacks.
- [Developing Your Own Replay System](https://www.gamedeveloper.com/programming/developing-your-own-replay-system) (Cyrille Wagner, 2004). Recording inputs, delta time and RNG seeds for deterministic replays, versus saving full state.
- [Design Patterns: Elements of Reusable Object-Oriented Software](https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610) (Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides, 1994). The original catalog entry for Command (undoable operations, queuing, logging).
- [UndoRedo](https://docs.godotengine.org/en/stable/classes/class_undoredo.html) (Godot Engine contributors, 2024). A ready-made action-based undo/redo stack with do/undo methods and properties.
- [Undo](https://docs.unity3d.com/ScriptReference/Undo.html) (Unity Technologies, 2024). Editor undo by recording object state before changes, the store-the-old-value approach.
- [Automated Testing and Instant Replays in Retro City Rampage](https://www.youtube.com/watch?v=W20t1zCZv8M) (Brian Provinciano (Vblank Entertainment), 2015, Replays from minute 3, determinism from minute 10). A shipped game that records only button input, a few kilobytes, to reproduce bugs and share runs, and what stops replays drifting: its own random generators, one per use, and no timing from system callbacks.
