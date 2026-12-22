# Automatic builds

Also called: continuous integration, CI, CI/CD, build server, build machine, nightly build, smoke test, broken build, headless build, bisect.

Every change becomes a game someone can start. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/build-automation/

## Symptoms

- it works in the editor but not in the build
- nobody knows which change broke the game
- making a build takes someone a whole afternoon
- the build only works on one person's computer
- testers are playing an old version
- the build is broken on the day of the demo

## Use it when

As soon as a second person joins, or as soon as somebody outside the team plays your builds. Start with one platform and one command that builds the game without opening the editor. Add platforms, tests and uploads later. If a full build takes too long to run on every change, build one platform each time and all of them before a merge or every night.

## Not when

Do not turn off a failing check to get a green build, and do not add more changes on top of a red one: undo the change that broke it.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- How often you build: how many changes are under suspicion
- Clean checkout: whether forgotten files are caught
- Smoke test: whether the result starts and not only compiles
- Number of platforms per run: how long the answer takes
- Cache between runs: the largest saving in time
- Who gets told: whether anyone acts on it
- Undo first: how long the others are blocked

## Targets and checks

Break the game on purpose in three ways, on a branch: a compile error, a missing asset and a crash on start. Each must fail the build, name the change and reach its author. Then take the newest stored build to a computer without the engine and play it. Report the time from change to playable build and how long the build stayed broken in the last month.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Write one script that builds the game from a clean checkout without opening the editor and returns a nonzero exit code on failure. Run it on a build machine for every change. After it, start the packaged game, load the first level, quit, and fail on a crash, an error in the log or a timeout. Name each build after its commit, store it where testers can download it, and message the author when it fails. Keep the quick build to one platform and run all platforms before a merge or nightly.

- **Unity:** Call a static build method with -batchmode -quit -executeMethod, and exit with an error when the build report is not a success. GameCI has ready actions for GitHub and GitLab. Cache the Library folder between runs.
- **Unreal:** Run the Automation Tool: RunUAT BuildCookRun with build, cook, stage and package. Horde is Epic's own build system for large Perforce teams. Share the derived data cache so shaders are not compiled again each time.
- **Godot:** Export with --headless --export-release and the preset name. Install the export templates on the build machine and commit export_presets.cfg; since Godot 4.1 the credentials live in a separate file inside .godot, so pass them as secrets.

## Traps

Stopping at the compiler, so a missing texture or a crash on start goes through. Building on a developer's machine, where forgotten files are still present. Letting the build stay red for days, so the next failure hides behind the first. Sending every failure to everyone, until nobody reads them. Storing builds without the change they came from.

## In VR

Build for the headset itself as well, and run the smoke test on a device: the desktop build can pass while the headset one does not start.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [The Legends Of Runeterra CI/CD Pipeline](https://www.riotgames.com/en/news/legends-runeterra-cicd-pipeline) (Guy Kisel, Riot Games). A shipped game's pipeline in detail: about 100 full runs a day at around 60 minutes each, quick builds for iteration, and full ones before a merge.
- [Continuous Integration](https://martinfowler.com/articles/continuousIntegration.html) (Martin Fowler). The practice explained: a build for every push, fix it immediately, and undo the change when the cause is not obvious.
- [GameCI](https://game.ci/) (GameCI). Open source build and test actions for Unity, with a workflow file you can copy.
- [Build Operations: Cooking, Packaging, Deploying, and Running Projects in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/build-operations-cooking-packaging-deploying-and-running-projects-in-unreal-engine) (Epic Games). The stages of an Unreal build and the command that runs them without the editor window.
- [Exporting projects](https://docs.godotengine.org/en/stable/tutorials/export/exporting_projects.html) (Godot Engine). Exporting from the command line, and which export files should stay out of version control.
- [git-bisect](https://git-scm.com/docs/git-bisect) (Git). The search by halves the demo runs, for the day a fault did get past the builds.
