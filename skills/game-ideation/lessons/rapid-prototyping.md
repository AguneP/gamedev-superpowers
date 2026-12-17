# Rapid graybox prototyping

Also called: graybox, greybox, blockout, whitebox, paper prototype, prototype first, find the fun, core loop prototype, throwaway prototype, gray boxing, Modeling Mode, CSG blockout.

The most expensive mistake in game development is building months of art, shaders, menus and lore on top of an unproven core loop. Rapid graybox prototyping separates finding the fun from making it pretty: you assemble a rough playable toy out of untextured boxes and debug lines in a few days, put it in someone's hands, and ask one question — is the 30-second loop compelling on its own? If not, you change the rule or throw the prototype away in an afternoon. Keeping prototypes visually ugly is a deliberate defense against emotional attachment.

**Read first** [Game Design Workshop: A Playcentric Approach to Creating Innovative Games, 4th ed.](https://www.gamedesignworkshop.com/) by Tracy Fullerton. Step-by-step workflow for paper and graybox prototypes focused on testing one core question fast.

## When to use it

Every new game concept, major gameplay pillar, boss fight, movement controller or level gimmick — before production art, audio or narrative lock it in.

## When not to use it

Don't graybox a mechanic that is a known quantity (a standard jump, an inventory) or a question that only real content can answer, such as the emotional tone of a story or a 50-hour progression. It also doesn't suit a team already in late production. Never let the prototype grow into the shipped code; its job is to be thrown away.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Timebox every new mechanic prototype to 1–3 days using untextured primitives, zero menus, and hot-reloadable tuning values; define one falsifiable fun question beforehand; playtest with 2–3 people who did not build it; and either cut it or iterate on the core loop before commissioning a single final art asset.

- **Unity:** Block out levels with ProBuilder and drive tuning numbers from ScriptableObjects so values edit live in Play Mode.
- **Unreal:** Prototype rules rapidly in Blueprints with Modeling Mode grayboxes and Data Assets before moving hot loops to C++.
- **Godot:** Block out rooms with CSG nodes and expose `@export` variables or Custom Resources for live tuning.

## Symptoms

- Weeks of art spent on a dull core loop
- Team refuses to cut an unfun feature
- First playtest happens right before milestone

## Mistakes to avoid

Polishing shaders, UI or lore during week one so nobody dares cut a dull mechanic. Testing only with yourself (you already know the timing). Skipping the kill criteria and dragging a mediocre prototype straight into full production.

## Check that it worked

Before you start, write one fun question and a kill criterion, for example 'at least 2 of 3 new players restart the level on their own'. Timebox it: the commit history should span 3 days or less and the project should hold no imported art. Playtest with 3 people who did not build it and log time to first success, number of retries and how long each session lasts before they stop. Decide cut or iterate from those numbers and not from your own feeling.

## In VR

Graybox directly inside the headset from day one — flat-screen scale, reach and sightlines rarely translate accurately to VR.

## Shipped games

- **The Legend of Zelda: Breath of the Wild**: Nintendo tested core systemic ideas in a 2D NES-style prototype first, then built a compact Chemistry Engine where fire, water, metal and wind obey uniform rules across the entire world. [Breaking Conventions with The Legend of Zelda: Breath of the Wild](https://www.gdcvault.com/play/1024562/Breaking-Conventions-with-The-Legend)
- **Noita**: Simulating every pixel as a physical material (oil, fire, acid, gunpowder, water) turned tiny cellular rules into wild emergent combat, with dirty-rectangle chunking keeping it at 60 fps. [Exploring the Tech and Design of Noita](https://www.gdcvault.com/play/1025695/Exploring-the-Tech-and-Design)
- **Skyrim**: Strict grid footprints, shared pivot conventions and a small team of level designers built over 150 distinct dungeons by snapping reusable kits and dressing seams with clutter. [Skyrim's Modular Approach to Level Design](http://blog.joelburgess.com/2013/04/skyrims-modular-level-design-gdc-2013.html)
- **Spelunky**: Combining hand-authored room templates with a guaranteed main path and consistent systemic traps gave procedural levels both readability and unforgettable chain-reaction stories. [Spelunky](https://bossfightbooks.com/products/spelunky-by-derek-yu)

## Sources

- [Game Design Workshop: A Playcentric Approach to Creating Innovative Games, 4th ed.](https://www.gamedesignworkshop.com/) (Tracy Fullerton, 2018, Chapters 7 & 8, Prototyping & Digital Prototyping). Step-by-step workflow for paper and graybox prototypes focused on testing one core question fast.
- [Designing Games: A Guide to Engineering Experiences](https://tynansylvester.com/book/) (Tynan Sylvester, 2013, Part IV, Process (Iteration & Elegance)). Tynan Sylvester on testing rough builds early and throwing away prototypes without regret.
- [Spelunky](https://bossfightbooks.com/products/spelunky-by-derek-yu) (Derek Yu, 2016, Chapters 1–3, Prototyping & Core Loop). Derek Yu's candid account of iterating Spelunky from ugly rough builds to a timeless loop.
- [The psychology of sunk cost](https://doi.org/10.1016/0749-5978(85)90049-4) (Hal R. Arkes, Catherine Blumer, 1985, Experiments 1–3). Explains the cognitive bias that makes polished assets emotionally impossible to discard.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/rapid-prototyping

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
