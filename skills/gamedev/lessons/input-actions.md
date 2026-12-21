# Input actions and bindings

Also called: action mapping, input context, pressed edge.

Let two controls mean jump without jumping twice. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/input-actions/

## Symptoms

- Jump fires twice when two bound buttons overlap
- Releasing a gamepad button cancels a held keyboard action

## Not when

Keep raw device events for text entry and rebinding capture.

## Targets and checks

Press A, press B, release A, release B. Assert one press and one release. Test a tap between ticks and focus loss. Runnable recipes: [performance](../../game-verify/performance.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Map two physical bindings to one action. Combine held states per event and buffer rising edges. Clear or reconcile bindings on focus and context changes.

- **Unity:** Enable the relevant Input Action Map.
- **Unreal:** Set Enhanced Input mapping context priorities.
- **Godot:** Bind multiple events through InputMap.

## Traps

Reading only the end-of-frame state loses a quick press and release. Process events in order and queue the resulting edges for the consumer.

## In VR

Keep left and right hand actions distinct for two-handed interactions.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Actions](https://docs.unity3d.com/Packages/com.unity.inputsystem@1.11/manual/Actions.html) (Unity). Trace action phases and enable or disable entire action maps.
- [Enhanced Input in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/enhanced-input-in-unreal-engine) (Epic Games). See how contexts, priorities, modifiers and triggers interact.
- [InputMap](https://docs.godotengine.org/en/stable/classes/class_inputmap.html) (Godot Engine). Inspect bindings, action deadzones and runtime rebinding.
