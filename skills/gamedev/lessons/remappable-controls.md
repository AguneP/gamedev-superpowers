# Controls people can change

Also called: remapping, rebinding, key bindings, hold or toggle, button mashing, quick time event, motor accessibility, one-handed play, control scheme.

Let players choose the key, and how it has to be pressed. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/remappable-controls/

## Symptoms

- players ask to change the keys
- a player with one hand cannot reach the buttons
- holding the button to sprint or aim hurts
- nobody with tired hands gets past the button mashing part
- the prompt shows the wrong key after remapping
- WASD is in the wrong place on a French keyboard

## Use it when

In every game with buttons, from the first prototype. Name the actions first and bind keys to them after. Offer hold or toggle for anything held for long, such as aiming, sprinting and crouching, and a hold or a skip for anything tapped fast. The console's own remapping is a safety net: only the game can show the right button in its prompts, or keep separate bindings for walking and driving.

## Not when

Do not count a set of fixed presets as remapping, and do not treat remapping as a fix for fast taps or long holds.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Which key: whether the hand can reach it
- Tap, hold or toggle: what the finger has to do
- Number of actions and of buttons pressed together: how much there is to reach and remember
- Taps or seconds needed: how much strength and speed the moment asks for
- Automatic help, such as auto sprint: whether the press is needed at all
- Prompts that follow the binding: whether the player still knows what to press

## Targets and checks

Rebind every action to a different key, restart, and play the first level: each action works and each prompt shows the new key. Search gameplay code for raw key names and expect none. Log presses per minute and the longest hold for one level, first with default settings and then with the toggle and hold alternatives on. With an alternative chosen for each action, no required step should need repeated fast presses or a long hold. Runnable recipes: [performance](../../game-verify/performance.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Read input through named actions only, with bindings stored as data and saved with the settings. Let the player bind every action to any key or button inside the game, including menus and vehicles, and detect conflicts. Add a hold or toggle setting for each held action and a tap or hold setting for repeated presses. Build every on-screen prompt from the current binding. Reset toggled states on death, pause, cutscenes and loss of focus.

- **Unity:** Use Input System actions and apply binding overrides at runtime, which leave the original binding intact. Overrides are not saved with the actions asset, so save and load them yourself. Take prompt text from the binding's display string.
- **Unreal:** Use Enhanced Input, which supports remapping at runtime. Keep key choices in the player's settings and the hold or toggle rule in one place next to the action. Do not read raw keys in gameplay Blueprints.
- **Godot:** Change bindings through InputMap with action_erase_event and action_add_event, and write the result to your own settings file. Gameplay should test actions, never key codes.

## Traps

Remapping the key while the prompts and the tutorial still show the old one. Leaving a few actions fixed, often the menu, the Esc key or the vehicle controls. Only swapping two buttons, so an action cannot go to a free one. Letting a new binding take a key without telling the player which action lost it. Leaving a toggle switched on after a death or a cutscene, so the character sprints alone.

## In VR

Allow every action to move to the other hand, and offer a toggle for gripping, because carrying an object can mean holding a button for minutes.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Xbox Accessibility Guideline 107: Input](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/107) (Microsoft). Asks for full remapping inside the game and for alternatives to fast presses and long holds, with Gears 5, Minecraft and The Long Dark as examples.
- [The Last of Us Part II: Accessibility features detailed](https://blog.playstation.com/2020/06/09/the-last-of-us-part-ii-accessibility-features-detailed) (Matthew Gallant, Naughty Dog). A shipped list: every command can be remapped, every hold can be a toggle and every rapid press can be a hold.
- [Allow controls to be remapped / reconfigured](https://gameaccessibilityguidelines.com/allow-controls-to-be-remapped-reconfigured/) (Game Accessibility Guidelines). Who needs it, and why the console's own remapping does not replace the game's.
- [Avoid / provide alternatives to requiring buttons to be held down](https://gameaccessibilityguidelines.com/avoid-provide-alternatives-to-requiring-buttons-to-be-held-down/) (Game Accessibility Guidelines). Why holding is harder than pressing, and what toggles and automatic actions each give up.
- [Avoid repeated inputs (button-mashing/quick time events)](https://gameaccessibilityguidelines.com/avoid-repeated-inputs-button-mashingquick-time-events/) (Game Accessibility Guidelines). Players describe being stopped by fast presses, and the advice is to simplify them, skip them or turn them off.
- [Input Bindings](https://docs.unity3d.com/Packages/com.unity.inputsystem@1.8/manual/ActionBindings.html) (Unity). How to override a binding while the game runs, and how to save what the player chose.
- [KeyboardEvent: code property](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code) (MDN). The difference between a key's position and its letter, which decides where WASD lands on an AZERTY keyboard.
