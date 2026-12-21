# Camera selection and blending

Also called: camera priority, view target, virtual camera.

Choose one view when several cameras want control. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/camera-system/

## Symptoms

- A cinematic interrupted halfway jumps back toward the player before moving on
- Two active cameras fight for the last update

## Not when

Cut between distant rooms where interpolation would travel through scenery.

## Targets and checks

Reverse candidate order and interrupt a blend at 50%. Assert the same winner and continuous camera position. Runnable recipes: [performance](../../game-verify/performance.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Collect candidate shots after movement. Select by priority with a stable tie rule. Rebase blends from the displayed pose and write the output once.

- **Unity:** Configure Cinemachine Brain update timing and blends.
- **Unreal:** Choose view targets through PlayerCameraManager.
- **Godot:** Drive one active Camera2D from resolved shot targets.

## Traps

A smooth path between clear endpoints can still pass through a wall. Check the blended camera and its line of sight after target selection.

## In VR

Avoid forced view rotation or cinematic travel in a headset.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Setting Cinemachine Brain properties](https://docs.unity3d.com/Packages/com.unity.cinemachine@2.10/manual/CinemachineBrainProperties.html) (Unity). Compare camera selection, update timing, cuts and blends.
- [Cameras in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/cameras-in-unreal-engine) (Epic Games). Trace view targets and the camera manager’s final point of view.
- [Camera2D](https://docs.godotengine.org/en/stable/classes/class_camera2d.html) (Godot Engine). Check position smoothing, limits, processing callbacks and reset behavior.
