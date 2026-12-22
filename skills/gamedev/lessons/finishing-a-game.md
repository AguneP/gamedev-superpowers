# Finishing a game

Also called: finishing, shipping, release, feature freeze, content complete, polish, ninety-ninety rule, release build, bug triage, launch checklist, last 10 percent.

Why the last part takes so long, and habits that get you to release. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/finishing-a-game/

## Symptoms

- the game has been almost done for months
- we never finish anything
- the last 10 percent takes forever
- I want to start over with cleaner code
- what is left before we can release

## Use it when

As soon as the game can be played from start to end, even with rough art. Set the freeze date then, and choose a deadline that someone else controls, such as a festival or a competition. If you are still looking for the fun, it is too early: go back to prototypes.

## Not when

Do not rewrite working systems for cleanliness this late, and do not add features while must-fix items are open. Do not call the game finished because it runs in the editor.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Date of the feature freeze: when the list stops growing by choice
- Work found on the way: earlier full playthroughs find it while there is time
- Amount of content: how much has to be finished and tested
- What counts as must fix: how long the final list is
- An outside deadline: whether decisions get made
- Release builds every week: how late packaging problems appear
- Health and working hours: whether the team is still there at the end

## Targets and checks

Install the release build on a computer without the engine, start with no save file and play to the credits, saving and restarting once on the way. Log crashes, blocked places and placeholder assets. Record the number of open must-fix items each week: it has to fall. If it does not, new work arrives as fast as it is done, and something must be cut.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Make one list of what stands between the current build and release: missing screens (title, pause, settings, credits), saving and loading, unreachable or unfinished content, crashes, placeholder assets, build and store tasks. Mark each as must fix (crash, lost progress, blocked player, store requirement) or nice to have. Work on must-fix items only, finish each one before the next, and add no features. Make a release build with one command and test that build, not the editor. Put new ideas in a separate file and tell the user.

- **Unity:** Script the player build so that it runs from the command line, with development build off. Test the built player: stripping, scenes missing from the build list and file paths fail only there.
- **Unreal:** Package a Shipping build early and repeat it with one script. Assets that are only loaded by name can be missing from a cooked build, so play the packaged game and not only the editor.
- **Godot:** Install the export templates, commit the export presets without their credentials, and build with godot --headless --export-release. Run the exported file: files that are not resources need an export filter.

## Traps

Starting over because the code is messy: you will reach the same mess again. Polishing the first level while the last one does not exist. Making the first release build in the last week. Treating every bug as equally urgent. Leaving the title screen, settings, saving and credits out of the plan because they are not the fun part.

## In VR

Test the release build on the headset itself, including pausing, taking the headset off, recentering and losing a controller. Read the store's technical requirements before the freeze.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Finishing a Game](https://makegames.tumblr.com/post/1136623767/finishing-a-game) (Derek Yu). Fifteen tips from the maker of Spelunky: finishing as a skill, real deadlines, not starting over, and the last ten percent.
- [Release Process](https://partner.steamgames.com/doc/store/releasing) (Valve, Steamworks Documentation). The checklists, the reviews and the two weeks as coming soon that stand between a finished build and a sale on Steam.
- [Review Process](https://partner.steamgames.com/doc/store/review_process) (Valve, Steamworks Documentation). What Valve checks in the store page and the build, and why to submit at least seven business days ahead.
- [Evidence Based Scheduling](https://www.joelonsoftware.com/2007/10/26/evidence-based-scheduling/) (Joel Spolsky). Shows how to track the ship date over time, and what it means when it moves away faster than the days pass.
- [Decide When to Stop](https://basecamp.com/shapeup/3.5-chapter-14) (Basecamp, Shape Up). How a team tells must-haves from nice-to-haves at the end, and treats found bugs as optional until proven otherwise.
- [Exporting projects](https://docs.godotengine.org/en/stable/tutorials/export/exporting_projects.html) (Godot Engine documentation). How to make a release build from the command line in one engine, so that it can happen every week.
- [Ninety–ninety rule](https://en.wikipedia.org/wiki/Ninety%E2%80%93ninety_rule) (Wikipedia). Where the old joke about the other ninety percent of the time comes from.
