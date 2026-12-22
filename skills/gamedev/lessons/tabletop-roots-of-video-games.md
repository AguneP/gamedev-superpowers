# From tabletop to code

Also called: tabletop, Kriegsspiel, wargame, turn order, turn-based, hit points, fog of war, dice roll, paper prototype, board game.

Turns, hit points and hidden units were run by hand long before a computer ran them. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/tabletop-roots-of-video-games/

## Symptoms

- the combat rules work differently for the player and the enemies
- the AI seems to know where my hidden units are
- nobody can say how damage is worked out
- turn order bugs that cannot be reproduced
- there are many stats and none changes what the player does

## Use it when

Use it before you code a game built on turns, damage, resources or hidden information: play one turn on paper, with coins for hit points and a written order of steps. A rule that confuses people at the table will confuse them on screen. Skip it when the fun is in timing or movement, which paper cannot show.

## Not when

Do not copy a shortcut that exists only to spare a human the arithmetic, unless the player has to predict the result in their head. Do not add turns to a game whose fun is timing.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- What each unit carries (hit points, states, position): what a hit can change and what the player has to track
- When rules advance (turns, simultaneous orders, fixed ticks): whether the game tests planning or reflexes
- What is random and when it is rolled: whether players plan around risk or react to results
- Who can see what: scouting, bluffing and what the AI may read
- Who settles disputes (fixed rules, or a referee such as a game master or an AI director): consistency against judgement

## Targets and checks

Run a scripted match twice with the same seed and actions and compare the final state. Test that the AI's decision function receives no value hidden from its side. Play one turn by hand from the written procedure with the same rolls and check that the code gives the same numbers.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Before coding a rule borrowed from tabletop play, write one turn out as a table procedure: the state each piece carries, the order of steps, every random roll and who may see each value. Implement it as a function from the current state, an action and a seeded random source to a new state, so that any turn can be replayed and tested. Give each player and each AI a filtered view of the state.

- **Unity:** Keep unit definitions in ScriptableObject assets and running values in plain C# objects. Give each match its own System.Random, so other systems that draw random numbers cannot shift the sequence.
- **Unreal:** Keep unit stats in a Data Table and roll from a Random Stream (FRandomStream) seeded per match.
- **Godot:** Keep unit definitions in Resource files and roll from one RandomNumberGenerator with a seed set per match.

## Traps

Copying a rule that exists only to spare people arithmetic when the computer could track the real thing. Hiding information the player needs to make a choice. Letting the computer opponent read what the player cannot see and calling it difficulty. Adding numbers that never change a decision.

## In VR

A virtual table makes players do the bookkeeping by hand again. Automate totals and keep only the actions that feel good to perform, such as throwing dice.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Little Wars](https://www.gutenberg.org/cache/epub/3691/pg3691.txt) (H. G. Wells, 1913). Rules for toy soldiers, with the story of how playing them changed them: dominant guns weakened, time limits added. The clearest look at playtesting before computers.
- [Anleitung zur Darstellung militairischer Manöver mit dem Apparat des Kriegs-Spieles](https://archive.org/stream/reisswitz-1824/Reisswitz1824_djvu.txt) (Georg Heinrich Rudolf Johann von Reisswitz, 1824). The original manual, in German: an umpire, written orders and two-minute rounds.
- ['Game on!' A research project on the Prussian Kriegsspiel](https://bjmh.gold.ac.uk/index.php/bjmh/article/download/1561/1674/1895) (Pia Henning, 2021). Places the game in the Prussian army as the first professional war game.
- [Kriegsspiel](https://en.wikipedia.org/wiki/Kriegsspiel) (Wikipedia contributors). Walks through the turn procedure, unit point values, loss tables and hidden pieces, and how later versions gave the umpire more say.
- [Game-board (US 748626)](https://patents.google.com/patent/US748626A/en) (L. J. Magie, 1904). A board-game economy written down as rules: wages, rents, mortgages, interest, jail and a winner by wealth.
- [The Tangled Origins of D&D's Armor Class, Hit Points, and Twenty-Sided Die Rolls To-Hit](https://dmdavid.com/tag/the-tangled-origins-of-dds-armor-class-hit-points-and-twenty-sided-die-rolls-to-hit/) (DMDavid). Traces hit points from Chainmail and naval war games into Dungeons & Dragons, with quotes from Dave Arneson and Jon Peterson.
- [The history of hit points](https://www.pcgamer.com/the-history-of-hit-points/) (PC Gamer). Why Arneson added hit points, and how early computer games took them over.
- [Classic Game Postmortem: Sid Meier's Civilization](https://www.youtube.com/watch?v=AJ-auWfJTts) (Sid Meier, Bruce Shelley, 2017, from about 4:30; turns at 12:55 to 13:45). Names the board game and computer games behind Civilization, and the switch to turns that made it work.
- ['Diablo': A Classic Game Postmortem](https://www.youtube.com/watch?v=VscdPA6sUkc) (David Brevik, 2016, from about 23:00 to 28:00). A turn-based dungeon game turned real time by running its turns quickly.
- [The making of Warcraft part 3](https://codeofhonor.com/blog/the-making-of-warcraft-part-3) (Patrick Wyatt). How fog of war was added to imitate imperfect information, and what the computer opponent was allowed to see.
