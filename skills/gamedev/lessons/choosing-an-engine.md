# Use an engine, switch, or build your own

Also called: choose a game engine, engine comparison, write your own engine, switch engines, engine migration, engine spike, engine license, royalty, custom engine.

Start from the hardest thing in your game, and test it before you commit. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/choosing-an-engine/

## Symptoms

- which engine should I use for my game
- should we switch from Unity to Godot
- is it time to write our own engine
- the engine cannot do what we need
- the license terms changed, should we move

## Use it when

Use it at the start of a project, before there is code to lose, and when someone proposes a switch. In a running project the default is the engine it already uses. A bug or a slow frame is something to solve inside that engine first.

## Not when

Do not recommend an engine from popularity or your own familiarity. Do not turn a task into a migration plan. Do not quote license terms or prices from memory. Do not call a spike done with an empty test scene.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Hardest feature: whether an engine already does it and what you must write
- Team experience: how fast the first playable arrives and whom you can hire
- Platforms: which ports come with the engine and which you pay for
- Source access: whether an engine bug can block the release
- License terms: cost at your revenue, and what can change under you
- Exit cost: the code, tools and content that would be rewritten
- Scope: a smaller game can remove the need to switch at all

## Shipping bar

What a shipped version does that a first working version leaves out: The engine test builds a real slice of the game with the same rigor, process and fidelity as a shipped game, not a tech demo, with content that could go into the game.

Signs of the first-try version, to look for in a render or a run:
- A tech demo made with tricks that would not hold up across a whole game
- Placeholder boxes in an empty scene
- Only the look was tested, not how the game feels to play

From [Halo Studios: New Name, New Engine, New Games, New Philosophy - XBOX Wire](https://news.xbox.com/en-us/2024/10/06/halo-studios-unreal-engine-interview/).

## Targets and checks

For a fix: the change stays in the project's engine and the reproduction now passes. For a comparison: every cost claim has a page and a date, each option ran the same spike with the same content on the same device, and the answer states what was not tested.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Work in the engine and version the project already uses. Treat a bug, a slow frame or a missing feature as something to solve there: reproduce it, profile it, then try settings, the engine's documented feature, a plugin or native extension and custom code, in that order. Never suggest another engine as the fix for a bug, and never start a port, add a second engine or write a framework of your own unless the user asks for that. If you find a real engine limit, show the measurement or a minimal reproduction and the options inside the engine with their cost; raise switching only as a separate question, with its full cost, for the user to decide. When the user asks you to compare or choose: ask for the game's hardest feature, the team's experience, target platforms, expected revenue, need for source code and release date; read each engine's current license page and give the date; list for each option what it costs, what it lacks and what would be rewritten to leave; say what you do not know; then propose a time-boxed spike of the riskiest feature on target hardware. For a new project with no engine chosen, ask before creating one.

- **Unity:** Solve inside the engine first: packages from the Package Manager, native plug-ins for C or C++ code, the Profiler to find where the time goes. Read plans and terms on unity.com the day you answer.
- **Unreal:** Solve inside the engine first: plugins that add or change features, C++ beside Blueprint, Unreal Insights to find where the time goes. Read license terms on unrealengine.com/license.
- **Godot:** Solve inside the engine first: GDExtension for native code without rebuilding the engine, C++ modules, the built-in profiler. Read the MIT terms on godotengine.org/license.

## Traps

Choosing by screenshots or an argument online. Writing an engine before a game: Josh Petrie's advice is to finish games and pull the shared code out of them. Switching to escape a bug nobody has understood. Counting the license fee and not the months of rewriting. Testing only the easy part of the game.

## Variants

Four ways to get an engine. None wins everywhere: each moves the cost to a different place.

- **Commercial engine** (Deus Ex, 2000): License a maintained engine and spend your people on the game. Cost: royalty or seats, and time learning code you did not write. Good: tools, platforms and people who already know it. Watch out: terms can change; systems may be built for another genre.
- **Open-source engine** (Godot, 2014): Use an engine whose source you may change and ship. Cost: no license fee; console ports are bought or built. Good: you can read and fix it, and keep the version you have. Watch out: a major version can break your project.
- **Studio engine** (Slipspace, to 2024): Keep an engine built around your own games. Cost: a standing engine and tools team. Good: shaped by the games you make. Watch out: new hires must learn it; upkeep competes with the game.
- **Small custom engine** (Noita, 2019): Write what an unusual game needs, on top of libraries. Cost: you build the tools and every port. Good: full control of the hard feature. Watch out: easy to build an engine and never finish the game.

## In VR

Run the spike in the headset at its refresh rate before comparing anything else. A result on a desktop screen says little about drawing two views in time.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Halo Studios: New Name, New Engine, New Games, New Philosophy - XBOX Wire](https://news.xbox.com/en-us/2024/10/06/halo-studios-unreal-engine-interview/) (Xbox Wire, 2024). Why Halo left its own engine, what Unreal gave the studio and how it tested the move first.
- [New Witcher Saga Announced. CD PROJEKT RED Begins Development on Unreal Engine 5](https://www.cdprojekt.com/en/media/news/new-witcher-saga-announced-cd-projekt-red-begins-development-on-unreal-engine-5-as-part-of-a-strategic-partnership-with-epic-games/) (CD PROJEKT RED, 2022). A studio leaves its engine and negotiates work on the new one as part of the deal.
- [Cyberpunk 2077 director says studio's switch from REDengine to Unreal Engine 5 'isn't starting from scratch'](https://www.pcgamer.com/cyberpunk-2077-director-says-studios-switch-from-redengine-to-unreal-engine-5-isnt-starting-from-scratch/) (PC Gamer, 2023). What moves with a team when the code does not.
- [Postmortem: Ion Storm's Deus Ex](https://www.gamedeveloper.com/design/postmortem-ion-storm-s-i-deus-ex-i-) (Warren Spector, 2000, Licensing technology, and We didn't front-load all of our risks). The costs of a licensed engine: time learning it, a black box and systems made for another genre.
- [Exploring the Tech and Design of Noita](https://www.youtube.com/watch?v=prXuyMCgbTc) (Petri Purho (Nolla Games), 2019, 0:02 to 9:24). A game built around one unusual simulation, on a custom engine that still uses a library for rigid bodies.
- [Write Games, Not Engines](https://geometrian.com/projects/blog/write_games_not_engines.html) (Josh Petrie (mirrored by Agatha Mallett)). The case for finishing games and pulling shared code out of them, not building an engine first.
- [Unity is Canceling the Runtime Fee](https://unity.com/blog/unity-is-canceling-the-runtime-fee) (Matt Bromberg, 2024). An example of terms changing under projects in progress, and of being able to stay on older ones.
- [Unreal Engine (UE5) licensing options](https://www.unrealengine.com/en-US/license) (Epic Games, 2026). Royalty and seat terms, as read on 22 December 2026. Check them again before deciding.
- [Unity Plans & Pricing](https://unity.com/products/pricing-updates) (Unity Technologies, 2026). Plan thresholds and what each plan allows, as read on 22 December 2026.
- [License](https://godotengine.org/license/) (Godot Engine contributors, 2026). The MIT terms, as read on 22 December 2026.
