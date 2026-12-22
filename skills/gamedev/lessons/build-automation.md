# Automatic builds

Also called: build automation, automatic builds, continuous integration, continuous delivery, ci pipeline, nightly build, broken build, smoke test, headless build.

Every change becomes a game someone can start. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/build-automation/

## Symptoms

- it works on my machine
- nobody knows which change broke the build
- a release build takes a day of manual steps
- the build fails right before a demo
- some platforms are only tried at the end

## Use it when

As soon as there is a second person, a second platform or a release date. Alone on a jam, one export script is enough. A nightly build is the cheapest step; a build on each change finds the change that broke it sooner.

## Not when

Do not put license files, passwords or signing keys in the repository or the log: use the CI service's secrets. Do not make a red build green by disabling a test without saying so. Do not add more changes on top of a broken build: undo the change that broke it.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- trigger: every push, a schedule or by hand
- content of a build: compile only, cook, package, tests
- build time: caches, incremental builds, fast stages first
- batch size: fewer changes per build point to the culprit sooner
- response: who is told and whether a red build blocks others
- flaky tests: each one lowers trust in all the others
- machines: how many builds can run at once

## Shipping bar

What a shipped version does that a first working version leaves out: One pipeline run builds, tests and deploys, rebuilds only the artifacts whose inputs changed, gives branches their own test environments so one break does not stop everyone, and turns a failed run into a short notice that says what went wrong.

Signs of the first-try version, to look for in a render or a run:
- A build that only one person knows how to make
- A red build that stays red for days
- Tests rerun until they pass
- The build is first tried on the target platform the week of release

Measured cost: Riot's Legends of Runeterra pipeline: about 100 full runs a day at about 60 minutes each on average, on a farm that includes 100 Windows t3.2xlarge, 5 Ubuntu and 2 macOS build nodes.

From [The Legends Of Runeterra CI/CD Pipeline](https://www.riotgames.com/en/news/legends-runeterra-cicd-pipeline).

## Targets and checks

Run the build script from a fresh clone on a machine without the editor's caches and start the result. Break a script on purpose and check that the pipeline turns red, names the change and exits non-zero. Time a cold build and a cached one. Break the game on purpose in three ways, on a branch: a compile error, a missing asset and a crash on start. Each must fail the build.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Find how the game is built today. If it takes clicks in the editor, write one script that builds a named target from a clean checkout, exits non-zero on failure and writes a log, and run it yourself from an empty clone. Then add a smoke test that starts the built game, loads a level and exits with a status. Only then wire it into the project's CI service, starting with one platform. Report the build time and where it goes before trying to make it faster. Name each stored build after its commit.

- **Unity:** Run the editor with -batchmode -quit and -executeMethod calling a static build method, or -build with -activeBuildProfile; an unhandled exception exits with code 1. GameCI's unity-builder action does this on GitHub Actions.
- **Unreal:** Describe the steps (compile, cook, test, package) as a BuildGraph script and run it with AutomationTool; a node can name who is notified when it fails.
- **Godot:** `godot --headless --export-release <preset> <path>`, with the preset in export_presets.cfg and the export templates installed on the build machine.

## Traps

A build that works on one machine because of something installed by hand. Letting a red build stay red. Tests that fail now and then and get run again until they pass. A pipeline so slow that people stop waiting for it. Stopping at the compiler, so a missing texture or a crash on start goes through. Storing builds without the change they came from.

## In VR

Build every headset target. A test without a headset can show that the game starts and loads, not frame rate or comfort, which still need a device.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Continuous Integration](https://martinfowler.com/articles/continuousIntegration.html) (Martin Fowler). The practices and the reasons for them: one mainline, a self-testing build and fixing breaks at once.
- [Adopting Continuous Delivery (In Sea of Thieves)](https://www.youtube.com/watch?v=cKfz2nEgaX8) (Jafar Soltani, 2018). Automated tests, a locked repository on a broken build and builds in hours on Sea of Thieves.
- [The Legends Of Runeterra CI/CD Pipeline](https://www.riotgames.com/en/news/legends-runeterra-cicd-pipeline) (Guy Kisel). A real game pipeline: scale, build machines, branches, caching and failure notices.
- [Automated Testing for League of Legends](https://www.riotgames.com/en/news/automated-testing-league-legends) (Jim Merrill (Riot Games), 2016). What running tests on every new build looks like at a large studio.
- [Builder](https://game.ci/docs/github/builder) (GameCI). A free action that builds Unity projects in GitHub Actions, with license and cache setup.
- [Unity Editor command line arguments](https://docs.unity3d.com/Manual/EditorCommandLineArguments.html) (Unity). Batch mode, running a build method and the exit codes.
- [Command line tutorial](https://docs.godotengine.org/en/stable/tutorials/editor/command_line_tutorial.html) (Godot Engine). Exporting a Godot project headless from a script.
- [BuildGraph for Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/buildgraph-for-unreal-engine) (Epic Games). Unreal's scripted build steps that run across several machines.
- [GameCI](https://game.ci/) (GameCI). Open source build and test actions for Unity, with a workflow file you can copy.
- [Build Operations: Cooking, Packaging, Deploying, and Running Projects in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/build-operations-cooking-packaging-deploying-and-running-projects-in-unreal-engine) (Epic Games). The stages of an Unreal build and the command that runs them without the editor window.
- [Exporting projects](https://docs.godotengine.org/en/stable/tutorials/export/exporting_projects.html) (Godot Engine). Exporting from the command line, and which export files should stay out of version control.
- [git-bisect](https://git-scm.com/docs/git-bisect) (Git). The search by halves the demo runs, for the day a fault did get past the builds.
