# Engine family trees

Also called: engine fork, upstream, lineage, GoldSrc, Source engine, source-available, open source license, GPL, vendored code, engine upgrade.

One flickering lamp leads from Quake to Source. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/engine-family-trees/

## Symptoms

- the engine does something odd and nobody on the team knows why
- we are stuck on an old engine version
- upgrading the engine breaks everything
- can we use this source code in our game

## Use it when

Read the lineage before you fix an inherited quirk, take an update from the original, or ship anything built on code you found.

## Not when

Do not delete inherited behavior before you know what content depends on it. Do not treat source you can read as source you may ship, or a released game SDK as the engine's source.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Where a change lives: game code, plugin or engine file
- Distance from upstream: how old the base version is
- How often upstream is merged: small conflicts often or one large one late
- License of each part: what may be shipped, sold or published
- Content that depends on old behavior
- Repeatable test scene: whether a behavior change is noticed

## Targets and checks

Produce the upstream and base version, the list of engine files that differ from it, and a table of license per third-party part with the file it was read from. After an update or merge, run the same scripted scene on both builds and compare screenshots, logs and frame times.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

When the project runs on a forked, vendored or inherited engine, establish its lineage before changing it: the upstream it came from, the version or commit it was copied at, and the license of each part, read from LICENSE files and file headers. Compare with upstream to list local changes. Prefer a change in game code or a plugin to an edit in engine files, and keep the edits that remain small, marked and listed. Before removing inherited behavior that looks pointless, search code and content for what depends on it. Take upstream updates on a branch and compare a recorded scene before and after. Never copy code into a shipped product on the strength of it being public: check that its license allows that use, and ask the user when it is unclear.

- **Unity:** A package copied into the project's Packages folder is embedded: it can be edited and takes priority over the installed version. List every embedded package as a local fork.
- **Unreal:** Put changes in plugins where possible. Keep a list of the engine source files you edited so that each engine update can be merged deliberately.
- **Godot:** Add native features with GDExtension, which needs no engine rebuild. A custom module under modules/ means building and maintaining your own engine binary.

## Traps

Deleting an odd constant that old levels depend on. Changing engine files for one game's rule, then finding that every update conflicts. Copying a file from a public repository without reading its header.

## In VR

After an engine update or merge, retest head tracking, stereo rendering and frame time on the headset.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [halflife/dlls/world.cpp](https://github.com/ValveSoftware/halflife/blob/master/dlls/world.cpp) (Valve). Read the notice at the top, then find the light styles further down.
- [Quake-Tools qcc/v101qc/world.qc](https://github.com/id-Software/Quake-Tools/blob/master/qcc/v101qc/world.qc) (id Software, 1996). Quake's game script with the same light strings and the same note about a and z.
- [source-sdk-2013 src/game/server/world.cpp](https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/game/server/world.cpp) (Valve, 2013). The same strings again, now in an array in Source's game code.
- [Quake GPL source release](https://github.com/id-Software/Quake) (id Software). Carmack's note on what the GPL lets you do and why the game data is not included.
- [Quake 3 Source Code Review](https://fabiensanglard.net/quake3/index.php) (Fabien Sanglard, 2012). What Quake III kept from Quake II and what was new: renderer, networking, virtual machines and bots.
- [Doom3 Source Code Review: Interviews](https://fabiensanglard.net/doom3/interviews.php) (Fabien Sanglard, with John Carmack, 2012). Carmack on moving to C++ and on starting the Doom 3 renderer inside the Quake III framework.
- [The Source engine should've died a decade ago, but Valve kept finding ways to keep it alive](https://www.xda-developers.com/source-engine-shouldve-died-decade-ago-valve-finding-ways/) (XDA Developers, 2026). A secondary account of what Valve rewrote and how the code split into GoldSrc and Source.
- [Star Citizen switches from CryEngine to Amazon's Lumberyard](https://www.pcgamer.com/star-citizen-switches-from-cryengine-to-amazons-lumberyard) (PC Gamer, quoting Chris Roberts, 2016). A team moves between two forks of one build and explains why the move was small.
- [Linux Foundation to Form New Open 3D Foundation](https://www.linuxfoundation.org/press/press-release/linux-foundation-to-form-new-open-3d-foundation) (The Linux Foundation, 2021). The announcement that an updated Lumberyard became the Apache-licensed Open 3D Engine.
- [The Open Source Definition](https://opensource.org/osd) (Open Source Initiative, 2007). The test for calling a license open source, including no ban on any field of use.
