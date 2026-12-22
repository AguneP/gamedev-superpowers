# From Tennis for Two to Spacewar!

Also called: Tennis for Two, Spacewar!, OXO, oscilloscope game, William Higinbotham, Steve Russell, Brookhaven, history of video games, early computer games, Bertie the Brain, Nimrod, 1950s games.

A bouncing dot became a game when visitors could change its flight. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/first-video-games/

## Symptoms

- Ball lands short at low update rates
- Throw distance changes with the frame rate
- Grenade lands somewhere else on a slow machine
- The aiming line does not match where the shot lands

## Use it when

Compare step sizes when a throw misses its intended target or its landing changes with the display rate.

## Not when

Don't write your own ball integrator in a project that already uses the engine's rigidbody physics, unless the arc must be exactly the same on every run or machine (artillery, golf, replays). For a teaching demo or a retro look it is fine; for ordinary props let the engine do it. Never apply drag as velocity *= 0.99 per frame, because it depends on frame rate.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Where the force is applied: per fixed step, not per drawn frame
- How the position is updated: with the half term the step size hardly matters
- Drag written as a factor per frame: changes the arc with the frame rate
- The predicted arc: a formula on paper and a stepped body disagree, so step both the same way
- Smoothing between steps: changes only what you see, not where the ball lands

## Targets and checks

Replay one launch at fixed physics frequency across several display rates. The landings must be identical. Compare the first landing against a 1 ms run of the same launch and allow 1%, which a plain velocity-first step at 15 Hz fails. Record the drift separately from display smoothness.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Step the ball at a fixed rate and draw it separately. In each step take a = gravity - drag * v, then x += v * dt + 0.5 * a * dt * dt, then v += a * dt. The half term removes almost all of the drift. A throw of 6 across and 8 up from height 1 lands at 10.49. With velocity first and no half term it lands at 10.39 at 60 Hz and at 10.11 at 15 Hz; with the half term 15 Hz gives 10.48. When a step crosses the ground, find the crossing with t = y0 / (y0 - y1), place the ball there, reverse the vertical speed times 0.7 and spend the rest of the step after the bounce. Write drag as an acceleration, never as a factor per frame. Draw the ball between the last two steps so a slow step rate still looks smooth. If the game shows a predicted arc, run the same step function for it. Compare the landing with a 1 ms run of the same throw.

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

Shipped games:

- **Tennis for Two**: An analog computer whose manual showed how to plot a bouncing ball did the physics. Four amplifiers moved the ball, six detected the ground and net and passed control to the other player, and transistors switched court, net and ball on an oscilloscope at 36 Hz so that they looked like one picture. [The First Video Game?](https://www.bnl.gov/about/history/firstvideo.php)
