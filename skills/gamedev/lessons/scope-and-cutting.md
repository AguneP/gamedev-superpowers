# Scope: what to cut and when

Also called: scope, scope creep, feature cut, schedule, deadline, milestone, estimate, minimum viable product, must-have, nice-to-have, production.

The deadline stays, so features have to leave, and early is cheaper. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/scope-and-cutting/

## Symptoms

- we will not make the deadline
- the feature list keeps growing
- everything is half finished
- we have no time left for polish
- is this game too big for us

## Use it when

Before production starts, and again at every milestone: compare the weeks left with the weeks of work left. Cut when the two do not fit, while the feature is still an idea. First to go is what the game works without, above all when it is also expensive or uncertain. Keep the core that playtesters enjoy, and keep the time for finishing.

## Not when

Do not cut the finishing time, testing or accessibility to keep a feature, and do not delete a feature the user has not agreed to cut. Do not present a guessed estimate as a measured one.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Number of features: how much there is to finish
- When the cut is made: how many weeks it gives back
- A simpler version of a feature: keeps the idea for fewer weeks
- The deadline: moving it buys time and costs money
- Measured ratio of actual to planned time: whether the date can be believed
- Order of work: risky and central features first leave safe cuts for last
- Team size: more people help late only after they are up to speed

## Targets and checks

Show the sum before and after: weeks needed, weeks left and the ratio used, with where the ratio came from. After a cut, build the game, play from start to end, and search the project for the feature's name: no menu entry, tutorial line, save field or store text may still mention it.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

List every planned feature with its remaining weeks, what depends on it and whether the core loop works without it. Add finishing work as its own line: menus, saving, settings, bug fixing, builds and store page. Multiply the total by the team's measured ratio of actual to planned time and compare it with the weeks left. If it does not fit, propose whole features to remove, in order of least value to the core per remaining week, and show the new date after each one. Let the user choose. Then remove the chosen feature completely, including its UI, data and references.

- **Unity:** Keep each optional feature in its own folder and assembly definition, so that removing it shows every dependency as a compile error. Take its scenes out of the build list and search for leftover prefab references.
- **Unreal:** Keep each optional feature in its own plugin or module, and use the Reference Viewer to find what still points at its assets before you delete them. Disable the plugin first, build, then remove it.
- **Godot:** Keep each optional feature in its own folder and scene, with its autoloads listed. Use the dependency and owners views in the FileSystem dock before you delete, then run the project from every entry scene.

## Traps

Hoping to work faster later instead of using the speed you have measured. Leaving menus, saving, bug fixing and the store page out of the plan. Keeping a feature because a month has gone into it, although that month is gone either way. Cutting ten percent from everything. Letting new ideas in without taking something out.

## In VR

Count comfort options, hand and controller input and testing in the headset for every feature: each one costs more to finish than it would on a flat screen.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Dealing with Scope Change in 'Heat Signature' and 'Gunpoint'](https://www.gdcvault.com/play/1024932/) (Tom Francis, GDC 2018). Why one game took three times longer than the one before it, with much of the time spent on features that were not its strongest.
- [Fear of Scope: The #1 Reason We Make Ludicrous Production Decisions](https://www.gdcvault.com/play/1027880/) (Blazej Zywiczynski, GDC 2022). Why teams take so long to make the cuts they need, and a method to revise the scope before it gets out of hand.
- [Evidence Based Scheduling](https://www.joelonsoftware.com/2007/10/26/evidence-based-scheduling/) (Joel Spolsky). How to correct estimates with your own history, why to plan a buffer, and the wood blocks that do not shrink.
- [Decide When to Stop](https://basecamp.com/shapeup/3.5-chapter-14) (Basecamp, Shape Up). Questions that separate must-haves from nice-to-haves, and why less scope does not mean lower quality.
- [Set Boundaries](https://basecamp.com/shapeup/1.2-chapter-03) (Basecamp, Shape Up). Start from the time you want to spend and shape the feature to fit it: fixed time, variable scope.
- [Finishing a Game](https://makegames.tumblr.com/post/1136623767/finishing-a-game) (Derek Yu). Tip 13 is about cutting down to the core that is already fun.
