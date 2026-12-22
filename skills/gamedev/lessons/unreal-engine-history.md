# Unreal: the editor came first

Also called: UnrealEd, ZZT, UnrealScript, Kismet, Blueprint, actor, gameplay framework, iteration time, game engine history.

Change a level, play it at once: the wish that shaped an engine. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/unreal-engine-history/

## Symptoms

- my score resets when the level changes
- it takes minutes to see a change in the Unreal editor
- where should this logic go in Unreal
- the game gets slow with hundreds of actors
- a Blueprint graph has grown too big to follow

## Use it when

Read this before you work in an Unreal project, or when you plan editor tools of your own. Put each job in the framework class that already has the right lifetime, and keep the loop from change to playtest short. A small prototype needs few of the classes: take the ones the game uses.

## Not when

Do not restructure a working project to fit the framework better while fixing something else. Do not move a system to MassEntity or rewrite a Blueprint in C++ without a profile that shows the cost.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Where a piece of state lives: whether it survives a level load and which clients can see it
- Blueprint or C++: who can change it and how fast it runs
- Compile and reload path: how long a code change takes to see
- Asset and map size: how long loading and Play In Editor take
- Actor count and ticking: what the game thread pays every frame

## Targets and checks

Time five change-to-play cycles before and after any tooling change. Travel to another level and back, and confirm that persistent data survives and per-level state resets. With the largest expected number of actors, capture an Unreal Insights trace and report game thread time.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

In an Unreal project, find where the project's gameplay framework already puts each job before writing code. Data that must outlive a level load goes in the GameInstance or one of its subsystems; match rules in the GameMode; state that every client reads in GameState and PlayerState; input and decisions in a PlayerController or AIController; the body in a Pawn or Character; shared behaviour in components. Define systems in C++ and tune instances in Blueprint subclasses, following the split the project already uses. Before building a tool to speed up work, time the loop from a change to seeing it in Play In Editor and fix the slowest step first.

- **Unity:** The same idea under other names: GameObjects with components in scenes. To shorten the wait for Play, check the Enter Play Mode settings; with domain reload off, static fields and events keep their values between runs, so reset them in code.
- **Unreal:** Gameplay Framework classes (GameInstance, GameMode, GameState, PlayerState, PlayerController, AIController, Pawn), Actor components, Blueprint subclasses of C++ classes, Live Coding for C++ changes, Unreal Insights for profiles, MassEntity for very large crowds.
- **Godot:** A tree of nodes saved as scenes, talking through signals. Use an autoload for data that must survive a scene change, and @tool scripts for editor tools.

## Traps

Keeping data that must survive a level change in an object the level owns. Putting the rules of a match in the player's character. Giving every bullet or crowd member its own ticking actor and finding out at full scale. Moving a Blueprint to C++ for speed without a profile that shows it costs anything.

## In VR

Every check in a headset costs time. Keep a flat-screen way to test logic, and test scale, comfort and frame rate in the headset.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Classic Tools Retrospective: Tim Sweeney on the first version of the Unreal Editor](https://www.gamedeveloper.com/design/classic-tools-retrospective-tim-sweeney-on-the-first-version-of-the-unreal-editor) (David Lightbown, 2018). Sweeney on ZZT, the Visual Basic front end, the live BSP rebuild and why the first licensees came before the game shipped.
- [From The Past To The Future: Tim Sweeney Talks](https://www.gamedeveloper.com/design/from-the-past-to-the-future-tim-sweeney-talks) (Benj Edwards, 2009). How ZZT began as a text editor, why its editor shipped free, and how that structure carried into Unreal.
- [Postmortem: Ion Storm's Deus Ex](https://www.gamedeveloper.com/design/postmortem-ion-storm-s-i-deus-ex-i-) (Warren Spector, 2000, Licensing technology, and We didn't front-load all of our risks). What a licensed shooter engine gave a role-playing game, and which shooter systems kept getting in the way.
- [UnrealScript Language Reference](https://docs.unrealengine.com/udk/Three/UnrealScriptReference.html) (Epic Games, Overview). Sweeney's design goals for the scripting language: time, state and networking built in, speed traded for simplicity.
- [Unreal Kismet User Guide](https://docs.unrealengine.com/udk/Three/KismetUserGuide.html) (Epic Games). The visual scripting of Unreal Engine 3: actions, conditions and events wired into sequences that level designers share.
- [Transitioning from UE3 to UE4](https://www.unrealengine.com/en-US/blog/transitioning-from-ue3-to-ue4) (Matt Stafford, 2014). A licensee lists what changed: Blueprint in place of Kismet, C++ in place of UnrealScript.
- [Coding in Unreal Engine: Blueprint vs. C++](https://dev.epicgames.com/documentation/en-us/unreal-engine/coding-in-unreal-engine-blueprint-vs-cplusplus) (Epic Games). Who each language is for today, and when the speed difference matters.
- [Gameplay Framework in Unreal engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/gameplay-framework-in-unreal-engine) (Epic Games). What each framework class owns and how long it lives.
- [Actors in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/actors-in-unreal-engine) (Epic Games). Actors, their components and ticking.
- [Overview of Mass Entity in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/overview-of-mass-entity-in-unreal-engine) (Epic Games). The data-oriented path beside actors: fragments, archetypes and processors.
