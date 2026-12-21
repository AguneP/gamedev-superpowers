# Spacewar! and selective gravity

Also called: Spacewar!, PDP-1, gravity well, Dan Edwards, selective gravity.

One star, two paths and a machine too busy to bend both. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/spacewar-gravity/

## Symptoms

- Too many projectiles consume the simulation budget
- Some projectiles ignore a gravity field

## Use it when

Spend force calculations on objects whose curved paths affect play, provided players can recognize which paths stay straight.

## Not when

Avoid selective forces when the player relies on identical paths to predict a hit. Make exceptions visible.

## Targets and checks

At a fixed elapsed time before contact, enabling the second force should double the evaluation count. The unaccelerated shot should keep its launch height. Verify finite velocity at the capture radius.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Launch a probe and a nearby reference shot with identical velocities. Integrate central attraction at fixed intervals for the probe. Toggle the same pull for the shot. Record both paths, count force evaluations and terminate an attracted trajectory before the distance reaches zero.

- **Unity:** Apply a central force in FixedUpdate only to bodies with an explicit field mask.
- **Unreal:** Separate projectile movement from the per-body attraction update and count affected actors.
- **Godot:** Apply custom acceleration to eligible bodies in _physics_process and disable competing gravity.

## In VR

Keep the spectator camera independent of the probe’s acceleration.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Spacewar! Real-Time Capability of the PDP-1](https://www.masswerk.at/spacewar/decus1962/) (J. M. Graetz, 1962, The Game and The Heavy Star). The contemporary paper spells out which objects the star pulls and what happens near its center.
- [The Origin of Spacewar!](https://www.masswerk.at/spacewar/SpacewarOrigin.html) (J. M. Graetz, 1981, Spacewar! Complete). One of the designers recalls the computational cost of adding a star that pulls on the ships.
- [Inside Spacewar! — Part 6: Fatal Attraction – Gravity](https://www.masswerk.at/spacewar/inside/insidespacewar-pt6-gravity.html) (Norbert Landsteiner, 2014, The Code and A Final Note on Gravity). Traces the original arithmetic, collision radius and later hardware changes.
- [Spacewar!](https://www.computerhistory.org/pdp-1/spacewar/) (Computer History Museum, Whole page). Who wrote Spacewar!, when, and how much computation it needed on the PDP-1.
