# What happens in a frame?

Also called: input sampling, game loop, refresh interval.

Follow a button press into the next picture. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/anatomy-of-a-frame/

## Symptoms

- Adding a spectator view doubles movement
- A second viewport spends jump twice

## Do not use it when

Skip a custom loop when the engine already owns presentation.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Separate sampling, simulation and rendering. Timestamp each stage and pass a read-only snapshot to every view.

- **Unity:** Sample actions in Update.
- **Unreal:** Capture actions before the pawn tick.
- **Godot:** Read actions before moving in _physics_process.

## Traps

Reading a button in the drawing code makes behavior depend on how many views you draw. Two cameras could spend one jump twice.

## Check that it worked

Draw two views from one update and assert one movement increment and identical poses.

## In VR

Render both eyes from one game snapshot.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Game Loop](https://gameprogrammingpatterns.com/game-loop.html) (Robert Nystrom). Follow the input, simulation and rendering calls through one iteration.
- [Idle and Physics Processing](https://docs.godotengine.org/en/stable/tutorials/scripting/idle_and_physics_processing.html) (Godot Engine). Compare per-frame callbacks with the separate physics clock.
- [Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/) (Glenn Fiedler, 2004). The canonical article: accumulator loop, spiral of death, and interpolation between the last two states for smooth rendering.
