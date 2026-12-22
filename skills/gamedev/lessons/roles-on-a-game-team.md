# Who does what on a game team

Also called: game designer, technical artist, QA tester, producer, discipline, feature owner, cross-functional.

One door, and everyone it takes to make it work. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/roles-on-a-game-team/

## Symptoms

- a feature works in code but has no sound, animation or prompt
- the designer and the programmer each assumed the other had decided how it behaves
- enemies or other systems ignore a new object
- bugs in a feature appear only after save and load or with a second player

## Use it when

Use it when you plan any feature that the player can see or touch, when you work alone and keep finding missing pieces, and when work is stuck between two people who each think the other one has it.

## Not when

Do not turn the list into paperwork for a throwaway prototype; there, note only the decisions that change what the player does. Do not invent an answer to a design question the team has not settled: ask.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- ownership: whether each decision has one person who settles it
- who joins early: artists, audio and testers shaping the feature before code fixes its form
- tools: whether people who do not program can place and tune the feature alone
- how work moves: one person with several jobs, or several people handing over to each other
- reach of the feature: saving, AI, networking and translation each add jobs

## Targets and checks

Walk the list in a build. Start from a clean launch, use the feature while walking, running and jumping, save and load in the middle of it, add a second player if the game has one, and listen for every sound. Each job on the list is done, cut on purpose or reported as missing.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Before building a feature, write the list of jobs it needs: design decisions, art, animation, audio, code (including AI, save and load, and networking), level placement, UI text and testing. For each, name the owner: a person, the agent, an asset already in the project, or nobody. Report every job with no owner and every design question nobody has answered, and ask about those before writing code that assumes an answer.

- **Unity:** Build the feature as a Prefab with nested Prefabs for model, audio and effects, so people change separate files. Keep tunable values in serialized fields or a ScriptableObject that a designer can edit in the Inspector.
- **Unreal:** Expose tunable values as editable properties on a Blueprint so a designer can change them without code, and use One File Per Actor so people placing things in one level do not share a single file.
- **Godot:** Build the feature as its own scene instanced into levels, and expose tunable values with @export so they can be changed in the Inspector.

## Traps

Treating the designer as the only person with ideas, or as the person who builds everything. Planning a feature as one task that belongs to a programmer. Leaving audio, animation, testing and text for later, so that they all arrive at the end. Two people settling the same question differently, or nobody settling it.

## In VR

In VR a door is also hands: grab points, hand poses, haptics and what happens when the controller passes through it. Add those jobs to the list.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [The Door Problem](https://lizengland.com/blog/2014/04/the-door-problem/) (Liz England, 2014). The designer's questions about one door, then everyone else who touches it: the clearest map of the jobs there is.
- [The Cabal: Valve's Design Process For Creating Half-Life](https://www.gamedeveloper.com/design/the-cabal-valve-s-design-process-for-creating-i-half-life-i-) (Ken Birdwell, 1999). Half-Life's design group had no dedicated designers: each member built what their design asked for.
- [Handbook for New Employees](https://media.steampowered.com/apps/valve/Valve_Handbook_LowRes.pdf) (Valve, 2012). How one studio works without fixed job descriptions, and what it means by T-shaped people.
- [The Code/Art Divide: How Technical Artists Bridge The Gap](https://www.gamedeveloper.com/programming/the-code-art-divide-how-technical-artists-bridge-the-gap) (Jason Hayes). One studio's account of what a technical artist does between the art side and the code side.
- [Valve's Design Process for Creating Half-Life 2](https://cdn.fastly.steamstatic.com/apps/valve/2006/GDC2006_HL2DesignProcess.pdf) (David Speyrer, Brian Jacobson, 2006). How design, art and sound people were arranged on a bigger game, and what their playtests looked like.
