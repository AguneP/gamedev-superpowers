# A game loop and a tiny arcade game

*build the loop, input, collision and juice of a Breakout-style game with no engine* · beginner · a weekend

An engine hides the loop, the input timing and the collision order. Writing them yourself shows you why a game runs at the wrong speed on a fast monitor, why a fast ball goes through a thin wall and why a plain game feels dead until you add feedback. Every later build in this track reuses the loop you write here.

**You end up with:** A playable Breakout-style game in one HTML file that runs at the same speed on 30, 60 and 144 Hz displays, with screen shake, hit stop and particles, and no per-frame allocations.

## 1. Run a loop and move a square

Make a canvas page. Draw a square and move it every frame from the time elapsed since the last frame, using requestAnimationFrame.

**Check:** Set the speed to 300 px/s. The square crosses a 600 px canvas in 2.0 s (within 0.05 s) on a 60 Hz display and again when you throttle the tab to 30 fps in the browser's dev tools.

**Lessons:** [Delta time](../../game-loop/lessons/delta-time.md)

- [Anatomy of a video game](https://developer.mozilla.org/en-US/docs/Games/Anatomy) (MDN contributors). Shows what a game loop does in a browser and why requestAnimationFrame replaces a hand-made timer.
- [Window: requestAnimationFrame() method](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) (MDN contributors). The exact contract of the callback and the timestamp it receives.

## 2. Fix the timestep

Update the game at a fixed 60 Hz with an accumulator and draw as fast as the display allows. Clamp the frame time so a long pause does not trigger hundreds of updates. Interpolate the drawn position between the last two updates.

**Check:** Count updates for 10 s: 600 (plus or minus 1) on any display rate. Hide the tab for 5 s and show it again: at most the clamp's worth of updates run in the first frame, and the square does not jump.

**Lessons:** [Fixed timestep](../../game-loop/lessons/fixed-timestep.md), [Delta time](../../game-loop/lessons/delta-time.md), [Frame budget](../../game-loop/lessons/frame-budget.md)

- [Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/) (Glenn Fiedler, 2004). The accumulator pattern step by step, with the reason each simpler loop fails.
- [Game Loop (Game Programming Patterns)](https://gameprogrammingpatterns.com/game-loop.html) (Bob Nystrom, 2014). Compares the loop variants and what each one costs.

## 3. Read input once per update

Keep a keyboard state table. Record pressed and released edges as events and consume them at the start of each update, so a quick tap between two updates is never lost. Move a paddle with it.

**Check:** Hold a key for exactly 1 s: the log shows about 60 held updates and one pressed edge. Tap a key so briefly that it goes down and up within one frame: the paddle still moves for that update.

**Lessons:** [Feedback latency](../../game-design/lessons/feedback-latency.md), [Input buffering](../../game-feel/lessons/input-buffering.md)

- [2D breakout game using pure JavaScript](https://developer.mozilla.org/en-US/docs/Games/Tutorials/2D_breakout_game_pure_JavaScript) (MDN contributors). A complete, readable Breakout in plain JavaScript that you can compare your input code to.
- [Command (Game Programming Patterns)](https://gameprogrammingpatterns.com/command.html) (Bob Nystrom, 2014). Why separating input from the action it triggers pays off later for replays and rebinding.

## 4. Collide with a ball, walls and bricks

Add a ball, a paddle and a grid of bricks. Test circle against rectangle, resolve along the axis of least penetration and reflect the velocity. Move the ball in small sub-steps if it is fast.

**Check:** Fire the ball at the maximum speed at a 4 px wall from 1,000 random angles and positions: 0 times does it pass through. Run a 10-minute auto-play bot: the ball never ends up inside a brick.

**Lessons:** [Tunneling](../../game-collision/lessons/tunneling.md), [Hitbox and hurtbox](../../game-collision/lessons/hitbox-hurtbox.md), [Raycasting](../../game-collision/lessons/raycasting.md)

- [2D collision detection](https://developer.mozilla.org/en-US/docs/Games/Techniques/2D_collision_detection) (MDN contributors). The standard overlap tests for rectangles and circles with small code samples.
- [2D breakout game using pure JavaScript](https://developer.mozilla.org/en-US/docs/Games/Tutorials/2D_breakout_game_pure_JavaScript) (MDN contributors). Brick, ball and paddle collision in a full game, for comparison.

## 5. Add juice

Add screen shake that decays, a 2-3 frame hit stop on brick hits, a squash on the paddle, easing on the score counter and a short particle burst per brick. Add a sound per event.

**Check:** Shake returns to an exact offset of 0 within 300 ms and lasts the same time at 30 and 120 fps (within one frame). Record a 5 s clip with juice off and on: three people pick the one with juice as 'better to play'.

**Lessons:** [Screen shake](../../game-feel/lessons/screen-shake.md), [Hit stop](../../game-feel/lessons/hit-stop.md), [Squash and stretch](../../game-art-foundations/lessons/squash-and-stretch.md), [Easing](../../game-feel/lessons/easing.md), [Particle system](../../gameplay-systems/lessons/particle-system.md)

- [The art of screenshake](https://www.youtube.com/watch?v=AJdEqssNZ-U) (Jan Willem Nijman (Vlambeer), 2013). A live demo that adds one feedback effect at a time to a dull shooter and shows what each one adds.
- [Juice it or lose it](https://www.youtube.com/watch?v=Fy0aCDmgnxg) (Martin Jonasson and Petri Purho, 2012). The same idea on Breakout, with the exact order of effects.

## 6. Pool and profile

Reuse particle and bullet objects from a pool instead of creating them. Record a performance profile of a stress test with 500 particles.

**Check:** In the browser's performance recording the heap line stays flat (no sawtooth) during the stress test and no frame takes longer than 8 ms on your machine.

**Lessons:** [Object pooling](../../gameplay-systems/lessons/object-pooling.md), [Garbage collection hitches](../../game-performance/lessons/garbage-collection-hitches.md), [Profiling and instrumentation](../../game-performance/lessons/profiling-instrumentation.md)

- [Object Pool (Game Programming Patterns)](https://gameprogrammingpatterns.com/object-pool.html) (Bob Nystrom, 2014). How a pool works, why it avoids fragmentation and when it is not worth it.

## Go further

- Add a second game mode driven by the same loop, such as a vertical shooter with enemy waves.
- Record input per update and replay a whole run bit for bit from the log.
- Add gamepad support and show the input latency of keyboard against pad.
- Port the loop to another language or runtime and keep the same step counts.

Background for people: https://gamedevsuperpowers.com/build/game-loop-arcade/
