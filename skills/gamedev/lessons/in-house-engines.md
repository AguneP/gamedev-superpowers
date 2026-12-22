# One engine for a whole company

Also called: in-house engine, proprietary engine, Frostbite, Decima, RE Engine, tools pipeline, internal engine, engine gap list.

An engine made for shooters meets a role-playing game. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/in-house-engines/

## Symptoms

- our engine was made for another genre
- designers wait minutes to see a change
- there is no documentation for the engine
- a feature works in code but designers cannot edit it
- the new game needs systems the engine never had

## Use it when

Use it when a studio plans to share an engine across genres, or when you join a project on a private engine. List what the new game needs that the engine has never done, and say who builds and who supports each item.

## Not when

Do not replace an engine system with one of your own because the old one is unfamiliar. Do not add an abstraction for a future game nobody has planned.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Genre distance: how much the new game needs that the engine never did
- Tools: how fast a creator sees a change, which limits how much content gets made
- Where the engine team sits: how quickly a game team's need reaches it
- Shared or forked code: whether one game's work reaches the next
- Migration order: which team moves to new tools first and what stays supported

## Targets and checks

Run the engine's existing tests and a sample level before and after the change. Create and edit the new content using only the editor, without touching code. Report the change-to-play time and the frame time on the target hardware.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

In a project on a private engine, treat the engine's source and existing content as the documentation. Before writing a feature, find the nearest thing the engine already does and follow its pattern for update order, memory, saving and editor exposure. Do not assume Unity or Unreal behaviour. Find out who owns the engine code and whether game programmers may change it. When the game needs something the engine lacks, write the gap down with who will use it and what content it needs, then build the smallest version inside the engine's existing structure, including the way a designer edits it. Time the loop from change to play and report it if it takes minutes.

- **Unity:** A studio's shared packages and editor tools raise the same question: check what they assume about genre before reusing them.
- **Unreal:** A studio's fork of Unreal is a private engine too. Read the fork's changes before assuming stock behaviour, and prefer a plugin to editing engine source.
- **Godot:** A studio build with custom C++ modules behaves like a private engine. Read the modules first, and prefer GDExtension when new native code need not be compiled into the engine.

## Traps

Judging a private engine by its screenshots. Counting the features a new genre needs and forgetting the tools to make their content. Starting full production on tools that take minutes to show a change. Building general systems for games nobody has planned.

## In VR

Before planning VR content, measure the engine drawing both eyes on the target headset. A renderer built for one screen may never have had to.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Creating a Tools Pipeline for Horizon: Zero Dawn](https://www.youtube.com/watch?v=KRJkBxKv1VM) (Dan Sumaili, Sander van der Steen, 2017, 0:47 to 12:10 and 52:25 to 53:11). Guerrilla moves from shooters to an open world and rebuilds its tools while the game is in production.
- [From Battlefield to Mass Effect: How one engine is shaping the future of EA Games](https://www.engadget.com/2013-11-19-electronic-arts-frostbite-battlefield-mass-effect.html) (Engadget, 2013). DICE, EA and BioWare on why one engine was shared and what each genre had to add to it.
- [Frostbite was a big roadblock for BioWare, was 'very hard to manage'](https://www.tweaktown.com/news/68870/frostbite-big-roadblock-bioware-very-hard-manage/index.html) (TweakTown, 2019). A former BioWare head looks back at the same engine six years later.
- [Announcing a new look and vision for EA's Frostbite engine](https://www.ea.com/news/frostbite-rebrand-2024) (Electronic Arts, 2023). EA states that its teams may develop on any engine they choose.
- [RE ENGINE Philosophy](https://docswell.com/s/CAPCOM_RandD/5RXJ42-RE2023) (CAPCOM R&D, 2023, History and development structure). How Capcom built an engine inside one game team and then grew it to serve many.
- [RE ENGINE's Past and Future](https://docswell.com/s/CAPCOM_RandD/ZGXVYD-RE2023) (CAPCOM R&D, 2023). Fast iteration, modules for different games and the cost of keeping every title on the latest engine.
- [Classic Tools Retrospective: Tim Sweeney on the first version of the Unreal Editor](https://www.gamedeveloper.com/design/classic-tools-retrospective-tim-sweeney-on-the-first-version-of-the-unreal-editor) (David Lightbown, 2018). Sweeney on ZZT, the Visual Basic front end, the live BSP rebuild and why the first licensees came before the game shipped.
