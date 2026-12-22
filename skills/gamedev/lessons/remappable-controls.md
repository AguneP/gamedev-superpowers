# Controls people can change

Also called: remapping, rebinding, key bindings, hold to toggle, quick time event, one-handed, adaptive controller, motor accessibility, input actions.

Let players choose the key, and how it has to be pressed. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/remappable-controls/

## Symptoms

- can't rebind keys
- holding the button hurts my hand
- quick time events are impossible for me
- controls don't work on AZERTY keyboards
- prompts show the wrong button after remapping

## Use it when

In every game with input. Ship remapping in the first release, offer hold or toggle for aim, sprint, crouch and anything held longer than a moment, and give a single press or a skip for every mash and quick time event.

## Not when

Do not build a rebinding screen that lists only keyboard keys. Do not count system or Steam Input remapping as enough: it moves buttons but leaves your holds, mashes and prompts as they were.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- bindings: where each action sits
- stick swap, inversion and dead zone: how analog input reads
- hold or toggle: how long a muscle stays tense
- rapid press alternative: speed and endurance asked
- simultaneous presses: fingers needed at once
- timing windows: how precise a press has to be
- sensitivity: how far a movement goes
- game speed and automatic actions: how much input is needed at all
- prompt glyphs: whether the player can follow what they changed

## Shipping bar

What a shipped version does that a first working version leaves out: Every command remappable, touchpad swipes and controller shake included; every button hold can be a toggle and every rapid press a hold; default, right hand only, left hand only and custom control schemes.

Signs of the first-try version, to look for in a render or a run:
- Rebinding covers face buttons only
- Prompts show fixed glyphs after a rebind
- A quick time event has no other way through

From [The Last of Us Part II: Accessibility features detailed](https://blog.playstation.com/2020/06/09/the-last-of-us-part-ii-accessibility-features-detailed).

## Targets and checks

Rebind every action, save, restart and play through: no action is lost and every prompt shows the new input. Turn on every toggle and alternative and finish a section with no held button, no repeated fast presses and never two buttons at once. If the game claims one-handed play, finish it with one side of the controller. Search gameplay code for raw key names and expect none. Log presses per minute and the longest hold for one level, with the default settings and then with the alternatives on.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Route all input through named actions grouped by context. Add in-game rebinding for keyboard, mouse and gamepad, stick swap and inversion per axis included; save only overrides; swap on conflict within a context; keep reset to default and a cancel that cannot be bound away. Read every prompt glyph from the current binding. Offer toggle for each held action, a hold or a skip for rapid presses, no required simultaneous presses, and analog sensitivity adjustable at least 50% each way from the default. Keep menus usable with single presses. Reset toggled states on death, pause, cutscenes and loss of focus.

- **Unity:** With the Input System, start a rebind with PerformInteractiveRebinding on the action, save with SaveBindingOverridesAsJson and restore with LoadBindingOverridesFromJson. Hold and Tap are Interactions on a binding or action.
- **Unreal:** With Enhanced Input and UEnhancedInputUserSettings, MapPlayerKey and UnMapPlayerKey change a mapping, ResetAllPlayerKeysInRow restores it and ApplySettings with SaveSettings keep it. Press and hold are Triggers; build the toggle in your own state.
- **Godot:** Call InputMap.action_erase_events and action_add_event with the captured event, save your list with ConfigFile and restore defaults with load_from_project_settings. Bind physical_keycode to keep positions across layouts and name the key from key_label.

## Traps

Remapping buttons but not sticks, sensitivity or inversion. Prompts that still show the default button. A swap that leaves the menus without a confirm button because UI and gameplay share one action. Printing the US letter for a physical key to a player with another keyboard layout. A toggle for sprint, and then a mash prompt in the one boss fight. Leaving a toggle switched on after a death or a cutscene, so the character sprints alone.

## In VR

Offer a swap of hands, seated play, a grab that toggles so nobody squeezes a grip for minutes and, where the design allows, a way to play with one controller.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [XBOX Accessibility Guideline 107: Input](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-107-input) (Microsoft). A checklist for remapping, holds, rapid and simultaneous presses, sensitivity and touch targets.
- [The Last of Us Part II: Accessibility features detailed](https://blog.playstation.com/2020/06/09/the-last-of-us-part-ii-accessibility-features-detailed) (Naughty Dog, 2020). Remapping, hold to toggle and one-handed schemes as one shipped game offers them.
- [Input Bindings](https://docs.unity3d.com/Packages/com.unity.inputsystem@1.11/manual/ActionBindings.html) (Unity Technologies). Binding overrides and how to save and load them in the Input System.
- [InputActionRebindingExtensions](https://docs.unity3d.com/Packages/com.unity.inputsystem@1.11/api/UnityEngine.InputSystem.InputActionRebindingExtensions.html) (Unity Technologies). The call that listens for the player's next input during a rebind.
- [UEnhancedInputUserSettings](https://dev.epicgames.com/documentation/en-us/unreal-engine/API/Plugins/EnhancedInput/UEnhancedInputUserSettings) (Epic Games). Unreal's store for player key mappings and input settings.
- [InputMap](https://docs.godotengine.org/en/stable/classes/class_inputmap.html) (Godot Engine). How to change the events behind an action at run time.
- [InputEventKey](https://docs.godotengine.org/en/stable/classes/class_inputeventkey.html) (Godot Engine). The difference between physical keycode, keycode and the label on the key, with a drawing of two layouts.
- [KeyboardEvent: code property](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code) (MDN). The same trap on the web: the physical key is not the letter printed on it.
- [Accessibility Best Practices: Mobility Considerations](https://www.gdcvault.com/play/1027139/Accessibility-Best-Practices-Mobility) (Karen Stevens, 2021). Adapted devices, assists and simpler controls. The public page has only the summary.
- [Allow controls to be remapped / reconfigured](https://gameaccessibilityguidelines.com/allow-controls-to-be-remapped-reconfigured/) (Game Accessibility Guidelines). Who needs it, and why the console's own remapping does not replace the game's.
- [Avoid / provide alternatives to requiring buttons to be held down](https://gameaccessibilityguidelines.com/avoid-provide-alternatives-to-requiring-buttons-to-be-held-down/) (Game Accessibility Guidelines). Why holding is harder than pressing, and what toggles and automatic actions each give up.
- [Avoid repeated inputs (button-mashing/quick time events)](https://gameaccessibilityguidelines.com/avoid-repeated-inputs-button-mashingquick-time-events/) (Game Accessibility Guidelines). Players describe being stopped by fast presses, and the advice is to simplify them, skip them or turn them off.
