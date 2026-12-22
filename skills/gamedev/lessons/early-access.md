# Early access

Also called: early access, unfinished game, roadmap, public beta, open development, 1.0 launch, live updates, game preview, alpha, beta branch.

Sell the game that exists today, and let the rest be a bonus. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/early-access/

## Symptoms

- should we launch in early access
- players are angry that a feature is late
- reviews complain that the game is unfinished
- an update broke everyone's saves
- early access sales dried up and the game is not done
- the roadmap keeps slipping

## Use it when

It fits a game that is already fun for hours and gets better with many players and many opinions: strategy, survival, simulation, roguelikes, multiplayer. It fits badly when the main idea is not playable yet, when the story can be enjoyed only once, or when all that is left is fixing bugs. It is also the wrong tool if you need a certain number of sales to finish. A small private test gives feedback too, with no price tag and no public reviews.

## Not when

Do not put release dates or guaranteed features in store text, do not plan the budget around early access sales, and do not enter early access only to find bugs in a finished game.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- State of the core loop at launch: the first reviews
- What the page promises: what can be broken later
- Length and rhythm of updates: trust, and the load on the team
- Money in reserve: whether the game gets finished without sales
- Stable and test branches: how bold a change can be
- Save compatibility: whether old players return
- Price now and at 1.0: how early buyers feel about it
- A private playtest instead: feedback without public reviews

## Targets and checks

Compare each claim in the store text with the current public build and list the ones that are not in it: the list must be empty outside the plans block. Search that text for dates and for "will". Load a save from every earlier public version. Check that the date of the last update post and the store text match the latest build.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Before recommending early access, check three things in the build: the core loop is playable from start to finish, a new player has hours of content, and the design can still change from feedback. If one fails, recommend a private playtest or a normal release. Write the store text from the current build only: list modes, content and known problems that exist now. Put plans in a separate block without dates or guarantees. Give the project a stable default branch, an opt-in test branch, versioned saves and an in-game link for feedback. Update the store text in the same task as each release.

- **Unity:** Show Application.version and a feedback link in the menu. Put unfinished features behind scripting define symbols, so that they stay out of the public build. Store a version number in every save file and migrate old ones on load.
- **Unreal:** Show the project version in the menu. Hide unfinished features behind a config value or console variable that the public build turns off. Store a version in the SaveGame object and upgrade old saves on load.
- **Godot:** Read application/config/version from ProjectSettings and show it in the menu. Use custom feature tags in the export presets to keep unfinished content out of the public build. Write a version into each save and upgrade it on load.

## Traps

Launching to see if the idea works, when players expect the idea to work already. Dates for features, which turn normal delays into lies. Going silent when you fall behind. A store page that still describes the build from a year ago. Wiping saves without a warning. Saving the big marketing push for 1.0, although the press often covers a game only once.

## In VR

Comfort problems cannot wait for a later update: a player who feels sick in the first build rarely comes back. Finish comfort settings before the first public build.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Early Access (Steamworks Documentation)](https://partner.steamgames.com/doc/store/earlyaccess) (Valve). The rules and the reasons behind them: no specific promises, no tech demos, no finished games, and the questions your store page has to answer.
- [User Reviews (Steamworks Documentation)](https://partner.steamgames.com/doc/store/reviews) (Valve). What happens to early access reviews after release: they stay and are marked, while recent reviews get the prominent places.
- [Offworld Trading Company Early Access Postmortem](https://www.designer-notes.com/offworld-trading-company-early-access-postmortem/) (Soren Johnson, Mohawk Games). What 14 months gave and took: problems found a year before release, a public test branch, and the price in reviews, press and tired people.
- [Making 20XX: Listening Well and Lucking Out](https://www.gamedeveloper.com/business/making-20xx-listening-well-and-lucking-out) (Chris King). A promise about rhythm instead of features: 71 updates in a row, one every two weeks, with a clock in the game that showed the next one.
- [A reflection on Early Access. Was it the right choice?](https://www.gamedeveloper.com/business/a-reflection-on-early-access-was-it-the-right-choice-) (Sterling Selover, 2019). The Forbidden Arts entered with less than 30% of its content, and players judged it as a finished product.
- [Postmortem: The journey of Inkbound through Early Access](https://www.gamedeveloper.com/production/postmortem-inkbound-s-journey-in-early-access) (Mark Cooke, Shiny Shoe, 2024). How feedback changed the structure of the game and removed its in-game shop.
- [Under Construction: The Process, Pressure, And Mindset Behind Developing With Early Access](https://gameinformer.com/2018/08/06/under-construction-the-process-pressure-and-mindset-behind-developing-with-early-access) (Derek Swinhart, Game Informer, 2018). The teams of Darkest Dungeon, Dead Cells and others on roadmaps, delays and why going silent is a mistake.
- [Introducing Early Access](https://store.steampowered.com/earlyaccessfaq/) (Valve). What the store tells the buyer: if you are not excited to play it as it is today, wait.
