# Jump arcs from height and time

Also called: jump arc, jump height, time to apex, variable jump height, short hop, fall gravity, fall multiplier, Building a Better Jump, jump velocity, JumpZVelocity, GravityScale.

Tune a jump in tiles and seconds, not gravity guesses. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/jump-arcs-from-height-and-time/

## Symptoms

- the jump feels floaty
- changing gravity breaks every jump in the level
- the jump reaches a different height at 30 and 144 fps
- players cannot do a short hop

## Use it when

Use it for any character that jumps under gravity, in 2D or 3D. Derive horizontal reach the same way: with run speed v, the distance to the apex is v·t, which lets designers size gaps in tiles. Skip it for jumps driven by root-motion animation, where the animation sets the arc.

## Not when

Do not use this for jumps that must follow a hand-made animation curve; drive those by the animation. Do not add a fall multiplier to a game about precise, readable arcs such as artillery or golf.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Time to apex: how quickly the rise ends. Launch speed and rising gravity both follow from it.
- Fall time (or falling gravity): how long the descent takes, usually shorter than the rise.
- Apex height: reach. The level's geometry depends on it.
- Apex shaping: lower gravity around the apex while the button is held gives time to steer; too much reads as hanging.
- Release cut or hold window: the shortest hop and how much of the height the button controls.
- Maximum fall speed: how long drops read and how hard a landing is to judge.
- Air control (horizontal acceleration in the air): often reported as a problem with the jump itself.
- Forgiveness windows (coyote time, input buffering): missed jumps, which players also describe as a bad jump.

## Shipping bar

What a shipped version does that a first working version leaves out: Celeste shapes the top of the arc and forgives near misses: gravity is halved at the peak of the jump while the button is held, a head bump on a corner nudges the character sideways around it, and jumping off a fast platform adds the platform's momentum, kept for a few frames after the platform stops.

Signs of the first-try version, to look for in a render or a run:
- The same gravity at the peak as everywhere else, so the top of the jump gives no time to adjust the landing
- A jump that clips a ceiling corner stops dead
- Jumping from a moving platform ignores the platform's speed

From [Celeste & Forgiveness](https://maddymakesgames.com/articles/celeste_and_forgiveness/index.html).

## Targets and checks

Write a test that runs the jump at a fixed timestep and asserts the measured apex height, time to apex and time from apex to landing against the targets (height within 1%, times within one step). Repeat at 30, 60 and 144 Hz render rates with fixed physics and confirm none of them change. Measure the shortest hop from a one-step press, and the horizontal reach at run speed against the widest gap in the level. Draw the predicted arc in a debug view and compare it with the trajectory. Runnable recipes: [feel](../../game-verify/feel.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Expose the arc as targets, not as gravity: apex height h (world units or tiles), time to apex t_up and time from apex back to the ground t_down (seconds). Derive at load and whenever a target changes: launch speed v0 = 2*h/t_up, rising gravity g_up = 2*h/t_up^2 and falling gravity g_down = 2*h/t_down^2. Changing how long the jump takes at the same height means changing t_up or t_down and recomputing v0 and both gravities together; a fall multiplier alone changes only the second half of the arc. Then shape the rest: a cap on fall speed, a cut when the button is released during the rise (multiply upward speed by 0.3-0.5 once, or end a hold window), and optionally lower gravity around the apex while the button is held. Air time is t_up + t_down and horizontal reach is run speed times air time, so check the level's gaps after any change. Step physics with a fixed timestep and assert in a test that the measured apex is within 1% of h.

- **Unity:** Compute gravity from height and time in OnValidate; apply it yourself to a kinematic controller or set Rigidbody2D.gravityScale = g / Physics2D.gravity.magnitude. Apply the fall multiplier in FixedUpdate.
- **Unreal:** Set JumpZVelocity = 2h/t and GravityScale = (2h/t^2) / 980 on UCharacterMovementComponent; for variable height prefer a custom cut in StopJumping, because JumpMaxHoldTime keeps pushing up while the button is held and lifts the apex above h; and raise GravityScale while Velocity.Z < 0 for faster falls.
- **Godot:** Export jump_height and time_to_apex; compute gravity and jump_velocity in _ready() and apply them in _physics_process with move_and_slide().

## Traps

Tuning gravity and jump speed separately, so changing one breaks the height. Integrating with explicit Euler at a variable frame rate, which changes the apex with the frame rate. Applying the short-hop cut every frame the button is up instead of once. Using the same gravity for rising and falling, which looks floaty at heights a player wants to feel snappy. Changing only the fall gravity when the whole arc should be quicker or slower: the rise stays as it was. Changing the arc without checking the gaps in the level, since air time sets how far the character travels.

## In VR

Artificial jumping is a strong comfort risk in VR. If you must have it, keep it short and symmetric, never add a fall multiplier, and offer a teleport alternative.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Math for Game Programmers: Building a Better Jump](https://www.gdcvault.com/play/1023148/Math-for-Game-Programmers-Building) (Kyle Pittman (Minor Key Games), 2016). Derives launch speed and gravity from height and time (or distance) to the apex, plus fall gravity and variable jump height. The source of every formula here.
  - Verified fact: Given target apex height h and time to apex t_h: initial vertical velocity v0 = 2 * h / t_h and rising gravity g = 2 * h / (t_h^2).
  - Verified fact: For horizontal-distance parameterization (apex at horizontal distance x_h at run speed v_x): v0 = 2 * h * v_x / x_h and g = 2 * h * (v_x^2) / (x_h^2).
- [Celeste & Forgiveness](https://maddymakesgames.com/articles/celeste_and_forgiveness/index.html) (Maddy Thorson, 2020). Celeste's jump details: variable height, halved gravity near the apex while the button is held, and other forgiveness rules around the jump.
- [Celeste Player.cs](https://github.com/NoelFB/Celeste/blob/master/Source/Player/Player.cs) (Noel Berry, Maddy Thorson (Extremely OK Games)). The shipped numbers behind the article: gravity, launch speed, fall cap, the half-gravity rule at the peak and the hold window for variable height.
  - Verified fact: Gravity is multiplied by 0.5 while the absolute vertical speed is under 40 (HalfGravThreshold) and jump is held. The constants are Gravity = 900, JumpSpeed = -105 and MaxFall = 160, in pixels and seconds.
  - Verified fact: Variable height uses a hold window, not a cut: for VarJumpTime = 0.2 s after launch, holding jump keeps the upward speed at the launch speed, and releasing ends the window at once.
- [Platformer Toolkit](https://gmtk.itch.io/platformer-toolkit) (Mark Brown (Game Maker's Toolkit), 2022). Playable: change jump height, duration and fall gravity while you play and see the arc.
- [Game Feel: A Game Designer's Guide to Virtual Sensation](https://www.routledge.com/Game-Feel-A-Game-Designers-Guide-to-Virtual-Sensation/Swink/p/book/9780123743282) (Steve Swink, 2008, Case study: Super Mario Brothers (measured jump and gravity values)). Frame measurements of a classic jump with different rising and falling gravity.

Shipped games:

- **Psychonauts 2**: Raz's jump is split into launch, two float and fall phases, tuned apart. The shipped ground jump uses 1.45 times default gravity on the way up, 0.26 while floating and 1.5 in the drop. [Behind the Code: Designing Raz's Jump](https://www.doublefine.com/news/devin-article-raz-jump)
