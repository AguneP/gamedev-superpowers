# Camera selection and blending

Also called: camera priority, view target, virtual camera.

Choose one view when several cameras want control. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/camera-system/

## Symptoms

- A cinematic interrupted halfway jumps back toward the player before moving on
- Two active cameras fight for the last update

## Do not use it when

Cut between distant rooms where interpolation would travel through scenery.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Collect candidate shots after movement. Select by priority with a stable tie rule. Rebase blends from the displayed pose and write the output once.

- **Unity:** Configure Cinemachine Brain update timing and blends.
- **Unreal:** Choose view targets through PlayerCameraManager.
- **Godot:** Drive one active Camera2D from resolved shot targets.

## Traps

A smooth path between clear endpoints can still pass through a wall. Check the blended camera and its line of sight after target selection.

## Check that it worked

Reverse candidate order and interrupt a blend at 50%. Assert the same winner and continuous camera position.

## In VR

Avoid forced view rotation or cinematic travel in a headset.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Setting Cinemachine Brain properties](https://docs.unity3d.com/Packages/com.unity.cinemachine@2.10/manual/CinemachineBrainProperties.html) (Unity). Compare camera selection, update timing, cuts and blends.
- [Cameras in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/cameras-in-unreal-engine) (Epic Games). Trace view targets and the camera manager’s final point of view.
- [Camera2D](https://docs.godotengine.org/en/stable/classes/class_camera2d.html) (Godot Engine). Check position smoothing, limits, processing callbacks and reset behavior.
