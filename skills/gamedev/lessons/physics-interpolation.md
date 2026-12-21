# Rendering between physics ticks

Also called: render interpolation, accumulator alpha, teleport reset.

Smooth a moving body without moving its collider. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/physics-interpolation/

## Symptoms

- A portal leaves a one-frame streak across the level
- The camera judders at physics frequency even at 144 fps

## Not when

Skip added interpolation on an already interpolated transform.

## Targets and checks

At 25% remainder assert the displayed point is 45 for samples 40 and 60, while the simulation stays at 60. Runnable recipes: [feel](../../game-verify/feel.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Store previous and current poses per fixed tick. Render their blend using accumulator divided by step. Reset both on spawn and teleport.

- **Unity:** Enable Rigidbody interpolation and follow the resulting transform.
- **Unreal:** Blend a visual child after the movement tick.
- **Godot:** Reset history with reset_physics_interpolation after teleports.

## Traps

A camera following the raw collider still jerks even if the platform looks smooth. Follow its rendered pose.

## In VR

Keep tracked head poses out of delayed physics interpolation.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Using physics interpolation](https://docs.godotengine.org/en/stable/tutorials/physics/interpolation/using_physics_interpolation.html) (Godot Engine). Check the order of transform writes and how to reset history after teleporting.
- [Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/) (Glenn Fiedler, 2004). The canonical article: accumulator loop, spiral of death, and interpolation between the last two states for smooth rendering.
  - Verified fact: Clamp incoming frameTime (e.g. min(frameTime, 0.25)) before adding to accumulator to prevent spiral of death after hitches.
  - Verified fact: Step simulation strictly by fixed dt while accumulator >= dt, then render interpolated state: prev * (1 - alpha) + curr * alpha where alpha = accumulator / dt.
- [Apply interpolation to a Rigidbody](https://docs.unity3d.com/Manual/rigidbody-interpolation.html) (Unity). Compare the one-step visual delay with the overshoot of extrapolation.
