# Accessibility from the start

Also called: accessibility, barrier, assist mode, presets, options menu, disabled players, Xbox Accessibility Guidelines, Game Accessibility Guidelines.

Find what stops people from playing, while it is still cheap to change. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/planning-accessibility/

## Symptoms

- how do I make my game accessible
- which accessibility options should my game have
- we want to add accessibility before launch
- players with disabilities can't finish the game
- where do I start with accessibility

## Use it when

At the design document stage, then again at every milestone that adds a new thing the player must see, hear or do. A game already in production still gains from the list: fix what is cheap now and note what needs a rebuild.

## Not when

Do not copy the option list of a large studio game into a small one: an option that is not tested is a bug with a menu entry. Do not claim the game is accessible; say which barriers were removed and how that was checked. Do not lock rewards or endings behind having the options off.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- timing of the decision: whether an option is a setting or a rebuild
- defaults: what a player gets who never opens the menu
- options at first launch: whether they can be found before they are needed
- presets: how many settings one choice turns on
- individual settings: how closely the game fits one person
- a design change for everyone: removes the barrier with no option at all
- game speed and assists: how much the game asks of reaction and strength
- testing with disabled players: whether the options work for the people they are for

## Shipping bar

What a shipped version does that a first working version leaves out: Presets for vision, hearing and motor needs that each set many options at once, with every setting behind them still adjustable on its own; more than 60 settings that include full control remapping, HUD size and color, subtitle styling, cues that show sounds on screen and a way to skip puzzles.

Signs of the first-try version, to look for in a render or a run:
- An options menu with only volume and brightness
- One difficulty slider as the whole answer
- Options that cannot be changed during play

From [The Last of Us Part II: Accessibility features detailed](https://blog.playstation.com/2020/06/09/the-last-of-us-part-ii-accessibility-features-detailed).

## Targets and checks

Every row of the barrier list ends as built, deferred with a reason, or part of the intended challenge. Walk from first launch to the first minute of play with sound off, with one hand and from three meters away, and check that the options can be reached and read in each case. Ask disabled players to try it; a checklist does not replace them. Play one level four times: with the sound off, in grayscale, without rapid presses and with one hand. Record where each run stops.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Before building features, list everything the game asks of the player: what they must see, hear, press, time and remember, taken from the design document or from the code. For each, name who it stops, the option or design change that gives another way through, the cost, and the system that must exist for it. Do first the items that shape architecture: actions instead of keys, sizes from one style table, text in string tables, one place that owns game speed and settings. Show the list to the developer and let them choose; do not add options nobody asked for without saying so. Order the work by whether a barrier blocks progress, how many players it reaches and how much more it would cost later. Make the options reachable before the first scene.

- **Unity:** Keep options in one settings class saved with PlayerPrefs or your save system and loaded before the first scene. Let each system read from it: Time.timeScale for game speed, Input System binding overrides for controls, the Canvas Scaler for UI size.
- **Unreal:** UEnhancedInputUserSettings is made for player-facing settings such as key mappings, aim sensitivity and accessibility options, and saves them with SaveSettings. Put the rest behind one subsystem so that menus and gameplay read the same values.
- **Godot:** Save options with ConfigFile under user:// and load them in an autoload before the first scene. Engine.time_scale sets game speed, InputMap holds controls and the theme holds text size.

## Traps

Leaving accessibility to a final pass, when the HUD is laid out and the controls are wired to keys. Adding an easy mode and calling it done, although difficulty does not help someone who cannot read the screen. Hiding options in a submenu that itself needs sharp eyes and two hands. Naming an option after the player instead of after what it does: Celeste's help was first called Cheat Mode and was renamed because that sounded like a judgment. Calling the options an easy mode, which mixes up challenge and access.

## In VR

Add the body to the list: height, reach, standing, turning around, using both hands and tolerating camera motion. Each needs a way through, such as seated play, snap turning or a one-controller option.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Why and how](https://gameaccessibilityguidelines.com/why-and-how/) (Game Accessibility Guidelines). Short case for doing this at all, and why reviewing at the design stage costs far less than adding it later.
- [Basic guidelines](https://gameaccessibilityguidelines.com/basic/) (Game Accessibility Guidelines). The easiest and widest-reaching items, with the four that players complain about most and a warning that loud complaints are not the same as need.
- [Xbox Accessibility Guidelines](https://docs.xbox.com/build/game-principles/accessibility/xbox-accessibility-guidelines) (Microsoft). Guidelines written for design and test teams, with examples from shipped games. They say themselves that they are not a compliance checklist.
- [The Last of Us Part II: Accessibility features detailed](https://blog.playstation.com/2020/06/09/the-last-of-us-part-ii-accessibility-features-detailed) (Naughty Dog, 2020). A full list of what one large game shipped, grouped into presets. Read it as a menu of ideas, not a minimum.
- [The Small But Important Change 'Celeste' Made to Its Celebrated Assist Mode](https://www.vice.com/en/article/celeste-assist-mode-change-and-accessibility) (Vice). How a player's feedback changed the wording that introduces an assist mode, and why wording is part of the design.
- [Why The Very Hard 'Celeste' is Perfectly Fine With You Breaking Its Rules](https://www.vice.com/en/article/celeste-difficulty-assist-mode) (Vice). Where the assist mode came from and why it stopped being called Cheat Mode.
- [Independent Games Summit: Accessibility on a Shoestring](https://www.gdcvault.com/play/1027451/Independent-Games-Summit-Accessibility-on) (Ian Hamilton, 2021). Accessibility for a team with little money. The public page has only the summary.
- [Game Accessibility Guidelines: Full list](https://gameaccessibilityguidelines.com/full-list/) (Game Accessibility Guidelines). A checklist sorted by motor, cognitive, vision, hearing and speech needs, from easy and wide reaching to complex.
- [Accessible Player Experiences (APX)](https://accessible.games/accessible-player-experiences/) (Accessible Games). Design patterns that start from the barrier instead of the disability, and put access first when time is short.
