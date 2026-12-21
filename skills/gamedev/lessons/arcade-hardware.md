# Pong and the hardwired paddle

Also called: Pong, Atari Pong, Computer Space, Space Invaders, Breakout, discrete logic, TTL logic, hardwired games, Galaxian, Magnavox Odyssey, paddle bounce angle, 1970s arcade.

Hit the same ball with the edge of the paddle and send it somewhere new. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/arcade-hardware/

## Symptoms

- Rallies repeat the same bounce
- Player can't aim the ball

## Use it when

Map contact position to a return angle when players should be able to aim by positioning a paddle.

## Not when

Don't replace physical reflection with a mapped angle in games whose fun is predicting physics, such as billiards, pinball or physics breakout. Use it where a rally that never changes is the problem and the player needs control. Don't use it for balls hitting walls or bricks, only for the paddle. If the ball can get stuck bouncing nearly horizontal, clamp the angle rather than adding more rules.

## Targets and checks

Sweep the hit point from top to bottom with one incoming vector. Check monotone vertical speed, bounded angles and a single response per hit. The plain paddle must preserve vertical speed and the model must preserve total speed.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Compare a mirror return with a constant-speed model that bins normalized contact height. Clamp the bin, map it to a signed angle, handle one bin as horizontal and reflect only on approach. Show the predicted return and record signed angles.

- **Unity:** In OnCollisionEnter2D, take (contact.point.y − paddle.position.y) / halfHeight and set Rigidbody2D.linearVelocity from the mapped angle.
- **Unreal:** In OnComponentHit, compare Hit.ImpactPoint with the paddle's location and set the projectile velocity.
- **Godot:** KinematicCollision2D.get_position() relative to the paddle gives the offset; rotate the velocity by the mapped angle.

## In VR

Contact-point steering also applies to VR paddles and bats. Use the controller's velocity as well as the hit point.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Pong: Vertical Ball Control](https://www.falstad.com/pong/vbc.html) (Paul Falstad, HIT and the paddle position bits). Trace the actual position inputs to the change in vertical speed.
- [Pong](https://www.falstad.com/pong/index.html) (Paul Falstad, Circuit simulation and schematics). Inspect the mix of logic chips and timers and the linked board diagrams.
- [50 Years of Fun With Pong](https://computerhistory.org/blog/50-years-of-fun-with-pong/) (Dag Spicer, 2022, The first prototype). Places Alcorn’s prototype at Atari and explains the constraints of building a cabinet.
- [Odyssey video game system](https://www.computerhistory.org/revolution/computer-games/16/190/782) (Computer History Museum, Date introduced). Dates the home console and explains why its games used screen overlays.
