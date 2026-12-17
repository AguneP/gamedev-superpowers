# Command pattern

Also called: undo redo, undo stack, command queue, input commands, rebindable controls, key rebinding, action queue, macro recording, ICommandData, Enhanced Input, Unity Input System, EditorUndoRedoManager.

A command is an action turned into an object: 'move unit 7 to (12, 4)' or 'jump'. Instead of input code calling player.jump() directly, it creates a command and hands it to whoever executes it. That small change gives a lot: you can remap controls by swapping which command a button makes; the same commands can come from a player, an AI or the network; you can store them to undo and redo (each command knows how to reverse itself, or you store the state it changed); and you can record the stream of commands to replay a match or a bug. Deterministic replays and lockstep networking both rest on this idea: if the simulation is deterministic and you have the same starting state, seed and command list, you get the same game.

**Read first** [Command](https://gameprogrammingpatterns.com/command.html) by Robert Nystrom. Input handling, actor commands, undo/redo and why commands are an object-oriented replacement for callbacks.

## When to use it

Use for undo/redo in editors and puzzle or strategy games, input remapping, replays and kill-cams, turn-based and RTS games, lockstep or rollback networking, and AI that should drive the same interface as the player. Overkill for a simple action game where input directly drives a character controller and nothing needs recording.

## When not to use it

Don't wrap every input in a command object for a simple action game where the controller reads input and moves a character, and nothing needs undo, replay or networking. Remapping alone can be done with the engine's input action system. Don't turn continuous analog input into one command per frame unless you need to record or send it; sample it into one input struct per tick instead. If state is small, saving and restoring a snapshot is simpler than writing an Undo method for each action.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Route all gameplay-changing input through commands. A command is a small serializable struct with a type, target ID, parameters and the simulation tick it applies to. Input maps device actions to commands; AI and network produce the same commands. A command processor validates and executes them in tick order. For editor tools, each command implements Do and Undo (or stores a before-state) and is pushed on an undo stack; new commands clear the redo stack. Record the command stream plus initial state and RNG seed so a session can be replayed exactly.

- **Unity:** Input System actions map to your own command structs; for editor tools use Undo.RecordObject. Netcode for Entities and Unity's input buffers use tick-stamped input commands (ICommandData).
- **Unreal:** Enhanced Input actions feed gameplay; GAS abilities act like commands with activation and cancel. Editor undo uses FScopedTransaction plus Modify(). Replays use the DemoNetDriver (records network traffic rather than commands).
- **Godot:** InputMap actions produce commands in _unhandled_input; UndoRedo (or EditorUndoRedoManager in plugins) for undo; store commands as Resources or Dictionaries for save and replay.

## Symptoms

- replays slowly diverge from what happened
- rebinding controls requires changing gameplay code
- AI uses different code paths than the player and behaves inconsistently
- undo leaves objects slightly off from where they started
- network desyncs that cannot be reproduced locally

## Mistakes to avoid

Commands that hold live object references instead of IDs, so they cannot be saved, sent or replayed. Undo implemented by reversing math that is not exactly reversible (floats, clamping); store the old value instead. Replays that drift because something outside the command stream (frame-rate-dependent physics, unseeded random, iteration over unordered sets) affects the simulation. Undo stacks with no size cap. Making every tiny UI action a command.

## Check that it worked

Record the command stream, seed and starting state of a 60-second session, replay it in a fresh run, and compare a state hash every 60 ticks; the first mismatch tells you the tick where the replay drifts. For undo, apply 100 random commands, undo them all and assert the state equals the starting snapshot exactly, then redo all and assert it equals the final state. Serialize every command type to bytes and back and assert equality. Confirm the undo stack has a size cap and that a new command clears the redo stack.

## In VR

VR input is continuous (6DoF hand poses every frame), so commands work best for discrete actions (grab, release, fire, teleport) while poses are streamed or sampled per tick. For replays and multiplayer on Quest/standalone, PC VR and PSVR2, record poses at a fixed tick rate alongside discrete commands, and keep one platform-neutral command set fed by each platform's input layer.

## Sources

- [Command](https://gameprogrammingpatterns.com/command.html) (Robert Nystrom, 2014). Input handling, actor commands, undo/redo and why commands are an object-oriented replacement for callbacks.
- [Developing Your Own Replay System](https://www.gamedeveloper.com/programming/developing-your-own-replay-system) (Cyrille Wagner, 2004). Recording inputs, delta time and RNG seeds for deterministic replays, versus saving full state.
- [Design Patterns: Elements of Reusable Object-Oriented Software](https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610) (Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides, 1994). The original catalog entry for Command (undoable operations, queuing, logging).
- [UndoRedo](https://docs.godotengine.org/en/stable/classes/class_undoredo.html) (Godot Engine contributors, 2024). A ready-made action-based undo/redo stack with do/undo methods and properties.
- [Undo](https://docs.unity3d.com/ScriptReference/Undo.html) (Unity Technologies, 2024). Editor undo by recording object state before changes, the store-the-old-value approach.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/command-pattern

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
