# How one game's code became an engine

Also called: game engine origins, interpreter, data-driven, SCUMM, Z-machine, reuse code across games, content pipeline, level editor.

Keep the program, swap the files, get another game. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/first-game-engines/

## Symptoms

- every new level needs a code change
- writers cannot add dialogue without a programmer
- we want to reuse this game's code for the sequel
- the code is full of checks for specific level names

## Use it when

Split data from code when a second level, a second writer or a second game will use the same code. For one short game by one programmer, plain code is often quicker.

## Not when

Do not invent a scripting language when a data table covers the cases. Do not build options for genres the project does not have.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Where the split falls: which choices are data and which are code
- Verb set: too small forces code back in, too large becomes a programming language
- Author tool and reload time: how fast content can be tried
- Validation: whether a bad file fails at load or in play
- Data format version: whether old content still loads after the runtime changes
- Number of games on the runtime: each one limits what can change

## Targets and checks

Add a second content set that differs in rooms, characters and at least one rule, and run it: the diff must touch only data files. Search the runtime for the first game's content names and report zero hits. Break one data file on purpose and check the error names the file and line.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

When asked to make code reusable for another level or game, or to let non-programmers add content, split content from the runtime. Define the small set of verbs and object types the runtime understands, put levels, dialogue and tuning in data files, and keep character, room and level names out of runtime code. Give long actions (walk, wait, play) a way to pause one script without blocking the others. Validate data when it loads and report the file and line of a mistake. Give the author a tool or a fast reload for the files. Extract from the game that exists; do not design a general engine for games nobody has started. Call it reusable only after a second, different content set runs on it.

- **Unity:** Put content in ScriptableObject assets or text files that the runtime loads, and keep names and values out of MonoBehaviour code.
- **Unreal:** Put content in Data Assets derived from UDataAsset and let the runtime read them.
- **Godot:** Put content in custom Resource classes saved as files, and keep the nodes that play them generic.

## Traps

Naming a character or a level inside the shared code. Designing an engine before you have built the game it comes from: id's grew out of games it was already making. Building the runtime and leaving the people who make content without a good tool. Romero's first advice is to write the tool for the person who will use it.

## In VR

Store sizes and distances in data in the engine's world units, and check each new content set in the headset, since wrong scale is obvious there.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Game Engines and Game History](https://www.kinephanos.ca/2014/game-engines-and-game-history/) (Henry Lowood, 2014). A historian traces the idea and the word from id's Keen engine and its failed seminar to DOOM's open assets.
- [The SCUMM Diary: Stories behind one of the greatest game engines ever made](https://www.gamedeveloper.com/design/the-scumm-diary-stories-behind-one-of-the-greatest-game-engines-ever-made) (Aric Wilmunder with Mike Bevan, 2013). A builder of SCUMM on the interpreter, the four-byte command, multitasking scripts, tools and porting.
- [Classic Game Postmortem: Maniac Mansion](https://www.youtube.com/watch?v=WD64ExGHBWE) (Ron Gilbert, 2011). Why a scripting language replaced writing the whole game in assembly, told by its author.
- [A short history of the Z-machine](https://inform-fiction.org/zmachine/standards/current/appd.html) (Graham Nelson, The Z-Machine Standards Document). When Berez and Blank designed Infocom's imaginary computer and which machines got interpreters.
- [Classic Tools Retrospective: John Romero talks about creating TEd](https://www.gamedeveloper.com/design/classic-tools-retrospective-john-romero-talks-about-creating-ted-the-tile-editor-that-shipped-over-30-games) (David Lightbown, 2017). Romero on the tile editor that outlived game after game, with advice for tool programmers.
- [DOOM Press Release](https://web.archive.org/web/2024/https://5years.doomworld.com/doombible/section15.shtml) (id Software, copy preserved by 5 Years of Doom, 1992). The announcement itself, dated December 1992, with Carmack speaking of the DOOM engine before the game existed.
