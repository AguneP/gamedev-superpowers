# RAGE: the engine Rockstar built

Also called: RAGE, Rockstar Advanced Game Engine, proprietary engine, open world streaming, vertical slice, engine replacement, HLOD.

A table tennis match before the open world. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/rage-engine-history/

## Symptoms

- we are writing a new engine and want to prove it
- the demo worked but the full game does not
- the open world stutters when driving fast
- buildings and textures pop in late

## Use it when

Use this story when a team is about to replace its engine or a core system. Name what forces the change, prove the riskiest part on something small that can ship, and write down what the small thing does not prove.

## Not when

Do not start a new engine because a large studio has one. Do not present a test of one system as proof of the others.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Cell size and load radius: how much is in memory and how early it arrives
- Player top speed: how far ahead the game must load
- Disc or drive speed and decompression time
- Stand-ins for distant scenery: what can stay unloaded
- Memory budget of the weakest target
- Which risk the first slice tests

## Targets and checks

Write the list of risks the slice exercises and the ones it does not. On target hardware, run a fixed route at the fastest travel speed for several minutes and report the longest frame, peak memory and every cell that was still missing when it came into view.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

When a team plans to replace its engine or a core system, write what forces the change and what the new one must do that the old cannot. Build the smallest real, shippable slice that stresses the riskiest of those, and list what the slice does not exercise. For an open world, test streaming early: travel at the player's fastest speed on target hardware, request cells ahead of the direction of travel, load in the background, unload at a larger radius than you load, and keep a cheap stand-in for what is far away. Say which statements about another studio's engine come from its developers and which are outside analysis or rumor.

- **Unity:** Load world cells additively with SceneManager.LoadSceneAsync, or through Addressables, and give distant objects a LOD Group.
- **Unreal:** World Partition streams a large level by distance, and its hierarchical level of detail (HLOD) stands in for unloaded cells.
- **Godot:** Load cells with ResourceLoader.load_threaded_request and swap distant groups for cheaper ones with visibility ranges.

## Traps

Taking a small proof as proof of everything. A table tennis match can exercise physics, animation and close-up rendering, and says nothing about streaming a city, traffic or a day and night cycle. Changing engine at a bad moment: Vermeij says the timing was good because new consoles meant much had to change anyway, and that switching in the middle of the PlayStation 2 era would have been much harder.

## In VR

A streaming hitch that is tolerable on a screen causes discomfort in a headset. Set the load budget from the headset's frame time.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Rockstar founder reveals the truth about Table Tennis](https://www.gamereactor.eu/rockstar-founder-reveals-the-truth-about-table-tennis-1263653/) (Gamereactor, quoting Jamie King). King on the EA purchase, how the RAGE team was put together and why a table tennis game came first.
- [The tech that built an empire: how Rockstar created the world of GTA 5](https://techradar.com/news/gaming/the-tech-that-built-an-empire-how-rockstar-created-the-world-of-gta-5-1181281) (TechRadar, quoting Aaron Garbut, 2013). Garbut on RAGE starting as components and becoming one engine across studios.
- [Interview with Obbe Vermeij, ex Technical Director at Rockstar North](https://www.gtabase.com/articles/interview-with-obbe-vermeij-ex-technical-director-at-rockstar-north) (GTABase). How the move from RenderWare to RAGE went inside Rockstar North.
- [We Now Know Why Rockstar Dropped RenderWare For HD Universe GTA](https://gameranx.com/updates/id/562036/article/we-now-know-why-rockstar-dropped-renderware-for-hd-universe-gta/) (Gameranx, quoting Obbe Vermeij). Vermeij on what RenderWare covered, what a modern engine adds and why Rockstar stopped using it.
- [Inside Rockstar North - Part 3: The Tech](https://www.mcvuk.com/inside-rockstar-north-part-3-the-tech/) (MCV/DEVELOP, with Adam Fowler and Phil Hooker, 2013). Rockstar North's technical leads on streaming, rewriting parts of RenderWare and building on the RAGE components.
- [Creating the Atmospheric World of Red Dead Redemption 2: A Complete and Integrated Solution](https://advances.realtimerendering.com/s2019/index.htm) (Fabian Bauer, 2019). Slides on the sky, cloud and fog system of an open world, with its maps and budgets.
- [GTA V - Graphics Study](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study/) (Adrian Courrèges, 2015). An outside reading of one captured frame, pass by pass.
- [GTA V - Graphics Study - Part 2: LOD and Reflections](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study-part-2/) (Adrian Courrèges, 2015). Levels of detail, streaming and what reflections are built from.
