# What happens in a frame?

Also called: input sampling, game loop, refresh interval.

Follow a button press into the next picture. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/anatomy-of-a-frame/

## Symptoms

- the camera lags one frame behind the player
- my input arrives a frame late
- Adding a spectator view doubles movement
- A second viewport spends jump twice

## Not when

Skip a custom loop when the engine already owns presentation.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Where the input is read: decides whether a press waits for the next turn
- Order of the systems: a camera or a weapon that updates too early shows last frame's pose
- Physics steps per frame: with none due, a press has to wait
- Frames queued for the graphics card and the display: delay that no change in the loop removes

## Targets and checks

Draw two views from one update and assert one movement increment and identical poses. Then log the frame number of a press, of the first changed pose and of the camera that shows it. The camera must use the pose of the same frame, and the pose must change within one simulation step of the press. Runnable recipes: [feel](../../game-verify/feel.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Run every frame in one order: read the input once, run the fixed simulation steps that are due (sometimes none), move animation and camera, then draw. Drawing only reads: keep gameplay out of render callbacks, so a second camera, a shadow pass or a skipped picture changes nothing. Keep a button press until a simulation step has used it, then clear it. Place the camera after everything it follows has moved. When you hunt for a delay, log the frame number at each stage.

- **Unity:** The order is FixedUpdate (zero or more times), Update, LateUpdate, rendering. Read buttons in Update and move a follow camera in LateUpdate. Keep gameplay out of OnWillRenderObject and the camera render callbacks, which run once per camera.
- **Unreal:** Tick groups run in the order TG_PrePhysics, TG_DuringPhysics, TG_PostPhysics, then the cameras update, then TG_PostUpdateWork. Move characters before physics and trace a laser sight after it. When one actor needs another's result, call AddTickPrerequisiteActor.
- **Godot:** In a frame the _physics_process steps run first, then _process. Move bodies in the first. Let a camera follow in _process with a higher process_priority than its target, because lower values run first.

## Traps

Reading a button in the drawing code makes behavior depend on how many views you draw. Two cameras could spend one jump twice.

## In VR

Render both eyes from one game snapshot.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Game Loop](https://gameprogrammingpatterns.com/game-loop.html) (Robert Nystrom, 2014). Follow the input, simulation and rendering calls through one iteration.
- [Idle and Physics Processing](https://docs.godotengine.org/en/stable/tutorials/scripting/idle_and_physics_processing.html) (Godot Engine). Compare per-frame callbacks with the separate physics clock.
- [Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/) (Glenn Fiedler, 2004). The canonical article: accumulator loop, spiral of death, and interpolation between the last two states for smooth rendering.
  - Verified fact: Clamp incoming frameTime (e.g. min(frameTime, 0.25)) before adding to accumulator to prevent spiral of death after hitches.
  - Verified fact: Step simulation strictly by fixed dt while accumulator >= dt, then render interpolated state: prev * (1 - alpha) + curr * alpha where alpha = accumulator / dt.
- [Parallelizing the Naughty Dog Engine Using Fibers](http://www.swedishcoding.com/wp-content/uploads/2015/03/parallelizing_the_naughty_dog_engine_using_fibers.pdf) (Christian Gyrling (Naughty Dog), 2015, Slides 53 to 74). How a shipped console engine ran game logic, render logic and the GPU at the same time on different frames, and why it came to treat a frame as data passed between those stages rather than a span of time.
