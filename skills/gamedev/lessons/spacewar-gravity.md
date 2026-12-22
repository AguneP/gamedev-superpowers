# Spacewar! and selective gravity

Also called: Spacewar!, PDP-1, gravity well, Dan Edwards, selective gravity.

One star, two paths and a machine too busy to bend both. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/spacewar-gravity/

## Symptoms

- Some bullets ignore the black hole
- Planet gravity should pull ships but not shots
- Orbits slowly spiral outward
- Gravity on every projectile is too slow

## Use it when

Spend force calculations on objects whose curved paths affect play, provided players can recognize which paths stay straight.

## Not when

Avoid selective forces when the player relies on identical paths to predict a hit. Make exceptions visible.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Which bodies the field pulls: a design choice about what players can aim
- Order of the update: velocity before position keeps an orbit closed
- Step rate: close passes need more steps than wide orbits
- Cost: on a modern CPU the pull is a few arithmetic operations. Profile first, because collision checks and drawing usually cost more
- Capture radius: too small and a body is shot out at absurd speed

## Targets and checks

At a fixed elapsed time before contact, enabling the second force should double the evaluation count. The unaccelerated shot should keep its launch height. Verify finite velocity at the capture radius.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Give every body a flag that says whether the star pulls it. In a fixed step, for each flagged body: d = star - position, r = length(d), acceleration = d * GM / r³, then velocity += acceleration * dt, then position += velocity * dt, in that order. The other order makes orbits grow: a circle of radius 200 at 60 steps a second is still at 200 after a minute with velocity first, and at 232 with position first. Choose GM from the orbit you want: GM = speed² * radius, so 60 units a second at radius 200 needs 720,000. Set a capture radius around the star and remove or teleport the body there, before r gets close to zero. If ships skim the star, run the whole field at 240 fixed steps instead of changing the step size near it. Make the exception easy to see: give straight shots another color or trail than curving ones. Count the pulls per step in a debug line.

- **Unity:** PointEffector2D on a trigger collider pulls bodies toward a point, with Force Mode set to Inverse Squared and a collider mask that picks who is pulled. For your own field, call Rigidbody2D.AddForce in FixedUpdate on the flagged bodies.
- **Unreal:** Add the pull in a fixed-step update, to Velocity for Projectile Movement actors and with AddForce for simulated bodies. RadialForceComponent is made for physics objects and destructibles.
- **Godot:** Area2D with a gravity_space_override, gravity_point on, gravity_point_unit_distance above 0 for inverse-square falloff, and a collision mask that picks which RigidBody2D it pulls. Bodies you move yourself need the acceleration added in _physics_process.

## In VR

Keep the spectator camera independent of the probe’s acceleration.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [The Origin of Spacewar!](https://www.masswerk.at/spacewar/SpacewarOrigin.html) (J. M. Graetz, 1981, Spacewar! Complete). One of the designers tells how the star made the display flicker, how that was fixed, and why the torpedoes fly straight through it.
- [Spacewar! Real-Time Capability of the PDP-1](https://www.masswerk.at/spacewar/decus1962/) (J. M. Graetz, 1962, The Game and The Heavy Star). The contemporary paper spells out which objects the star pulls and what happens near its center.
- [Inside Spacewar! — Part 6: Fatal Attraction – Gravity](https://www.masswerk.at/spacewar/inside/insidespacewar-pt6-gravity.html) (Norbert Landsteiner, 2014, The Code and A Final Note on Gravity). Traces the original arithmetic, collision radius and later hardware changes.
- [Spacewar!](https://www.computerhistory.org/pdp-1/spacewar/) (Computer History Museum, Whole page). Who wrote Spacewar!, when, and how much computation it needed on the PDP-1.

Shipped games:

- **Spacewar!**: Dan Edwards bought the time back by compiling each ship's outline into a short program at the start of a game, in place of reading the outline table every frame. Only as much gravity as the machine could afford went in: the pull on two ships. [The Origin of Spacewar](https://www.masswerk.at/spacewar/SpacewarOrigin.html)
