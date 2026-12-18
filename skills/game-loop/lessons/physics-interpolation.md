# Rendering between physics ticks

Also called: render interpolation, accumulator alpha, teleport reset.

Smooth a moving body without moving its collider. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/physics-interpolation/

## Symptoms

- A portal leaves a one-frame streak across the level
- The camera judders at physics frequency even at 144 fps

## Do not use it when

Skip added interpolation on an already interpolated transform.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Store previous and current poses per fixed tick. Render their blend using accumulator divided by step. Reset both on spawn and teleport.

- **Unity:** Enable Rigidbody interpolation and follow the resulting transform.
- **Unreal:** Blend a visual child after the movement tick.
- **Godot:** Reset history with reset_physics_interpolation after teleports.

## Traps

A camera following the raw collider still jerks even if the platform looks smooth. Follow its rendered pose.

## Check that it worked

At 25% remainder assert the displayed point is 45 for samples 40 and 60, while the simulation stays at 60.

## In VR

Keep tracked head poses out of delayed physics interpolation.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Using physics interpolation](https://docs.godotengine.org/en/stable/tutorials/physics/interpolation/using_physics_interpolation.html) (Godot Engine). Check the order of transform writes and how to reset history after teleporting.
- [Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/) (Glenn Fiedler, 2004). The canonical article: accumulator loop, spiral of death, and interpolation between the last two states for smooth rendering.
- [Apply interpolation to a Rigidbody](https://docs.unity3d.com/Manual/rigidbody-interpolation.html) (Unity). Compare the one-step visual delay with the overshoot of extrapolation.
