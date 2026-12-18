# Acceleration and friction

Also called: movement smoothing, ground friction, MoveTowards, braking deceleration, momentum, ice sliding, snappy movement, floaty movement, air control, MaxAcceleration, move_toward, slippery controls.

Speed that builds up and fades out. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/acceleration-and-friction/

## Symptoms

- movement feels icy
- movement feels robotic or too twitchy
- turning around is sluggish

## Use it when

Use it for any character or vehicle the player steers. Use nearly instant response where exact positions matter, as in a grid game or a bullet hell. Use long times for ships, sleds and ice. Change the times first and the top speed second, because the times do most of the work.

## Do not use it when

Don't add acceleration where the player expects exact, instant positions: grid movement, bullet hells, or menu cursors. Don't use it for VR walking or turning, where visible acceleration causes sickness. If the character feels different at different frame rates, fix the delta time handling first instead of changing the numbers.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Define movement by top speed, time to reach it and time to stop, then compute the rates from those. Each frame, step the velocity toward the requested speed by rate times dt. Start with 0.15 s to full speed and 0.1 s to stop, double the rate when the input opposes the velocity, and use about half of it in the air.

- **Unity:** Vector3.MoveTowards(velocity, input * maxSpeed, accel * dt) with separate accel/decel/turn rates.
- **Unreal:** CharacterMovementComponent: MaxAcceleration, BrakingDecelerationWalking, GroundFriction, bUseSeparateBrakingFriction, BrakingFriction, AirControl.
- **Godot:** velocity.x = move_toward(velocity.x, dir * max_speed, accel * delta).

## Traps

Multiplying the velocity by 0.9 each frame as friction, which stops the character sooner at a higher frame rate. Adding a push and a separate speed limit that fight each other, so a boost pad gets canceled on the next frame. Using the same low rate to turn around as to start, which makes the character feel stuck. Tuning with a gamepad and never trying a keyboard.

## Check that it worked

Record velocity over time for a full press and release. Time to reach 90% of top speed should match the design (for example 0.15 s) and time to stop should match too (0.1 s), within one frame, at 30, 60 and 144 fps. Assert that reversing direction is faster than starting from rest and that diagonal movement never exceeds the top speed by more than 0.1%. Plot speed against time and keep the plot with the change.

## In VR

In VR artificial locomotion the advice flips: visible acceleration causes vection sickness. Comfort guidance favors constant-speed movement with near-instant start and stop, plus snap turning. Keep acceleration for objects, not for the player's viewpoint.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Game Feel: A Game Designer's Guide to Virtual Sensation](https://www.routledge.com/Game-Feel-A-Game-Designers-Guide-to-Virtual-Sensation/Swink/p/book/9780123743282) (Steve Swink, 2008, Case study: Super Mario Brothers (measured acceleration, friction, air control)). A frame-measured breakdown of how a classic controller's acceleration and deceleration create its feel.
- [Sonic Physics Guide](https://info.sonicretro.org/Sonic_Physics_Guide) (Sonic Retro community, 2024). Exact acceleration, deceleration, friction and air values of the Genesis games, including the 'braking is stronger than friction' rule.
- [Math for Game Programmers: Building a Better Jump](https://gdcvault.com/play/1023148/Math-for-Game-Programmers-Building) (Kyle Pittman, 2016). Expressing motion parameters in designer-friendly units (time to peak, distance) instead of raw accelerations.
- [Platformer Toolkit](https://gmtk.itch.io/platformer-toolkit) (Mark Brown (Game Maker's Toolkit), 2022). Sliders for acceleration, deceleration and turn speed to feel each one.

Shipped games:

- **Celeste / TowerFall**: Splitting the world into Solids and Actors that move pixel by pixel keeps platformer collision tight and stops objects passing through walls. [Celeste & TowerFall Physics](https://maddymakesgames.com/articles/celeste_and_towerfall_physics)
