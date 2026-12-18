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

## Do not use it when

Do not use this for jumps that must follow a hand-made animation curve; drive those by the animation. Do not add a fall multiplier to a game about precise, readable arcs such as artillery or golf.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Expose jump height (world units or tiles) and time to apex (seconds) as the tuning values. Derive gravity = 2*h/t^2 and launch speed = 2*h/t at load and whenever they change. Apply a separate fall gravity multiplier (1.5-3x) while velocity points down, and a cut (multiply upward velocity by 0.3-0.5) when the button is released during the rise. Step physics with a fixed timestep and assert in a test that the measured apex is within 1% of h.

- **Unity:** Compute gravity from height and time in OnValidate; apply it yourself to a kinematic controller or set Rigidbody2D.gravityScale = g / Physics2D.gravity.magnitude. Apply the fall multiplier in FixedUpdate.
- **Unreal:** Set JumpZVelocity = 2h/t and GravityScale = (2h/t^2) / 980 on UCharacterMovementComponent; use JumpMaxHoldTime or a custom StopJumping cut for variable height, and raise GravityScale while Velocity.Z < 0 for faster falls.
- **Godot:** Export jump_height and time_to_apex; compute gravity and jump_velocity in _ready() and apply them in _physics_process with move_and_slide().

## Traps

Tuning gravity and jump speed separately, so changing one breaks the height. Integrating with explicit Euler at a variable frame rate, which changes the apex with the frame rate. Applying the short-hop cut every frame the button is up instead of once. Using the same gravity for rising and falling, which looks floaty at heights a player wants to feel snappy.

## Check that it worked

Write a test that runs the jump at a fixed timestep and asserts the measured apex height and time are within 1% of the tuning values. Repeat at 30, 60 and 144 Hz render rates with fixed physics and confirm the apex does not change. Draw the predicted arc in a debug view and compare it with the trajectory.

## In VR

Artificial jumping is a strong comfort risk in VR. If you must have it, keep it short and symmetric, never add a fall multiplier, and offer a teleport alternative.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Math for Game Programmers: Building a Better Jump](https://www.gdcvault.com/play/1023148/Math-for-Game-Programmers-Building) (Kyle Pittman (Minor Key Games), 2016). Derives launch speed and gravity from height and time (or distance) to the apex, plus fall gravity and variable jump height. The source of every formula here.
- [Celeste & Forgiveness](https://maddymakesgames.com/articles/celeste_and_forgiveness/index.html) (Maddy Thorson, 2020). Celeste's jump details: variable height, halved gravity near the apex while the button is held, and other forgiveness rules around the jump.
- [Platformer Toolkit](https://gmtk.itch.io/platformer-toolkit) (Mark Brown (Game Maker's Toolkit), 2022). Playable: change jump height, duration and fall gravity while you play and see the arc.
- [Game Feel: A Game Designer's Guide to Virtual Sensation](https://www.routledge.com/Game-Feel-A-Game-Designers-Guide-to-Virtual-Sensation/Swink/p/book/9780123743282) (Steve Swink, 2008, Case study: Super Mario Brothers (measured jump and gravity values)). Frame measurements of a classic jump with different rising and falling gravity.
