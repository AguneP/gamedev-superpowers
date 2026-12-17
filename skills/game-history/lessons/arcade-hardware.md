# Arcades and hardwired games (1971–1978)

Also called: Pong, Atari Pong, Computer Space, Space Invaders, Breakout, discrete logic, TTL logic, hardwired games, Galaxian, Magnavox Odyssey, paddle bounce angle, 1970s arcade.

The first arcade video games were circuit boards, not programs. Engineers wired counters and logic gates together, and every rule cost chips and board space. Pong's paddle shows the trade. Rather than bouncing like a mirror, it is split into segments, and the segment the ball touches sets the outgoing angle. A few gates gave players a way to aim. The demo compares a mirror bounce with a segmented paddle.

**Read first** [Pong — World Video Game Hall of Fame](https://www.museumofplay.org/games/pong/) by The Strong National Museum of Play. Pong's origin at Atari, Allan Alcorn's prototype and the earlier Magnavox Odyssey.

## When not to use it

Don't replace physical reflection with a mapped angle in games whose fun is predicting physics, such as billiards, pinball or physics breakout. Use it where a rally that never changes is the problem and the player needs control. Don't use it for balls hitting walls or bricks, only for the paddle. If the ball can get stuck bouncing nearly horizontal, clamp the angle rather than adding more rules.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Split the paddle into N equal segments. On contact, compute the hit offset from the paddle's center, convert it to a segment index, and map that index to an outgoing angle between −60° and +60°. Keep the ball's speed constant. Compare with a mirror reflection, where the angle never changes.

- **Unity:** In OnCollisionEnter2D, take (contact.point.y − paddle.position.y) / halfHeight and set Rigidbody2D.linearVelocity from the mapped angle.
- **Unreal:** In OnComponentHit, compare Hit.ImpactPoint with the paddle's location and set the projectile velocity.
- **Godot:** KinematicCollision2D.get_position() relative to the paddle gives the offset; rotate the velocity by the mapped angle.

## Symptoms

- Rallies repeat the same bounce
- Player can't aim the ball

## Mistakes to avoid

"A mirror bounce is the realistic choice, so it is the right one." A mirror bounce lets a rally repeat forever, and the player cannot aim. A rule that gives players control beats physical accuracy.

## Check that it worked

Simulate 1,000 hits at random offsets and assert the outgoing angle stays within -60 to +60 degrees and rises steadily with the offset, that the ball's speed is unchanged within 0.1%, and that the vertical speed never falls below a minimum so the ball cannot go flat. Then run a bot that aims for a corner: it should reach the target within one segment. Compare mean rally length with a mirror bounce, which should be endless for the same bot.

## In VR

Contact-point steering also applies to VR paddles and bats. Use the controller's velocity as well as the hit point.

## Sources

- [Pong — World Video Game Hall of Fame](https://www.museumofplay.org/games/pong/) (The Strong National Museum of Play, 2015, Whole page). Pong's origin at Atari, Allan Alcorn's prototype and the earlier Magnavox Odyssey.
- [Timeline of Computer History: 1972](https://www.computerhistory.org/timeline/1972/) (Computer History Museum, 1972 entries). Dates for the Odyssey and Pong in the wider computing timeline.
- [Game Feel: A Game Designer's Guide to Virtual Sensation](https://www.routledge.com/Game-Feel-A-Game-Designers-Guide-to-Virtual-Sensation/Swink/p/book/9780123743282) (Steve Swink, 2008, Chapter 10, Game Feel in Asteroids & Classic Arcade Controls). Shows how simple mechanical input-to-angle curves created lasting skill expression on early hardware.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/arcade-hardware

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
