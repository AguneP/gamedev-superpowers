# Fixed timestep

Also called: fixed update, FixedUpdate, physics step, physics tick, timestep, accumulator, fix your timestep, physics interpolation, jittery movement, Time.fixedDeltaTime, physics ticks per second, game loop.

Physics that ticks at a steady rate. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/fixed-timestep/

## Symptoms

- pushing a physics body makes it vibrate or overlap a wall
- physics behaves differently at different frame rates
- jumps reach different heights
- objects jitter relative to the camera

## Use it when

Use it for physics, character controllers, fighting games, replays and network simulation. Read buttons every frame and hand them to the next step. A menu, a particle effect or a simple puzzle game does not need it.

## Do not use it when

Do not add your own accumulator loop in an engine that already has one (FixedUpdate in Unity, _physics_process in Godot, physics substepping in Unreal); use it and add interpolation for rendering. Skip it for menus, simple puzzle games, particle effects and anything with no physics, replays or netcode. The signal that you need it: jump height or collision behaviour changes with frame rate, or things tunnel through walls on slow frames. A fixed step alone does not guarantee two machines agree, because floating-point and update order can differ.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Accumulate elapsed time and advance simulation in fixed steps. Preserve button edges across zero-step frames and consume each once. Save previous and current poses, then interpolate only for rendering with the remaining fraction. Bound catch-up work. If local slowdown is acceptable, discard excess whole steps and retain the fraction. Preserve every numbered command in network or replay simulations.

- **Unity:** Read input in Update and cache it for FixedUpdate. Moving a dynamic Rigidbody through its Transform bypasses normal contact motion. Use forces or a velocity controller (linearVelocity in Unity 6), preserving vertical motion. Use MovePosition for a kinematic body. Set Rigidbody interpolation on that moved body for smooth rendering; leave unrelated scripts and other bodies untouched unless they also move through Transform.
- **Unreal:** Project Settings > Physics: Substepping (Max Substep Delta Time, Max Substeps), or Tick Async Physics for a true fixed step.
- **Godot:** _physics_process at physics/common/physics_ticks_per_second; enable physics_interpolation (4.3+).

## Traps

Having no limit on the steps. A slow frame asks for more steps, which make the next frame slower still, until the game locks up. Drawing only the last state, so motion stutters on a 144 Hz screen. Reading a button press inside the step, where a frame with no steps loses it. Assuming a fixed step makes two machines agree. Floating-point results and update order can still differ.

## Check that it worked

Feed identical tick commands at 30, 60 and 144 display frames per second. Compare the jump peak and final simulation state at equal tick counts. At 60 Hz with a five-step cap and local slowdown, start empty and inject 110 ms. Expect five steps, one discarded whole step and 0.6 steps left. Check smooth rendering during constant motion. Press on a zero-step frame and check the next tick consumes the press exactly once.

## In VR

Hand-held objects driven at a 50 Hz physics rate on a 90/120 Hz display look jittery. Either run physics at the display rate (e.g. fixedDeltaTime = 1/90 or 1/120) or interpolate, and test with fast swings.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/) (Glenn Fiedler, 2004). The canonical article: accumulator loop, spiral of death, and interpolation between the last two states for smooth rendering.
- [Game Programming Patterns](https://gameprogrammingpatterns.com/game-loop.html) (Robert Nystrom, 2014, Game Loop chapter). Compares the loop variants (variable, fixed, fixed update + variable render) with their trade-offs.
- [Integration Basics](https://gafferongames.com/post/integration_basics/) (Glenn Fiedler, 2004). Why the integrator (Euler vs semi-implicit vs RK4) matters, and why a fixed step makes it predictable.
- [Physics interpolation (introduction)](https://docs.godotengine.org/en/stable/tutorials/physics/interpolation/physics_interpolation_introduction.html) (Godot docs, 2024). Clear engine-side explanation of tick vs frame with diagrams.
- [DOOM source: g_game.c — demo record/playback](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/g_game.c) (id Software, 1997). Demos store only each tic's player input (ticcmd); playback feeds those inputs back into the same deterministic game loop.
- [DOOM source: d_net.c — lockstep netplay](https://raw.githubusercontent.com/id-Software/DOOM/master/linuxdoom-1.10/d_net.c) (id Software, 1997). Peers swap only ticcmds; no game tic runs until every player's input for it has arrived.
- [Game Engine Black Book: Wolfenstein 3D, 2nd ed.](https://fabiensanglard.net/gebbwolf3d/) (Fabien Sanglard, 2018, Software chapter, §Action Phase: 3D Renderer (Life of a Frame)). Variable tics made demo playback machine-dependent; the book compares this with DOOM's locked 35 Hz tic.
- [Game Engine Black Book: DOOM](https://fabiensanglard.net/gebbdoom/) (Fabien Sanglard, 2018, Software chapter, §Fixed Time Steps). DOOM's 35 Hz game tic: why it made demos and netplay deterministic and what it cost.
- [Determinism](https://box2d.org/posts/2024/08/determinism/) (Erin Catto). See why parallel creation order and floating-point contraction affect repeatability.

Shipped games:

- **Overwatch**: An ECS architecture with a fixed simulation tick made prediction, rollback and resimulation manageable in a competitive shooter. ['Overwatch' Gameplay Architecture and Netcode](https://gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and)
- **Rocket League**: A fixed 120 Hz physics tick with client prediction and server corrections keeps a physics-driven car game playable online. [It IS Rocket Science! The Physics of 'Rocket League' Detailed](https://gdcvault.com/play/1024972/It-IS-Rocket-Science-The)
- **DOOM (1993)**: Every gameplay step runs at a fixed 35 tics per second and depends only on player input and a fixed random table. That makes demos tiny (input only) and lets netplay send just inputs in lockstep. The cost: one out-of-sync machine desyncs the whole game. [Game Engine Black Book: DOOM](https://fabiensanglard.net/gebbdoom/)
