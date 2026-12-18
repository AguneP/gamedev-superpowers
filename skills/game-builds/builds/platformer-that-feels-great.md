# A platformer that feels great

*tune movement, jump forgiveness and camera until a plain box feels good to control* · beginner · a week

Platformer feel comes from a handful of numbers and small forgiving rules, and you cannot judge them by reading about them. Building the box first, with no art, lets you feel what each rule adds and shows that feel is engineering you can test, not talent.

**You end up with:** A one-screen-to-scrolling platformer with a controllable box: tuned run and jump, coyote time, input buffering, corner correction, a deadzone camera, a state machine and three short rooms, all driven by an automated input test.

**Build first:** [game-loop-arcade](game-loop-arcade.md)

## 1. Move a box through tiles without tunneling

Build a tile map and a box with integer pixel positions and a fractional remainder. Move one axis at a time and stop at the first solid tile. Add gravity.

**Check:** Standing on the floor, the box reports a velocity of 0 and its position does not change over 10 s. Walk into a wall at 60 px/s and at 600 px/s: both stop flush with the wall (gap of 0 px).

**Lessons:** [Fixed timestep](../../game-loop/lessons/fixed-timestep.md), [Tunneling](../../game-collision/lessons/tunneling.md), [Hitbox and hurtbox](../../game-collision/lessons/hitbox-hurtbox.md)

- [Celeste & TowerFall Physics](https://www.maddymakesgames.com/articles/celeste_and_towerfall_physics/index.html) (Maddy Thorson, 2020). The exact movement method of Celeste and TowerFall: remainders, one axis at a time and integer positions.

## 2. Tune acceleration and friction

Use separate numbers for ground acceleration, ground friction, turn-around deceleration and air control. Log speed against time.

**Check:** From rest the box reaches 95% of top speed in the time you chose (for example 0.12 s). Reversing direction takes less time than stopping. Write down the three numbers you picked.

**Lessons:** [Acceleration and friction](../../game-feel/lessons/acceleration-and-friction.md)

- [Platformer Toolkit](https://gmtk.itch.io/platformer-toolkit) (Mark Brown (Game Maker's Toolkit)). A set of sliders that lets you feel each movement number on a live character.
- [Celeste & TowerFall Physics](https://www.maddymakesgames.com/articles/celeste_and_towerfall_physics/index.html) (Maddy Thorson, 2020). Shows how a small set of constants drives movement in a shipped game.

## 3. Derive a jump from height and time

Choose jump height and time to the top and compute gravity and launch speed from them. Add a stronger gravity when falling and cut the jump when the button is released early.

**Check:** The apex is 4 tiles (within 1 px) when the button is held. A tap reaches at most 1.5 tiles. The same jump reaches the same apex when you run the loop at 30, 60 and 144 fps.

**Lessons:** [Fixed timestep](../../game-loop/lessons/fixed-timestep.md), [Acceleration and friction](../../game-feel/lessons/acceleration-and-friction.md)

- [Math for Game Programmers: Building a Better Jump](https://www.youtube.com/watch?v=hG9SzQxaCm8) (Kyle Pittman, 2016). Derives gravity and initial speed from height and time, and why a symmetric arc feels floaty.
- [Platformer Toolkit](https://gmtk.itch.io/platformer-toolkit) (Mark Brown (Game Maker's Toolkit)). Lets you compare jump shapes by feel.

## 4. Forgive the player

Add coyote time (about 6 frames after leaving a ledge), an input buffer (about 6 frames before landing) and corner correction that nudges the box around a ledge it clips by a few pixels.

**Check:** An automated test presses jump 5 frames after walking off a ledge and the jump works; at 8 frames it does not. Pressing jump 5 frames before landing makes the box jump the moment it lands. A 2 px corner clip no longer stops the jump.

**Lessons:** [Coyote time](../../game-feel/lessons/coyote-time.md), [Input buffering](../../game-feel/lessons/input-buffering.md)

- [Platformer Toolkit](https://gmtk.itch.io/platformer-toolkit) (Mark Brown (Game Maker's Toolkit)). Has coyote time and jump buffering as adjustable settings so you can feel the difference.
- [State (Game Programming Patterns)](https://gameprogrammingpatterns.com/state.html) (Bob Nystrom, 2014). A clean structure for the character states that these rules sit in.

## 5. Build a camera that helps

Follow the box with a deadzone, look ahead in the direction of travel and move vertically only when the box lands. Clamp to the room. If you use pixel art, snap the camera to whole pixels.

**Check:** While the box moves inside the deadzone the camera moves 0 px. When the box stands still the camera is still for at least 60 frames. Walking right makes the box sit left of center by the look-ahead distance.

**Lessons:** [Camera deadzone](../../game-feel/lessons/camera-deadzone.md), [Integer pixel scaling](../../game-art-2d/lessons/pixel-scaling.md), [Update order and tick groups](../../game-architecture/lessons/update-order-and-tick-groups.md)

- [Scroll Back: The Theory and Practice of Cameras in Side-Scrollers](https://www.gamedeveloper.com/design/scroll-back-the-theory-and-practice-of-cameras-in-side-scrollers) (Itay Keren, 2015). Surveys the camera methods used in side-scrollers and explains when each one fits.

## 6. Add states and feedback

Move the character logic into a state machine (idle, run, jump, fall, wall slide). Add a squash on landing, dust, a one-frame hit stop on pickups and sprite animation driven by state.

**Check:** A unit test lists every state transition and finds none that is not in your diagram. The landing squash returns to scale 1.0 within 150 ms.

**Lessons:** [Finite state machine](../../gameplay-systems/lessons/state-machine.md), [Squash and stretch](../../game-art-foundations/lessons/squash-and-stretch.md), [Sprite sheet animation](../../game-art-2d/lessons/sprite-sheet-animation.md), [Hit stop](../../game-feel/lessons/hit-stop.md)

- [State (Game Programming Patterns)](https://gameprogrammingpatterns.com/state.html) (Bob Nystrom, 2014). The State pattern, including why boolean flags break down.
- [Masahiro Sakurai on Creating Games](https://www.youtube.com/@sora_sakurai_en) (Masahiro Sakurai, 2022). Videos from the Sakurai channel on how animation, hit stop and responsiveness are tuned for feel in the games it covers.

## 7. Teach the mechanic in three rooms

Build three short rooms that teach and then test one mechanic, such as a double jump or a wall slide. Give the build to three people without telling them the controls.

**Check:** Each tester clears room 1 in under 2 minutes without help. Write down every place a tester died more than twice and change the room.

**Lessons:** [Teaching through level design](../../game-design/lessons/teaching-through-level-design.md), [Playtesting & killing your darlings](../../game-ideation/lessons/playtesting-and-kill-your-darlings.md), [Rapid graybox prototyping](../../game-ideation/lessons/rapid-prototyping.md)

- [Platformer Toolkit](https://gmtk.itch.io/platformer-toolkit) (Mark Brown (Game Maker's Toolkit)). A reference for which movement options make levels easier or harder.

## Go further

- Add a dash with a short lock-out and test that it cannot be buffered into a wall.
- Record inputs and add a ghost replay of your best run.
- Add moving platforms the player rides, using the remainder method.
- Write the whole feel test suite as a headless run with scripted input.

Background for people: https://gamedevsuperpowers.com/build/platformer-that-feels-great/
