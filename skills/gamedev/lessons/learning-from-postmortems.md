# Learning from postmortems

Also called: postmortem, post-mortem, retrospective, lessons learned, what went wrong, blameless, project review.

Other teams wrote down what went wrong. Read it before it happens to you. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/learning-from-postmortems/

## Symptoms

- the same problem happens on every project
- nobody remembers why a decision was made
- a retrospective turns into blame
- lessons get written and never read again
- the plan has no list of risks

## Use it when

Before a project, to collect risks from games like yours. After a milestone or a release, to write your own. A short one after each milestone catches what a single one at the end would forget.

## Not when

Do not invent causes or dates to make the story tidy, and do not turn other studios' problem counts into probabilities for this project.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- records: notes, commits and tickets kept during the project decide what can be reconstructed later
- timing: how soon after the milestone it is written
- who takes part: each discipline sees different problems
- blame: whether people can say what they did without risk
- follow-up: whether each action has an owner and is checked
- comparison: postmortems of similar games widen the list of risks

## Shipping bar

What a shipped version does that a first working version leaves out: A written record that others can use: the impact, what was done, the root causes and the follow-up actions that stop a repeat, with no person or team blamed, reviewed by people other than the author and kept where others can find it.

Signs of the first-try version, to look for in a render or a run:
- A list of feelings with no evidence
- A cause that is a person's name
- No follow-up action, or none with an owner
- Nobody but the author has read it

From [Postmortem Culture: Learning from Failure](https://sre.google/sre-book/postmortem-culture/).

## Targets and checks

Check that every problem has evidence (a commit, ticket, log or a named account), a cause, a change and an owner; that no cause is a person; and that the actions are in the tracker. At the next milestone, report which were done and whether the problem came back.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Before planning, ask what kind of game, team and deadline this is, find two or three postmortems of similar games, list the problems they report and ask which could happen here. When asked to write a postmortem, gather evidence first: commit history, tags, reverts, the issue tracker and release dates. Draft a timeline from it, ask what the person expected and what surprised them, and write each problem as what happened, its cause, what it cost and one change with an owner. Mark which statements come from records and which from memory.

- **Unity:** In test builds, subscribe to Application.logMessageReceived and keep errors with the build number, so the write-up can say when a fault first appeared.
- **Unreal:** Keep the log files from test sessions with the build they came from, and write events worth counting with UE_LOG under a category of your own.
- **Godot:** Godot writes user://logs/godot.log on desktop. Collect these files from test sessions together with the build number.

## Traps

Listing complaints with no causes. Naming a person as the cause, which teaches the team to hide the next problem. Ending with no actions, or actions with no owner. Copying another studio's fix without checking that you have the same problem.

## In VR

Give frame-budget misses, comfort reports and headset faults their own headings, so they are not lost among ordinary bugs.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- ["What Went Right and What Went Wrong": An Analysis of 155 Postmortems from Game Development](https://thomas-zimmermann.com/publications/files/washburn-icse-2016.pdf) (Michael Washburn Jr., Pavithra Sathiyanarayanan, Meiyappan Nagappan, Thomas Zimmermann, Christian Bird, 2016). A short paper that counts what went right and wrong across 155 game postmortems.
- [Game Industry Problems: an Extensive Analysis of the Gray Literature](https://arxiv.org/abs/2009.02440) (Cristiano Politowski, Fabio Petrillo, Gabriel C. Ullmann, Yann-Gaël Guéhéneuc, 2020). Sorts 927 problems into twenty types, follows them over the years and states the limits of the data.
- [postmortem-problems (dataset)](https://github.com/game-dev-database/postmortem-problems) (game-dev-database). The coded problems behind Politowski's study, to search for games like yours.
- [Postmortem Culture: Learning from Failure](https://sre.google/sre-book/postmortem-culture/) (Google). How to write one without blame, have it reviewed and follow up the actions. It is about service outages, and the method carries over.
- [No Time, No Budget, No Problem: Finishing The First Tree](https://www.youtube.com/watch?v=g5f7yixtQPc) (David Wehle, 2019). A one-person postmortem with real numbers, as an example to learn from.
- [Spelunky](https://bossfightbooks.com/products/spelunky-by-derek-yu) (Derek Yu, 2016, The pages on what worked and what did not). A book-length account of one game by its maker.
