# Input buffering

Also called: jump buffering, input queue, early press, buffered input, input leniency, pre-input, fighting game command buffer, action queuing, buffer window, press too early, input forgiveness, jump buffer.

Remember a press that came slightly early. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/input-buffering/

## Symptoms

- inputs pressed slightly early are ignored
- combos drop
- game feels unresponsive while landing or recovering

## Use it when

Use it for jumps before landing, attacks pressed near the end of the previous swing, and turns in a maze game pressed before the corner. Fighting games use longer windows to let players chain moves. Skip it for actions that cannot be undone, such as spending a rare item.

## Not when

Don't buffer actions that cannot be undone, such as spending a rare item or confirming a purchase, and don't use one long window for every action. If the real problem is input lag, measure that first; a buffer hides it but doesn't fix it. Turn-based games and menus don't need it.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Window length: how early a press still counts
- What consumes it: the exact state change that fires the action, such as landing or the end of a recovery
- Held or tapped: whether the button must still be down when the action fires
- What clears it: damage, death, menus and newer presses
- Order in the frame: read input before the state update, or the action is one frame late
- Neighbouring windows: coyote time and corner correction cover the other near misses
- Latency of the chain from button to picture, which no buffer hides

## Shipping bar

What a shipped version does that a first working version leaves out: Celeste lets a jump pressed shortly before landing, and still held, fire on the exact frame of landing. It is one of a set of windows that all lean the player's way, next to coyote time, a lighter gravity at the top of the jump and nudging the character around corners.

Signs of the first-try version, to look for in a render or a run:
- Pressing jump a few frames before the feet touch does nothing and the player has to press again
- The buffered action fires a frame or more after the landing instead of on it
- Jump is buffered but every other forgiveness window is strict, so near misses still feel ignored

From [Celeste & Forgiveness](https://maddymakesgames.com/articles/celeste_and_forgiveness/index.html).

## Targets and checks

Test with presses at 0, 50 and 150 ms before landing: those within the window (0.1 s) must fire on landing and later ones must not, at 30, 60 and 144 fps. Assert a buffered press fires exactly once, that holding the button does not repeat the action, and that the buffer is empty after a stun, death or opening a menu. Log the delay between each press and its action. Runnable recipes: [feel](../../game-verify/feel.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

On a press, store the action and the time. Each frame, if the action is allowed and the press is less than 0.1 s old, perform it and clear the buffer. Keep one slot per action, or only the latest press for combat. Clear everything when the player is hurt, dies or opens a menu.

- **Unity:** Input System: record `Time.time` in the action's performed callback; consume in Update/FixedUpdate if `Time.time - pressedAt < buffer`.
- **Unreal:** Enhanced Input has no buffer; store the timestamp in the Started handler. Triggered fires every tick while the button is held by default, which would refresh the buffer forever. For attacks, open a 'buffer window' with an AnimNotifyState and queue the next action.
- **Godot:** In _unhandled_input or Input.is_action_just_pressed, store Time.get_ticks_msec() and consume on landing.

## Traps

Checking whether the button is held, not when it was pressed, so holding jump makes the character hop forever. Keeping the window so long that an old press fires after the player changed their mind. Forgetting to clear the buffer during a cutscene or a stun. Reading input only in the physics step, which can miss a quick tap between two steps.

## In VR

Buttons buffer the same way. For gesture inputs (swing, throw, grab), buffer the INTENT: e.g. a grab pressed just before the hand reaches an item should still grab it when it arrives within ~0.1–0.2 s.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Celeste & Forgiveness](https://maddymakesgames.com/articles/celeste_and_forgiveness/index.html) (Maddy Thorson, 2020). Jump buffering explained alongside coyote time, from a game where both were tuned frame by frame.
- [SF Seminar, Hour 9: The Basics of Attacking — Attack Composition](https://web.archive.org/web/20250315143813/https://game.capcom.com/cfn/sfv/column/131432?lang=en) (Capcom (Shadaloo C.R.I.), 2019). Fighting-game view of startup/active/recovery frames, the timeline that input buffers are designed around.
- [Game Feel: A Game Designer's Guide to Virtual Sensation](https://www.routledge.com/Game-Feel-A-Game-Designers-Guide-to-Virtual-Sensation/Swink/p/book/9780123743282) (Steve Swink, 2008, Input metrics and Response metrics chapters). Why perceived responsiveness depends on accepting input slightly outside the 'correct' moment.

Shipped games:

- **Celeste**: Late jumps count, early presses are remembered, and gravity halves at the peak of a held jump. Thorson lists each forgiveness trick and the mistake it absorbs. [Celeste & Forgiveness](https://maddymakesgames.com/articles/celeste_and_forgiveness/index.html)
