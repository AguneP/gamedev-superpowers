# The first video games (1952–1962)

Also called: Tennis for Two, Spacewar!, OXO, oscilloscope game, William Higinbotham, Steve Russell, Brookhaven, history of video games, early computer games, Bertie the Brain, Nimrod, 1950s games.

Before arcades, games ran on research machines nobody could buy. Tennis for Two (1958) showed a side view of a tennis court on a five-inch oscilloscope at Brookhaven National Laboratory. An analog computer solved the ball's motion under gravity and air drag, and a switching circuit alternated ball, net and court at 36 Hz so the eye saw one picture. In the demo, the ball's arc is computed rather than animated, and the phosphor leaves a trail. Switch the update rate to see how a digital loop samples the same motion in steps.

**Read first** [The First Video Game?](https://www.bnl.gov/about/history/firstvideo.php) by Brookhaven National Laboratory. Describes the analog computer, the gravity-and-drag trajectory and the 36 Hz display switching.

## When not to use it

Don't write your own ball integrator in a project that already uses the engine's rigidbody physics, unless the arc must be exactly the same on every run or machine (artillery, golf, replays). For a teaching demo or a retro look it is fine; for ordinary props let the engine do it. Never apply drag as velocity *= 0.99 per frame, because it depends on frame rate.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Integrate the ball every step: v += g·dt, v −= k·|v|·v·dt for drag, p += v·dt. Bounce on the ground by flipping vertical velocity and multiplying by a restitution below 1. Draw into a buffer that fades a little each frame to imitate phosphor persistence. Compare a continuous update (many small steps) with 15 Hz sampling.

- **Unity:** Rigidbody2D applies gravity (Gravity Scale) and Linear Damping in FixedUpdate at Time.fixedDeltaTime.
- **Unreal:** Projectile Movement Component: Projectile Gravity Scale, Bounciness and Friction.
- **Godot:** RigidBody2D: gravity_scale and linear_damp. Custom trajectories go in _physics_process(delta).

## Symptoms



## Mistakes to avoid

"Pong was the first video game." It was the first big commercial hit, in 1972. Earlier games existed, but they ran on one-off lab machines and were never sold.

## Check that it worked

Step the same throw at dt = 1/15, 1/60 and 1/240 and compare where it lands: with semi-implicit Euler the 1/60 and 1/240 results should differ by under 2%. After each bounce the apex height should shrink by the restitution squared (e.g. e = 0.8 gives 0.64 of the previous height, +/- 2%). Run the same simulation twice with a fixed step and assert the positions are bit-identical.

## In VR

Thrown objects in VR use the same integration. Keep the physics step fixed so arcs match at 72, 90 and 120 Hz.

## Sources

- [The First Video Game?](https://www.bnl.gov/about/history/firstvideo.php) (Brookhaven National Laboratory, How Did He Do It?). Describes the analog computer, the gravity-and-drag trajectory and the 36 Hz display switching.
- [Spacewar!](https://www.computerhistory.org/pdp-1/spacewar/) (Computer History Museum, Whole page). Who wrote Spacewar!, when, and how much computation it needed on the PDP-1.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/first-video-games

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
