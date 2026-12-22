# RenderWare and the engine you rent

Also called: middleware, third-party SDK, licensing, RenderWare, vendor lock-in, adapter, build or buy, plugin dependency.

Your supplier can be bought by your competitor. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/renderware-and-middleware/

## Symptoms

- the plugin we depend on is no longer maintained
- the company that makes our middleware was bought
- swapping the physics library means rewriting the game
- should we buy this system or write it ourselves

## Use it when

Rent a part when it is not what makes your game different and a good one exists. First write down what you still have to build, what the license costs, whether you get the source, and what you will do if the supplier is bought, changes its terms or stops.

## Not when

Do not wrap a whole engine in your own layer to make it swappable; wrap the parts that are likely to change. Do not replace a working dependency only because it might be bought one day.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- How far the supplier's types spread through code and content
- Who owns the data format of authored assets
- Source access: whether you can fix it when the supplier will not
- License terms: fee, royalty, platforms and what a sale changes
- How much the part makes the game different
- Cost of leaving: retuning and retesting, not only code

## Targets and checks

Search the code for the supplier's namespace or types and report that only adapter files match. Build and start the game with a stub adapter in place of the part. Record the version, license and source access of each dependency.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Before adding a third-party engine, SDK or plugin, write down what it does, what the project still has to build, the license terms (fee or royalty, platforms, source access, what happens if the supplier is sold or stops) and who maintains it. Test it on the case the game depends on most, at the game's scale, on target hardware. Put it behind an interface the project owns so its types stay out of game code, save files and level files, and keep authored data in a format you can export. When a dependency is already at risk, list every call site, asset and file format that touches it before proposing a replacement, and tell the user what behavior would have to be retuned.

- **Unity:** Call a third-party package from a few adapter scripts. A package can be embedded in the project's Packages folder when it must be patched, which makes its upkeep yours.
- **Unreal:** Plugins can be enabled or disabled per project. Keep a vendor plugin's types behind your own component or interface so the plugin can be turned off.
- **Godot:** Native libraries attach through GDExtension. PhysicsServer3DExtension lets another 3D physics engine replace the built-in one, and Jolt ships built in.

## Traps

Letting the supplier's types into game code, save files and level files, so that leaving means touching everything. Assuming the rented part does what your game needs most. Adopting it without asking who owns the supplier and who that owner competes with.

## In VR

Measure a bought part's frame cost on the headset at the headset's refresh rate before adopting it.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [IP Profile: Burnout](https://mcvuk.com/development-news/ip-profile-burnout/) (MCV/DEVELOP, 2008). Criterion's history, why RenderWare 3 found a market and what happened to licensing after the sale.
- [EA Acquires Criterion](http://www.nintendoworldreport.com/pr/9757/ea-acquires-criterion) (Electronic Arts press release, Nintendo World Report, 2004). EA's own statement, including the plan to keep licensing RenderWare.
- [Electronic Arts to acquire Criterion Software](https://www.nbcnews.com/id/wbna5539819) (NBC News, 2004). How widely RenderWare was used at the time and why shared technology looked attractive.
- [Criterion to Provide Middleware for Playstation2](https://www.gamedeveloper.com/game-platforms/criterion-to-provide-middleware-for-playstation2) (Game Developer). Sony puts RenderWare in its middleware program for the next PlayStation.
- [RenderWare 3 white papers and user guide](https://github.com/electronicarts/RenderWare3Docs) (Criterion Software, published by EA, 2003). The manual itself: what the graphics library covers, its plugins, toolkits and exporters.
- [We Now Know Why Rockstar Dropped RenderWare For HD Universe GTA](https://gameranx.com/updates/id/562036/article/we-now-know-why-rockstar-dropped-renderware-for-hd-universe-gta/) (Gameranx, quoting Obbe Vermeij). Vermeij on what RenderWare covered, what a modern engine adds and why Rockstar stopped using it.
- [Rockstar founder reveals the truth about Table Tennis](https://www.gamereactor.eu/rockstar-founder-reveals-the-truth-about-table-tennis-1263653/) (Gamereactor, quoting Jamie King). King on the EA purchase, how the RAGE team was put together and why a table tennis game came first.
- [Inside Rockstar North - Part 3: The Tech](https://www.mcvuk.com/inside-rockstar-north-part-3-the-tech/) (MCV/DEVELOP, with Adam Fowler and Phil Hooker, 2013). Rockstar North's technical leads on streaming, rewriting parts of RenderWare and building on the RAGE components.
- [Architecting Jolt Physics for Horizon Forbidden West](https://www.guerrilla-games.com/read/architecting-jolt-physics-for-horizon-forbidden-west) (Jorrit Rouwe, 2022). Why Guerrilla replaced a commercial physics engine. The page has the talk's summary.
- [Havok: physics, navigation and cloth middleware](https://www.havok.com/) (Havok). Middleware sold by the part today, for proprietary engines and Unreal.
