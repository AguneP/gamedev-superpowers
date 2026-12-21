# From keyframes to poses

Also called: keyframes, pose blending, animation curves.

Scrub a reach and mix in a second gesture. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/keyframe-animation/

## Symptoms

- A hand needs to pass above a cup
- An arm jumps between the two authored poses

## Not when

Use discrete keys for events and visibility toggles.

## Targets and checks

Check exact keys, midpoint angles and both extremes of the pose weight. Verify link lengths stay constant. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Bracket the sample time in two local joint tracks. Interpolate both and mix by a pose weight. Clamp at clip ends and expose a time scrubber.

- **Unity:** Preview curves in the Animation window.
- **Unreal:** Scrub a sequence and compare a Blend Space sample.
- **Godot:** Set track interpolation in AnimationPlayer.

## Traps

A held key is useful for a switch but makes an arm jump. A smooth curve can overshoot, so check the entire path between keys.

## In VR

Keep tracked hands responsive when blending authored poses.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Introduction to the animation features](https://docs.godotengine.org/en/stable/tutorials/animation/introduction.html) (Godot Engine). Author a track and compare key timing with playback.
- [glTF 2.0 Specification: Skins](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html) (Khronos Group, 2021). The cleanest written definition of joints, inverse bind matrices and JOINTS_0 / WEIGHTS_0 vertex attributes, with at most 4 influences per set. Read the Skins section before writing an importer.
- [Using AnimationTree: Root motion](https://docs.godotengine.org/en/stable/tutorials/animation/animation_tree.html) (Godot Engine, 2026). Pick a root bone track, then read position, rotation and scale deltas from the AnimationTree each frame.

Shipped games:

- **Overgrowth**: Rosen illustrates a one-second roll with five keys and 60 display frames. Interpolating local rotations from the pelvis outward makes the wrist follow the arc of the arm. [Angular and linear keyframe blending](https://www.wolfire.com/blog/2010/04/Angular-and-linear-keyframe-blending/)
