# Arcades and hardwired games (1971–1978)

Also called: Pong, Atari Pong, Computer Space, Space Invaders, Breakout, discrete logic, TTL logic, hardwired games, Galaxian, Magnavox Odyssey, paddle bounce angle, 1970s arcade.

No CPU and no software. The rules were built from logic chips. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/arcade-hardware/

## Symptoms

- Rallies repeat the same bounce
- Player can't aim the ball

## Do not use it when

Don't replace physical reflection with a mapped angle in games whose fun is predicting physics, such as billiards, pinball or physics breakout. Use it where a rally that never changes is the problem and the player needs control. Don't use it for balls hitting walls or bricks, only for the paddle. If the ball can get stuck bouncing nearly horizontal, clamp the angle rather than adding more rules.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Split the paddle into N equal segments. On contact, compute the hit offset from the paddle's center, convert it to a segment index, and map that index to an outgoing angle between −60° and +60°. Keep the ball's speed constant. Compare with a mirror reflection, where the angle never changes.

- **Unity:** In OnCollisionEnter2D, take (contact.point.y − paddle.position.y) / halfHeight and set Rigidbody2D.linearVelocity from the mapped angle.
- **Unreal:** In OnComponentHit, compare Hit.ImpactPoint with the paddle's location and set the projectile velocity.
- **Godot:** KinematicCollision2D.get_position() relative to the paddle gives the offset; rotate the velocity by the mapped angle.

## Check that it worked

Simulate 1,000 hits at random offsets and assert the outgoing angle stays within -60 to +60 degrees and rises steadily with the offset, that the ball's speed is unchanged within 0.1%, and that the vertical speed never falls below a minimum so the ball cannot go flat. Then run a bot that aims for a corner: it should reach the target within one segment. Compare mean rally length with a mirror bounce, which should be endless for the same bot.

## In VR

Contact-point steering also applies to VR paddles and bats. Use the controller's velocity as well as the hit point.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Pong — World Video Game Hall of Fame](https://www.museumofplay.org/games/pong/) (The Strong National Museum of Play, 2015, Whole page). Pong's origin at Atari, Allan Alcorn's prototype and the earlier Magnavox Odyssey.
- [Timeline of Computer History: 1972](https://www.computerhistory.org/timeline/1972/) (Computer History Museum, 1972 entries). Dates for the Odyssey and Pong in the wider computing timeline.
- [Game Feel: A Game Designer's Guide to Virtual Sensation](https://www.routledge.com/Game-Feel-A-Game-Designers-Guide-to-Virtual-Sensation/Swink/p/book/9780123743282) (Steve Swink, 2008, Chapter 10, Game Feel in Asteroids & Classic Arcade Controls). Shows how simple mechanical input-to-angle curves created lasting skill expression on early hardware.
