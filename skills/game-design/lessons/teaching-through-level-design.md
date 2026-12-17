# Teaching through level design

Also called: tutorial design, onboarding, introduce develop twist conclude, kishotenketsu, level design teaching, Mario 3D Land, safe introduction, learn by doing, no-text tutorial, environmental teaching, mechanic introduction, tutorial level.

Players learn mechanics better by doing than by reading. A common structure is the four-step stage that Koichi Hayashida described for Super Mario 3D Land: introduce a mechanic safely, develop it with a little more pressure, twist it by combining it with something else or changing context, then conclude with a final test. The safe introduction lets the player discover the rule themselves; the twist checks they understood it rather than memorised one layout. Spreading a mechanic across several levels, with gaps between, makes it stick far better than one long tutorial. When something is not learned, change the level so the lesson is visible, rather than adding more text.

**Read first** [The Structure of Fun: Learning from Super Mario 3D Land's Director](https://www.gamedeveloper.com/design/the-structure-of-fun-learning-from-i-super-mario-3d-land-i-s-director) by Christian Nutt (interview with Koichi Hayashida). Hayashida describes building stages like a four-panel kishōtenketsu comic: introduce, develop, twist, conclude.

## When to use it

Any mechanic the player must master: movement abilities, enemy types, puzzles, tools. Also onboarding a new control scheme. Less useful for narrative-only or sandbox games, where players set their own goals.

## When not to use it

Don't build the four-step teaching sequence for mechanics players already know (jump, shoot, open a door) or in sandbox and narrative games without a skill to master. In a very short game one room can introduce and test the mechanic. Check telemetry first to confirm players fail on this mechanic; if they fail elsewhere, more teaching won't help, and text pop-ups are not a fix.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Build each mechanic's first appearance as introduce (no fail state, ~30 s), develop (2-3 uses with mild risk), twist (combine with one earlier mechanic or change the context), conclude (a short test with a checkpoint just before); bring it back in later levels at increasing gaps, keep any text prompt to a single verb + button shown only after the player hesitates for ~5 s, and track first-attempt success per step in playtests.

- **Unity:** Tag each segment with a mechanic ID and step; log attempts and successes with Analytics custom events; ProBuilder for fast graybox iteration.
- **Unreal:** Data Layers or level instances per segment for quick reordering; log step outcomes via the Analytics plugin; graybox with Modeling Tools.
- **Godot:** One scene per segment instanced into a level; an autoload logs per-step attempts; CSG nodes for grayboxing.

## Symptoms

- players forget a mechanic two levels later
- tutorial completion is high but later deaths cluster on that mechanic
- players skip tutorial text
- playtesters solve a puzzle by accident and cannot repeat it
- the first real use of a mechanic causes a wall of deaths

## Mistakes to avoid

Teaching everything in a front-loaded tutorial and never revisiting it. Introducing a mechanic where failure is lethal. Twists that rely on a rule the player was never shown. Text boxes that interrupt play to explain what the level already shows. Testing only with people who already know the game.

## Check that it worked

Tag every segment with a mechanic ID and a step (introduce, develop, twist, conclude) and log first-attempt success per step. Starting targets, to adjust per game: introduce 90% or more, develop 75%, twist 50%, conclude 60%. Log every time a player hesitates over 5 seconds. Run 5 players who have never seen the game and change the level (not the text) wherever 3 or more fail the same step.

## In VR

Players must learn the body movements themselves (reaching, throwing, climbing) as well as the rules, so the introduce step needs more time and real physical safety, and diegetic demonstrations work better than floating text.

## Shipped games

- **Hi-Fi RUSH**: The team connected Blueprint events to a shared rhythm system. The first stage teaches timing by making the environment move to the music. [Hi-Fi RUSH was inspired by Shaun of the Dead and Futurama](https://www.unrealengine.com/developer-interviews/hi-fi-rush-was-inspired-by-shaun-of-the-dead-and-futurama)
- **Half-Life 2 (2004)**: Valve playtested HL2 constantly, watching players without helping them. New mechanics (like the gravity gun) were introduced in a safe space and then tested in harder rooms. [Valve's Design Process for Creating Half-Life 2](https://cdn.fastly.steamstatic.com/apps/valve/2006/GDC2006_HL2DesignProcess.pdf)
- **Portal (2007)**: Portal grew out of the student game Narbacular Drop and was shaped by weekly playtests. Each test chamber teaches one portal idea before combining it with others, and the story was cut or moved wherever testers missed it. [Integrating Narrative and Design: A Portal Post-Mortem](https://cdn.fastly.steamstatic.com/apps/valve/2008/GDC2008_PortalPostMortem.pdf)

## Sources

- [The Structure of Fun: Learning from Super Mario 3D Land's Director](https://www.gamedeveloper.com/design/the-structure-of-fun-learning-from-i-super-mario-3d-land-i-s-director) (Christian Nutt (interview with Koichi Hayashida), 2012). Hayashida describes building stages like a four-panel kishōtenketsu comic: introduce, develop, twist, conclude.
- [Super Mario 3D World's 4 Step Level Design](https://www.youtube.com/watch?v=dBmIkEvEBtA) (Mark Brown (Game Maker's Toolkit), 2015). Ten-minute walkthrough of introduce → develop → twist → conclude in real levels.
- [Test-Enhanced Learning](https://doi.org/10.1111/j.1467-9280.2006.01693.x) (Henry L. Roediger III, Jeffrey D. Karpicke, 2006). Retrieval practice beat restudying on tests 2 days and 1 week later, even though restudying felt more effective.
- [Distributed practice in verbal recall tasks: A review and quantitative synthesis](https://doi.org/10.1037/0033-2909.132.3.354) (Nicholas J. Cepeda, Harold Pashler, Edward Vul, John T. Wixted, Doug Rohrer, 2006). Meta-analysis of the spacing effect: spaced practice beats massed practice for retention.
- [Valve's Design Process for Creating Half-Life 2](https://cdn.fastly.steamstatic.com/apps/valve/2006/GDC2006_HL2DesignProcess.pdf) (David Speyrer, Brian Jacobson, 2006). How Valve playtested and iterated HL2's levels, including introducing a mechanic safely before testing the player on it.
- [Integrating Narrative and Design: A Portal Post-Mortem](https://cdn.fastly.steamstatic.com/apps/valve/2008/GDC2008_PortalPostMortem.pdf) (Kim Swift, Erik Wolpaw, 2008). Portal's makers on weekly playtesting, teaching one portal idea per test chamber, and fitting the story around the puzzles.
- [The Cabal: Valve's Design Process For Creating Half-Life](https://www.gamedeveloper.com/design/the-cabal-valve-s-design-process-for-creating-i-half-life-i-) (Ken Birdwell, 1999). How small cross-discipline 'cabal' groups designed Half-Life's chapters and kept iterating them through playtests.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/teaching-through-level-design

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
