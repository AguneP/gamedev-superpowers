# Delta time

Also called: dt, deltaTime, frame-rate independent, framerate independence, movement speed differs on fast monitors, time step, Time.deltaTime, frame independent movement, lerp smoothing, exponential smoothing, unscaledDeltaTime, FInterpTo.

Add 3 pixels every frame and the character runs at 180 pixels a second on a 60 Hz screen and 360 on a 120 Hz one. Delta time is how long the last frame took. Multiply speed by it and the distance per second stays the same on any machine. Smoothing has the same trap in disguise: moving 10% of the way to a target each frame also goes faster with more frames. Switch the demo to smoothing to see it.

**Read first** [Lerp smoothing is broken](https://www.youtube.com/watch?v=LSNQuFEDOyQ) by Freya Holmér. Shows why `lerp(a, b, k)` per frame depends on frame rate and derives the exact fix: `lerp(a, b, 1 - exp(-decay * dt))`.

## When to use it

Use it for everything that happens over time on screen: movement, timers, fades, camera follow. Use a fixed timestep for physics and for anything that must give the same result every run, because dt keeps the speed right but still changes the exact path.

## When not to use it

Do not multiply by dt for one-time changes (a jump impulse, a shot, a spawn), for mouse or touch movement (it already reports distance), or in a turn-based or tick-based game. Do not rely on a variable dt for physics, replays or anything that must give the same result every run: use a fixed timestep there. Smoothing written as lerp(a, b, 0.1) or lerp(a, b, k * dt) is still frame-rate dependent; use 1 - exp(-rate * dt). A game that is locked to one fixed update rate and has no frame-rate variation can skip it, but the habit costs nothing.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Write speeds in units per second and multiply by the frame's duration once, when adding them to a position. Apply one-time changes such as a jump as they are, without dt. For smoothing, use the blend factor 1 - exp(-rate * dt). Cap a very long frame at about 0.1 s, and accept that the game slows down for that moment.

- **Unity:** Time.deltaTime in Update (and it returns fixedDeltaTime inside FixedUpdate). Time.maximumDeltaTime clamps big frames. Time.unscaledDeltaTime ignores timeScale.
- **Unreal:** DeltaSeconds in Tick. FMath::FInterpTo/VInterpTo take dt but are not exactly frame-rate independent at low frame rates; for exact smoothing use the exp form.
- **Godot:** `delta` in _process / _physics_process. Use `lerp(a, b, 1.0 - exp(-k * delta))`.

## Symptoms

- the game feels different on another computer or refresh rate
- game runs faster on faster machines
- smoothing/follow speed changes with frame rate
- objects teleport after a hitch

## Mistakes to avoid

Multiplying twice, once when computing the velocity and again when moving, so the character gets slower as the frame rate goes up. Multiplying mouse movement by dt; the mouse already reports how far it moved. Using the game's dt for a pause menu that runs while game time is stopped. Testing on a single monitor. Cap the game at 30 fps for a minute and these mistakes show up.

## Check that it worked

Write a test that runs the movement for 2 s of game time with fake dt values of 1/30, 1/60, 1/144 and 1/240 and assert the final positions agree within 1%. Do the same for smoothing, a fade and a timer, and assert the elapsed time is the same. Inject one 0.5 s frame and assert dt is capped near 0.1 and nothing tunnels through a wall. Cap the real game at 30 fps for a minute and check that speeds look unchanged.

## In VR

Headsets refresh at 72 to 144 Hz depending on the device and mode (Quest 72/90/120, Valve Index up to 144, PSVR2 90/120), and runtimes can drop to half rate with reprojection when frames are missed. Code that assumed 60 fps breaks in a VR port: tie every per-frame constant to delta time and test at the lowest and highest rate you ship.

## Sources

- [Lerp smoothing is broken](https://www.youtube.com/watch?v=LSNQuFEDOyQ) (Freya Holmér, 2024). Shows why `lerp(a, b, k)` per frame depends on frame rate and derives the exact fix: `lerp(a, b, 1 - exp(-decay * dt))`.
- [Improved Lerp Smoothing](https://www.gamedeveloper.com/programming/improved-lerp-smoothing-) (Scott Lembcke (Howling Moon Software), 2018). Written version of the same derivation, with the 'fraction remaining after one second' parameterisation designers like.
- [Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/) (Glenn Fiedler, 2004). Explains why variable dt is fine for rendering and simple motion but not for physics, and leads into the fixed timestep.
- [Game Engine Architecture, 3rd ed.](https://www.gameenginebook.com/) (Jason Gregory (Naughty Dog), 2018, Ch. 8 The Game Loop and Real-Time Simulation (measuring and clamping time)). How engines measure frame time, why dt is clamped after breakpoints and hitches, and time scaling.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/delta-time

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
