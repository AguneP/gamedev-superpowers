# Accessibility from the start

Also called: accessibility, barrier, inclusive design, accessibility options, assist mode, accessibility presets, situational impairment, disability.

Find what stops people from playing, while it is still cheap to change. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/planning-accessibility/

## Symptoms

- accessibility was left for the end of the project
- players with disabilities say they cannot finish the game
- we do not know which accessibility options to add first
- someone playing with the sound off keeps dying
- there are many options and nobody finds them

## Use it when

While the idea is still a page of text, and again with each new mechanic. For each action, write down what the player must see, hear, press, read and remember. Then ask what happens to someone who cannot do one of those. Keep the difficulty you chose on purpose, and remove the difficulty that got in by accident.

## Not when

Do not lower the intended challenge as a substitute for removing a barrier, and do not lock rewards or endings behind having the options off.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- What each moment asks for: which players it can stop
- A second cue or input: whether there is another way through
- When it is planned: how much it costs
- Defaults, presets and placement: whether players find the option
- Skips: whether one moment can end the whole game
- Playtests with disabled players: whether the real barriers are known

## Targets and checks

List every required moment of one level with the ability it asks for and its second way through, and expect no blocking row without one. Then play the level four times: with the sound off, in grayscale, without rapid presses, and with one hand. Record where each run stops. Include people with disabilities in the playtest, because these runs only find the obvious barriers. Runnable recipes: [feel](../../game-verify/feel.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Before building a mechanic, list what it requires the player to see, hear, press, read, remember and time. For each requirement that is not the intended challenge, add a second way through: another cue, another input or a skip. Order the work by whether the barrier blocks progress, how many players it reaches and how much more it would cost later. Store the options in one settings object, save it, make it reachable before the first scene, and offer presets for vision, hearing and motor needs.

- **Unity:** Keep the options in one saved settings object that systems subscribe to, and show the menu before the first scene. Test each option from a build, because it has to survive a restart.
- **Unreal:** Keep the options in your GameUserSettings subclass, and have UI, audio and input read them from there. Show the menu before the first map with gameplay.
- **Godot:** Keep the options in one autoload that saves to a ConfigFile and emits a signal when a value changes, so scenes can react without a restart.

## Traps

Waiting for the last month, when the only fixes left are small ones. Hiding the options deep in a menu that itself cannot be read. Calling the options an easy mode, which mixes up challenge and access. Offering a long list of settings with no presets, so nobody finds theirs. Guessing for people with disabilities when you could invite some of them to playtest.

## In VR

Add reach, height, standing, turning and the use of both hands to the list of things a moment can ask for.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [The Last of Us Part II: Accessibility features detailed](https://blog.playstation.com/2020/06/09/the-last-of-us-part-ii-accessibility-features-detailed) (Matthew Gallant, Naughty Dog). More than 60 settings in a shipped game, and three presets so that players can find the ones they need.
- [Full list](https://gameaccessibilityguidelines.com/full-list/) (Game Accessibility Guidelines). A checklist sorted by motor, cognitive, vision, hearing and speech needs, from easy and wide reaching to complex.
- [Why and how](https://gameaccessibilityguidelines.com/why-and-how/) (Game Accessibility Guidelines). Why costs grow over the project, and how to rank the work by reach, impact and cost.
- [Accessible Player Experiences (APX)](https://accessible.games/accessible-player-experiences/) (Accessible Games). Design patterns that start from the barrier instead of the disability, and put access first when time is short.
- [Xbox Accessibility Guidelines](https://learn.microsoft.com/en-us/xbox/accessibility/guidelines) (Microsoft). The full set of guidelines, each with questions that show whether it applies to your game.
- [Xbox Accessibility Guideline 103: Additional channels for visual and audio cues](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/103) (Microsoft). How a cue that is only heard or only seen shuts players out, and what to add beside it.
