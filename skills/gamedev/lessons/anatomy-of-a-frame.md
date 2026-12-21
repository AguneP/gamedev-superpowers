# What happens in a frame?

Also called: input sampling, game loop, refresh interval.

Follow a button press into the next picture. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/anatomy-of-a-frame/

## Symptoms

- Adding a spectator view doubles movement
- A second viewport spends jump twice

## Not when

Skip a custom loop when the engine already owns presentation.

## Targets and checks

Draw two views from one update and assert one movement increment and identical poses. Runnable recipes: [feel](../../game-verify/feel.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Separate sampling, simulation and rendering. Timestamp each stage and pass a read-only snapshot to every view.

- **Unity:** Sample actions in Update.
- **Unreal:** Capture actions before the pawn tick.
- **Godot:** Read actions before moving in _physics_process.

## Traps

Reading a button in the drawing code makes behavior depend on how many views you draw. Two cameras could spend one jump twice.

## In VR

Render both eyes from one game snapshot.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Game Loop](https://gameprogrammingpatterns.com/game-loop.html) (Robert Nystrom). Follow the input, simulation and rendering calls through one iteration.
- [Idle and Physics Processing](https://docs.godotengine.org/en/stable/tutorials/scripting/idle_and_physics_processing.html) (Godot Engine). Compare per-frame callbacks with the separate physics clock.
- [Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/) (Glenn Fiedler, 2004). The canonical article: accumulator loop, spiral of death, and interpolation between the last two states for smooth rendering.
  - Verified fact: Clamp incoming frameTime (e.g. min(frameTime, 0.25)) before adding to accumulator to prevent spiral of death after hitches.
  - Verified fact: Step simulation strictly by fixed dt while accumulator >= dt, then render interpolated state: prev * (1 - alpha) + curr * alpha where alpha = accumulator / dt.
