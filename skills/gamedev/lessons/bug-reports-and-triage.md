# Bug reports and triage

Also called: bug report, repro steps, steps to reproduce, triage, severity, priority, regression, reproduction rate, QA, bug tracker.

Write bugs others can repeat, then choose which ones to fix. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/bug-reports-and-triage/

## Symptoms

- nobody can reproduce the bug
- the bug list keeps growing
- everything is marked urgent
- a fixed bug came back
- the game shipped with a known crash
- we do not know which bugs to fix first

## Use it when

Use a tracker from the first day someone else plays your game, even with a team of three. Triage often and briefly: read what is new, close what will not be fixed, and give the rest an order and an owner. Get stricter near release, because every fix can break something else and needs its own check.

## Not when

Do not change code for a bug you cannot reproduce and then call it fixed: add logging, ask for the missing steps and leave it open.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Fewer, exact steps: how fast someone else sees the bug
- Known start, such as a save file: whether steps lead to the same place
- Severity: how much one player loses
- Reach: how many players lose it
- Cost and risk of the fix: what else will not get done
- Repeating the steps after a fix: whether fixed means fixed

## Targets and checks

Give the report to someone who has not seen the bug and count how many of 5 tries fail by following only the steps. After the fix, repeat the same steps in a new build at least as many times and report both rates. List every open class A bug before release.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Write one report per bug with a title, build, platform, numbered steps from a known start, expected result, actual result, reproduction rate as tries out of 5, and attached log, save and video. Cut the steps to the fewest that still fail. Give each report a class: A for crashes and blocked progress, B for serious harm to the experience, C for minor, D for trivial or suggestions. Order by class, then by how many players meet it, then by cost. Close a bug only after its steps no longer fail in a new build.

- **Unity:** Show Application.version on screen and attach the player log to each report. Let a debug key save a screenshot, the current save and the log into one folder.
- **Unreal:** Attach the log from Saved/Logs and, for a crash, what the Crash Reporter collected. Keep the symbols of every build you hand out, so call stacks can be read.
- **Godot:** Turn on file logging in the project settings and attach the log from the user:// folder. Show the version from the project settings on screen.

## Traps

Reporting a guess about the cause and leaving out what was seen. Putting three bugs in one report, so it can never be closed. Marking everything urgent, which is the same as having no order. Closing a bug because the code changed: it is fixed when someone repeats the steps in a new build and it no longer happens.

## In VR

Add the headset, its refresh rate, seated or standing, and the tracking state. Record the view from the headset, because hand positions are hard to describe.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Introducing the Quality Assurance Pipeline](https://www.gamedeveloper.com/production/introducing-the-quality-assurance-pipeline) (Josh Green, 2018). The life of a game bug in five steps: find, report, assign, fix, regress. The source of the A to D classes.
- [How to Report Bugs Effectively](https://www.chiark.greenend.org.uk/~sgtatham/bugs.html) (Simon Tatham). A programmer explains what a report is for: letting someone else see the failure. Good on bugs that come and go.
- [Painless Bug Tracking](https://www.joelonsoftware.com/2000/11/08/painless-bug-tracking/) (Joel Spolsky, 2000). Follows one bug from the first crash to closed, cuts 20 steps down to four, and names the three parts of a good report.
- [Hard-assed Bug Fixin'](https://www.joelonsoftware.com/2001/07/31/hard-assed-bug-fixin/) (Joel Spolsky, 2001). Why some bugs are not worth fixing, with the value of a fix weighed against its cost.
- [Defect Severity](https://firefox-source-docs.mozilla.org/bug-mgmt/guides/severity.html) (Mozilla). Real bugs sorted by severity, with the reason each one is not a level higher.
- [Priority Definitions](https://firefox-source-docs.mozilla.org/bug-mgmt/guides/priority.html) (Mozilla). Priority as a promise about when: this release, the next ones, the backlog, or never.
- [The Cabal: Valve's Design Process For Creating Half-Life](https://www.gamedeveloper.com/design/the-cabal-valve-s-design-process-for-creating-i-half-life-i-) (Ken Birdwell). Half-Life's automatic saves loaded in later versions of the engine, so rare bugs from playtests became fairly easy to repeat and fix.
