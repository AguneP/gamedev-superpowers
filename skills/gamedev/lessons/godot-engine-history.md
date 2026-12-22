# Godot: a private engine goes public

Also called: Godot history, MIT license, open source engine, nodes and scenes, signals, console port, Godot Foundation, Godot 4 upgrade.

Years of client work in Argentina, then free for everyone. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/godot-engine-history/

## Symptoms

- Godot 3 code does not work in Godot 4
- can I release my Godot game on Switch
- do I have to credit Godot
- the Godot upgrade broke my project
- nodes are all reaching into each other

## Use it when

Read this before you upgrade Godot, copy code from an older tutorial or plan a console release. Check the major version first, because Godot 3 and Godot 4 differ in ways that break projects.

## Not when

Do not upgrade a major version to get one feature without testing the whole game. Do not assume that a free license covers the work of a console port.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Engine major version: which API exists and which tutorials apply
- Backward compatibility: how much you must rewrite to get a fix
- GDScript, C# or GDExtension: writing speed against running speed
- Source access: whether you can fix the engine yourself
- Target platforms: which exports you get free and which port you pay for

## Targets and checks

Run the project with its own Godot version and confirm no new errors. After an upgrade on a branch, play every level and compare saves, input and rendering. Check that the build's credits or documentation carry the Godot license notice.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

In a Godot project, read project.godot and find the engine version before writing any code, and use that version's names and syntax. Follow the project's language, GDScript or C#. Build with nodes and scenes, and connect them with signals where one node should react to another without holding a reference to it. Do not upgrade from Godot 3 to Godot 4 inside another task: propose it separately with what will break. When the user mentions a console release, say early that it needs an approved developer account, a development kit and a port from a third party or their own.

- **Unity:** The closest parts are GameObjects, components and prefabs. A Godot node is not a component, so redesign instead of translating line by line.
- **Unreal:** The closest parts are Actors, components and Blueprint classes. License terms differ from MIT, so do not carry assumptions about fees or source code across.
- **Godot:** Nodes, scenes and signals; autoloads for data shared between scenes; @tool scripts to run code in the editor; GDExtension for native code without rebuilding the engine; export templates per platform.

## Traps

Pasting Godot 3 code into a Godot 4 project. Treating nodes as components and hanging everything on one of them. Shipping without the Godot copyright and license notice in the credits or documentation. Planning a console release in the last month.

## In VR

Check what the project's Godot version and XR add-ons support on the target headset before promising it, and test on the device.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [A decade in retrospective and future](https://godotengine.org/article/retrospective-and-future/) (Juan Linietsky, 2020). The lead developer on the in-house years, the complaints, the 3.0 rewrite and how the project got paid for.
- [First public release!](https://godotengine.org/article/first-public-release/) (Juan Linietsky, 2014). Why an in-house engine was opened, under which license, and what the makers hoped users would add.
- [Godot 3.0 is out and ready for the big leagues](https://godotengine.org/article/godot-3-0-released/) (Juan Linietsky, 2018). Why the team decided to break compatibility once and fix everything it could.
- [Godot's design philosophy](https://docs.godotengine.org/en/stable/getting_started/introduction/godot_design_philosophy.html) (Godot Engine contributors). Scenes and nodes, why nodes are not components, and an editor that runs on the engine.
- [Using signals](https://docs.godotengine.org/en/stable/getting_started/step_by_step/signals.html) (Godot Engine contributors). How nodes react to each other without holding references.
- [Upgrading from Godot 3 to Godot 4](https://docs.godotengine.org/en/stable/tutorials/migrating/upgrading_to_godot_4.html) (Godot Engine contributors). When to upgrade, when to stay, and what breaks.
- [Console support in Godot](https://docs.godotengine.org/en/4.4/tutorials/platform/consoles.html) (Godot Engine contributors). Why an open-source engine cannot ship console ports itself, and what publishing takes.
- [Console Support](https://godotengine.org/consoles/) (Godot Foundation, 2026). Who sells console ports, as read on 22 December 2026.
- [License](https://godotengine.org/license/) (Godot Engine contributors, 2026). The MIT terms in plain words and the notice every game must carry, as read on 22 December 2026.
- [Godot Foundation](https://godot.foundation/) (Godot Foundation, 2026). The non-profit that receives donations and what it spends them on.
