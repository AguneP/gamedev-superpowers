# From Tennis for Two to Spacewar!

Also called: Tennis for Two, Spacewar!, OXO, oscilloscope game, William Higinbotham, Steve Russell, Brookhaven, history of video games, early computer games, Bertie the Brain, Nimrod, 1950s games.

A bouncing dot became a game when visitors could change its flight. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/first-video-games/

## Symptoms

- Ball lands short at low update rates
- Changing the render rate changes a throw

## Use it when

Compare step sizes when a throw misses its intended target or its landing changes with the display rate.

## Not when

Don't write your own ball integrator in a project that already uses the engine's rigidbody physics, unless the arc must be exactly the same on every run or machine (artillery, golf, replays). For a teaching demo or a retro look it is fine; for ordinary props let the engine do it. Never apply drag as velocity *= 0.99 per frame, because it depends on frame rate.

## Targets and checks

Replay one launch at fixed physics frequency across several display rates. Compare the first landing against a much finer integration of the same launch. Record the drift separately from display smoothness.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Integrate the same launch with semi-implicit Euler at 1 ms, 60 Hz and 15 Hz. Apply gravity and optional speed-dependent drag. Detect the first ground crossing, damp rebounds and compare landing positions against the 1 ms run. Keep display persistence independent of physics.

- **Unity:** Rigidbody2D applies gravity (Gravity Scale) and Linear Damping in FixedUpdate at Time.fixedDeltaTime.
- **Unreal:** Projectile Movement Component: Projectile Gravity Scale, Bounciness and Friction.
- **Godot:** RigidBody2D: gravity_scale and linear_damp. Custom trajectories go in _physics_process(delta).

## In VR

Thrown objects in VR use the same integration. Keep the physics step fixed so arcs match at 72, 90 and 120 Hz.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [The First Video Game?](https://www.bnl.gov/about/history/firstvideo.php) (Brookhaven National Laboratory, How Did He Do It?). Describes the analog computer, the gravity-and-drag trajectory and the 36 Hz display switching.
- [The Origin of Spacewar!](https://www.masswerk.at/spacewar/SpacewarOrigin.html) (J. M. Graetz, 1981, Spacewar! Complete). One of the designers recalls the computational cost of adding a star that pulls on the ships.
- [Spacewar!](https://www.computerhistory.org/pdp-1/spacewar/) (Computer History Museum, Whole page). Who wrote Spacewar!, when, and how much computation it needed on the PDP-1.
