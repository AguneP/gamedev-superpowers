# Coyote time

Also called: coyote jump, ledge forgiveness, jump grace period, late jump, ledge grace, platformer jump forgiveness, grace jump, jump forgiveness, edge jump, Wile E. Coyote, jump leniency, coyote.

A grace period after you leave the ledge. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/coyote-time/

## Symptoms

- players say 'I pressed jump!' at ledges
- jumps at the end of platforms get eaten

## Use it when

Add it to any game where the player runs and jumps off edges. It covers presses that come late; input buffering covers presses that come early, and most platformers use both. Shorten it or turn it off in a game about exact positions, where leaving the ground is meant to be final.

## Do not use it when

Don't add coyote time to a game where leaving the ground is meant to be final, such as a precision platformer built around exact edge jumps, or to flying and swimming movement. If the player already gets odd jump failures while standing, the ground check is flickering (slopes, CharacterController.isGrounded between Move calls); fix that first because coyote time would hide it. Keep the window short, around 0.1 s, rather than raising it until the complaints stop.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Keep a timer that resets while the player is grounded and counts up in the air. Accept a jump press while it reads less than 0.12 s. Expire the timer the moment a jump starts, so one ledge never grants two jumps.

- **Unity:** Track `lastGroundedTime` from CharacterController.isGrounded (or your ground probe). Note isGrounded only updates after Move().
- **Unreal:** ACharacter has no coyote time built in. Override CanJumpInternal_Implementation() to also allow a jump while time since leaving the floor (or in MOVE_Falling without having jumped) is under the window.
- **Godot:** In _physics_process: if is_on_floor() reset the timer; allow jump while timer > 0.

## Traps

Leaving the timer open after a jump, which gives a free second jump in the air. Letting the ground check still report contact on the takeoff frame, so the timer resets at once. Counting frames instead of seconds, which halves the grace period at 120 fps. Starting the fall animation on the first airborne frame, so a jump that works still looks like a mistake.

## Check that it worked

Log the time between leaving the ground and the jump press for every accepted and rejected jump; presses up to the grace window (for example 100 ms) must be accepted and later ones rejected. Write a test that steps the controller at 30, 60 and 144 fps and asserts the window is the same in milliseconds. Check that a coyote jump cannot fire twice and that jumping resets the timer.

## In VR

Only applies to artificial-locomotion jumping. Jumping in VR is a comfort risk on its own; if you have it, coyote time reduces surprise falls.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Celeste & Forgiveness](https://maddymakesgames.com/articles/celeste_and_forgiveness/index.html) (Maddy Thorson, 2020). A shipped game's list of forgiveness mechanics (coyote time, jump buffering, corner correction, halved gravity at the apex) with the reasoning behind each.
- [Math for Game Programmers: Building a Better Jump](https://gdcvault.com/play/1023148/Math-for-Game-Programmers-Building) (Kyle Pittman (Minor Key Games), 2016). Derives jump velocity and gravity from designer terms (height, distance to peak), the clean way to set up the jump that coyote time extends.
- [Platformer Toolkit](https://gmtk.itch.io/platformer-toolkit) (Mark Brown (Game Maker's Toolkit), 2022). Playable sandbox: toggle coyote time and jump buffer and feel the difference immediately. Good for convincing designers.

Shipped games:

- **Celeste**: Late jumps count, early presses are remembered, and gravity halves at the peak of a held jump. Thorson lists each forgiveness trick and the mistake it absorbs. [Celeste & Forgiveness](https://maddymakesgames.com/articles/celeste_and_forgiveness/index.html)
