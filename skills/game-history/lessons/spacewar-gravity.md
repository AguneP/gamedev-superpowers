# Spacewar! and selective gravity

Also called: Spacewar!, PDP-1, gravity well, Dan Edwards, selective gravity.

One star, two paths and a machine too busy to bend both. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/spacewar-gravity/

## Symptoms

- Too many projectiles consume the simulation budget
- Some projectiles ignore a gravity field

## Use it when

Spend force calculations on objects whose curved paths affect play, provided players can recognize which paths stay straight.

## Do not use it when

Avoid selective forces when the player relies on identical paths to predict a hit. Make exceptions visible.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Launch a probe and a nearby reference shot with identical velocities. Integrate central attraction at fixed intervals for the probe. Toggle the same pull for the shot. Record both paths, count force evaluations and terminate an attracted trajectory before the distance reaches zero.

- **Unity:** Apply a central force in FixedUpdate only to bodies with an explicit field mask.
- **Unreal:** Separate projectile movement from the per-body attraction update and count affected actors.
- **Godot:** Apply custom acceleration to eligible bodies in _physics_process and disable competing gravity.

## Check that it worked

At a fixed elapsed time before contact, enabling the second force should double the evaluation count. The unaccelerated shot should keep its launch height. Verify finite velocity at the capture radius.

## In VR

Keep the spectator camera independent of the probe’s acceleration.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Spacewar! Real-Time Capability of the PDP-1](https://www.masswerk.at/spacewar/decus1962/) (J. M. Graetz, 1962, The Game and The Heavy Star). The contemporary paper spells out which objects the star pulls and what happens near its center.
- [The Origin of Spacewar!](https://www.masswerk.at/spacewar/SpacewarOrigin.html) (J. M. Graetz, 1981, Spacewar! Complete). One of the designers recalls the computational cost of adding a star that pulls on the ships.
- [Inside Spacewar! — Part 6: Fatal Attraction – Gravity](https://www.masswerk.at/spacewar/inside/insidespacewar-pt6-gravity.html) (Norbert Landsteiner, 2014, The Code and A Final Note on Gravity). Traces the original arithmetic, collision radius and later hardware changes.
- [Spacewar!](https://www.computerhistory.org/pdp-1/spacewar/) (Computer History Museum, Whole page). Who wrote Spacewar!, when, and how much computation it needed on the PDP-1.
