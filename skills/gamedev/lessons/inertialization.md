# Inertialization

Also called: pose offset, velocity continuity, dead blending.

Interrupt a gesture without snapping the wrist. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/inertialization/

## Symptoms

- The first interrupted transition is smooth but the second pops midway through the fade
- Cutting from a run to idle snaps the shoulders

## Not when

Keep an explicit crossfade if outgoing animation events must continue.

## Targets and checks

Sample on both sides of a cut and compare finite-difference velocities. Interrupt again halfway through and verify continuity. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Capture outgoing minus incoming pose and velocity. Evaluate a finite-duration offset with zero terminal value and slope. Rebase interrupted transitions from the rendered state.

- **Unity:** Sample the displayed pose in a playable graph.
- **Unreal:** Place an Inertialization node downstream of the requesting transition.
- **Godot:** Cache displayed joint state after AnimationTree evaluation.

## Traps

Reinterrupting from the raw clip loses the still-visible correction. Capture the current displayed pose and velocity. Large incoming speeds can also produce overshoot.

## In VR

Keep correction windows short near tracked limbs.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Inertialization: High-Performance Animation Transitions in 'Gears of War'](https://www.gdcvault.com/play/1025331/Inertialization-High-Performance-Animation) (David Bollo (Microsoft), 2018). The blending method motion matching depends on: a decaying offset from the old pose instead of evaluating two animations, with the maths for vectors and quaternions. Free on GDC Vault.
- [Animation Blueprint Blend Nodes in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-blueprint-blend-nodes-in-unreal-engine) (Epic Games). Check inertialization placement, duration and the handling of outgoing notifications.
- [Dead Blending](https://www.theorangeduck.com/page/dead-blending) (Daniel Holden, 2023). A simpler alternative to offset inertialization: extrapolate the old pose forward and cross-fade. Includes working code and honest notes on where it fails.

Shipped games:

- **Gears of War 4**: The Coalition kept the immediate turn and smoothed the visible discontinuity. The old pose and its velocity supplied the starting offset, which decayed as the new animation played. [Inertialization: High-Performance Animation Transitions in Gears of War](https://media.gdcvault.com/gdc2018/presentations/bollo_david_inertialization_high_performance.pdf)
