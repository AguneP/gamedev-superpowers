# Content tools at scale

Also called: dependency graph, incremental build, cache hit rate, derived data cache, asset audit, content budget, burndown, local iteration, hard reference, fan-out.

When hundreds of people feed one build, the pipeline has to say what it did and why. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/asset-pipeline-at-scale/

## Symptoms

- changing one texture rebuilds half the game
- everyone recompiles the same shaders
- nobody knows which asset made the level slow
- broken content is found weeks after it was added
- a fresh checkout takes hours to open
- merging two branches breaks content

## Use it when

Use these when waiting on builds or imports shows up in how people work, when more than a handful of people add content, or when you cannot say which asset made a level slow. A content report over the build is cheap and useful even for a small team. A custom dependency graph, a shared cache service or branch tooling is not: take what the engine gives first.

## Not when

Do not write your own build graph, cache server or asset database for a team that fits in one room until the engine's has been measured and found short. Do not block commits on budget rules that have many honest exceptions; report them.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Edges in the dependency graph: how much one change rebuilds
- Granularity of outputs: rebuild cost against file count
- Shared cache: work done once per team
- Deferring work to load time in development: iteration against fidelity
- Where checks run: at export, on commit or on the built world
- Who sees the report: whether problems get fixed
- Branch strategy: isolation against merge pain

## Targets and checks

Change one leaf texture and assert that the rebuilt list holds only what uses it. Build twice with no change: nothing rebuilds. On a second clean machine with the shared cache, record the time and hit rate. Plant an over-budget mesh and check that the next report names it, its map and its position.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Measure before changing: time a one-asset edit until it is visible in the running game, a no-change build and a clean build, and log for every rebuilt step which input changed and how long it took. Sort by fan-out: the inputs whose change rebuilds the most. Cut or split those (shared headers of data, giant atlases, one manifest that every asset reads), or resolve the reference at load time in development. Share derived results with the engine's cache before writing one. Separate fast local iteration from the shipping build and keep their outputs comparable in CI. Emit a queryable table from each build with asset, location, cost fields and last author; add the team's budgets as saved queries and report counts over time.

- **Unity:** Unity Accelerator caches imported assets, compiled shader variants and texture compression for a team. Addressables control what each bundle depends on; check for duplicated dependencies between groups.
- **Unreal:** Share the Derived Data Cache through Zen Storage Server, and use the Reference Viewer and Size Map to find hard references that pull in large parts of the game; soft references and Primary Assets cut them.
- **Godot:** Imports are cached under res://.godot/imported/ for each checkout. Keep .import files in version control, cache that folder in CI and write content checks as an editor script over the scenes.

## Traps

Letting one shared file, atlas or collection become an input of most of the game. Adding a dependency because it is convenient and never asking what it will dirty. Caching by file name or time across machines. Checking budgets only at export, which misses what is wrong once assets are placed. Reports that name no asset, place or owner. Building a clever pipeline that only its author understands.

## In VR

Put the headset budgets (triangles per view, texture memory, draw calls) into the saved queries, so a PC-only asset is caught when it is added and not at certification.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [The Witcher 3: Optimizing Content Pipelines for Open-World Games](https://www.youtube.com/watch?v=p8CMYD_5gE8) (Martin Thorzen, 2015). A content database over the built world: how it was made, what it found and what the author would change.
- [Tools Tutorial Day: Bungie's Asset Pipeline: 'Destiny 2' and Beyond](https://gdcvault.com/play/1025285/Tools-Tutorial-Day-Bungie-s) (Brandon Moro (Bungie), 2018). A dependency-graph pipeline for several studios, and where it bends the rules for iteration. The page gives a summary.
- [Asset Systems and Scalability](https://guide.handmadehero.org/hmcon/2016/03/) (Chris Butcher (Bungie), with Casey Muratori, 2016). How and why the Destiny 1 pipeline was built. The timestamped episode guide shows where each problem is discussed.
- [Pipeline Support for Feature Branches in 'Destiny'](https://gdcvault.com/play/1025992/Pipeline-Support-for-Feature-Branches) (Pete Kugler, 2019). What branches ask of build and data caching and of content merging. The page gives a summary.
- [Using Derived Data Cache in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/using-derived-data-cache-in-unreal-engine) (Epic Games). A hierarchy of caches from local to shared, and why derived data stays out of source control.
- [Introduction to Unity Accelerator](https://docs.unity3d.com/Manual/UnityAccelerator.html) (Unity Technologies, 2026). A team cache for imports, shader variants and texture compression.

Shipped games:

- **The Witcher 3: Wild Hunt**: A script walked the built world, wrote the properties of every entity and component into a SQL database, and let anyone query it, plot the hits on the map and jump there in the editor. Fixed weekly queries gave a burndown chart. [The Witcher 3: Optimizing Content Pipelines for Open-World Games](https://www.youtube.com/watch?v=p8CMYD_5gE8)
