# Cursed design problems

Also called: cursed problem, player promises, kingmaking, quarterbacking, leader bashing, politics in free-for-all, design trade-off, wicked problem.

Two promises that cannot both be kept. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/cursed-design-problems/

## Symptoms

- every balance fix for one group breaks the game for another
- the leader gets ganged up on in free-for-all
- one experienced player tells everyone else what to do in co-op
- new players cannot join because veterans are too far ahead
- selling items makes the main reward feel worthless

## Use it when

When a complaint keeps coming back after several fixes, and each fix that helps one group of players hurts another. Write the two promises as sentences in the player's voice and ask whether any rule change could keep both fully. If one can, it is a hard problem, not a cursed one, and you should solve it.

## Not when

Do not call a problem cursed when tuning numbers, maps or moves would fix it. Do not remove a feature the user asked for without saying which promise it serves.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- available actions (barrier): remove the way the promise is broken
- visibility of state (gate): hidden scores make targeting a leader harder
- difficulty of the unwanted action (gate): timing, distance or cost
- rewards (carrot): placement points, shared gold, daily bonuses
- framing (s'more): make the behavior part of the fun
- audience and mode: put each promise in its own mode

## Shipping bar

What a shipped version does that a first working version leaves out: The design names the promise it gave up and builds the game around that choice, for example a battle royale that limits how players can gang up, or a party game that softens who wins with chaos.

Signs of the first-try version, to look for in a render or a run:
- a patch history that swings between two groups of players
- no sentence anywhere saying what the game will not offer
- the fix only hides the complaint in the UI

From [Cursed Problems in Game Design](https://media.gdcvault.com/gdc2019/presentations/Jaffe_Alex_Cursed_Problems_In.pdf).

## Targets and checks

A written table: the two promises, the chosen technique, the sentence 'we give up X to keep Y', and a playtest or bot run that shows the unwanted behavior became rarer and X got worse by an amount the user accepts.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Before fixing a recurring complaint, write the two player promises that collide, each as one sentence in the player's voice. Try to state a rule that keeps both in full. If you cannot, tell the user it is a trade-off and offer one concrete change per technique: barrier (remove the action), gate (make it hard to do or see), carrot (pay for not doing it), s'more (make it the fun part). Name what each takes away and let the user choose. Do not pick the sacrifice for them.

- **Unity:** Keep each rule behind a ScriptableObject setting so both versions can be built and playtested side by side.
- **Unreal:** Put the rule behind a Data Asset or a game mode subclass, so a playtest can switch it without a code change.
- **Godot:** Put the rule in an exported Resource and swap it between playtests.

## Traps

Calling a tuning problem cursed and giving up too early: a strategy that is too strong can usually be changed by editing numbers, moves or maps. Softening both promises by accident, with no decision about what is lost. Promising something you never wrote down, such as safety or convenience, and finding it only when players are angry. Copying another game's answer without its sacrifice: its audience accepted that loss, yours may not.

## In VR

Physical presence adds promises that are easy to miss, such as comfort, personal space and staying seated; write them down, because a mechanic that needs full-room movement can collide with them.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Cursed Problems in Game Design](https://media.gdcvault.com/gdc2019/presentations/Jaffe_Alex_Cursed_Problems_In.pdf) (Alex Jaffe (Riot Games), 2019). The annotated slides: the definition, many examples from shipped games and the four techniques with their costs.
- [Cursed Problems in Game Design (session page)](https://www.gdcvault.com/play/1025756/) (Alex Jaffe (Riot Games), 2019). The talk itself, opening with kingmaking as the example.
- [Is kingmaking cursed?](https://www.skeletoncodemachine.com/p/is-kingmaking-cursed) (Skeleton Code Machine). A tabletop designer applies the idea to kingmaking and lists ways board games have handled it.
- [Twenty Years, Twenty Lessons, Part 1](https://magic.wizards.com/en/news/making-magic/twenty-years-twenty-lessons-part-1-2016-05-30) (Mark Rosewater, 2016). Lesson one is that fighting human nature is a losing battle, the reason some promises cannot be argued with.
- [The Role of Skill in Matchmaking](https://www.activision.com/cdn/research/CallofDuty_Matchmaking_Series_2.pdf) (Activision, 2024). A measured case of two wishes pulling apart: loosening skill matching helped the best players and lost many others.
- [Game Developer Column 17: Water Finds a Crack](https://www.designer-notes.com/game-developer-column-17-water-finds-a-crack/) (Soren Johnson, 2011). The difference between an exploit you can patch and a tension between what is fun and what wins.
