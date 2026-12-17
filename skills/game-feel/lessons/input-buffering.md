# Input buffering

Also called: jump buffering, input queue, early press, buffered input, input leniency, pre-input, fighting game command buffer, action queuing, buffer window, press too early, input forgiveness, jump buffer.

A player falling toward the ground presses jump just before they touch it. The game checks the button, sees a character in the air and ignores it. From the player's side, the button did not work. A buffer keeps the press for about a tenth of a second and tries again each frame. In the demo both characters get the same early press, and only the bottom one jumps when it lands.

**Read first** [Celeste & Forgiveness](https://maddymakesgames.com/articles/celeste_and_forgiveness/index.html) by Maddy Thorson. Jump buffering explained alongside coyote time, from a game where both were tuned frame by frame.

## When to use it

Use it for jumps before landing, attacks pressed near the end of the previous swing, and turns in a maze game pressed before the corner. Fighting games use longer windows to let players chain moves. Skip it for actions that cannot be undone, such as spending a rare item.

## When not to use it

Don't buffer actions that cannot be undone, such as spending a rare item or confirming a purchase, and don't use one long window for every action. If the real problem is input lag, measure that first; a buffer hides it but doesn't fix it. Turn-based games and menus don't need it.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

On a press, store the action and the time. Each frame, if the action is allowed and the press is less than 0.1 s old, perform it and clear the buffer. Keep one slot per action, or only the latest press for combat. Clear everything when the player is hurt, dies or opens a menu.

- **Unity:** Input System: record `Time.time` in the action's performed callback; consume in Update/FixedUpdate if `Time.time - pressedAt < buffer`.
- **Unreal:** Enhanced Input has no buffer; store the timestamp in the Triggered handler. For attacks, open a 'buffer window' with an AnimNotifyState and queue the next action.
- **Godot:** In _unhandled_input or Input.is_action_just_pressed, store Time.get_ticks_msec() and consume on landing.

## Symptoms

- inputs pressed slightly early are ignored
- combos drop
- game feels unresponsive while landing or recovering

## Mistakes to avoid

Checking whether the button is held, not when it was pressed, so holding jump makes the character hop forever. Keeping the window so long that an old press fires after the player changed their mind. Forgetting to clear the buffer during a cutscene or a stun. Reading input only in the physics step, which can miss a quick tap between two steps.

## Check that it worked

Test with presses at 0, 50, 100 and 150 ms before landing: those within the window (0.1 s) must fire on landing and later ones must not, at 30, 60 and 144 fps. Assert a buffered press fires exactly once, that holding the button does not repeat the action, and that the buffer is empty after a stun, death or opening a menu. Log the delay between each press and its action.

## In VR

Buttons buffer the same way. For gesture inputs (swing, throw, grab), buffer the INTENT: e.g. a grab pressed just before the hand reaches an item should still grab it when it arrives within ~0.1–0.2 s.

## Shipped games

- **Celeste**: Late jumps count, early presses are remembered, and gravity halves at the peak of a held jump. Thorson lists each forgiveness trick and the mistake it absorbs. [Celeste & Forgiveness](https://maddymakesgames.com/articles/celeste_and_forgiveness/index.html)

## Sources

- [Celeste & Forgiveness](https://maddymakesgames.com/articles/celeste_and_forgiveness/index.html) (Maddy Thorson, 2020). Jump buffering explained alongside coyote time, from a game where both were tuned frame by frame.
- [SF Seminar, Hour 9: The Basics of Attacking — Attack Composition](https://web.archive.org/web/20250315143813/https://game.capcom.com/cfn/sfv/column/131432?lang=en) (Capcom (Shadaloo C.R.I.), 2019). Fighting-game view of startup/active/recovery frames, the timeline that input buffers are designed around.
- [Game Feel: A Game Designer's Guide to Virtual Sensation](https://www.routledge.com/Game-Feel-A-Game-Designers-Guide-to-Virtual-Sensation/Swink/p/book/9780123743282) (Steve Swink, 2008, Input metrics and Response metrics chapters). Why perceived responsiveness depends on accepting input slightly outside the 'correct' moment.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/input-buffering

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
