# Loot tables and pity systems

Also called: drop tables, drop rate, weighted random, pity timer, bad luck protection, gacha, random drops, loot drops, soft pity, weighted loot roll, FRandomStream, RNG streaks.

Weighted random drops, with guards against brutal bad luck. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/loot-tables-and-pity/

## Symptoms

- forum threads about 'cursed' accounts that never drop an item
- a crit or stun lands three times in a row and the fight feels unfair
- observed drop rates in telemetry differ from the design document
- players farm the same boss for hours with no reward
- a tweak to one table changes drops elsewhere

## Use it when

Drops, chests, crits and procs, gacha banners, card packs, random rewards. Use PRD or pity for effects players notice streaks in (crits, stuns, rare drops they farm for). Use true randomness when variance itself is the fun and outcomes are small.

## Do not use it when

Don't add pity or PRD to drops where variance is the point (common trash loot, cosmetic rolls) or where players don't farm for the item. Don't use pity on real-money loot boxes to drive spending. Under about 100 entries a cumulative-weight scan is fast enough, so skip the alias method. In multiplayer, keep the rolls and pity counters on the server, not the client.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Implement loot as data-defined weighted tables (entries: item or sub-table, weight, conditions). Use the alias method or a cumulative-weight binary search for large tables. Seed the RNG per player or per drop source so drops can be reproduced in tests. Add bad-luck protection to rare, wanted drops: either PRD (P = C * N since last success, C solved numerically for the nominal rate) or a hard pity counter, stored per player and per item group in the save. Publish the effective rates, and run a 1,000,000-roll simulation in CI that checks the observed rate and the worst streak.

- **Unity:** Tables as ScriptableObjects; Unity.Mathematics.Random or System.Random seeded per source; store pity counters in the save data.
- **Unreal:** Data Tables for entries, FRandomStream for seeded rolls, pity counters in the SaveGame or player state on the server for multiplayer.
- **Godot:** Resources for tables, RandomNumberGenerator with an explicit seed per source; RandomNumberGenerator.rand_weighted for simple weighted picks.

## Traps

Using a nominal rate as the PRD constant, which lowers the real rate (C must be solved for, not copied). Pity counters not saved, so they reset on relog. Weights that do not add up the way designers think after adding entries. Hidden or misleading published odds, which in some regions breaks rules on loot box disclosure. Shared global RNG streams so one system's rolls change another's (bad for testing and determinism). Using pity on loot boxes bought with real money to drive spending; that links to problem-gambling concerns.

## Check that it worked

Run 1,000,000 rolls with a fixed seed and print the observed rate (within about 0.2% of nominal for a 25% drop) and the longest miss streak. With pure random at 25% expect roughly 40 to 45; with pity it must never exceed the hard-pity limit. For PRD, assert that the solved constant gives an average rate equal to the nominal rate (about 8.5% for 25%). Save and load mid-streak and check the counter survives. Print the effective percentage of every entry after any table edit.

## In VR

Physical rewards (opening a chest with your hands, a weapon that visibly drops) have more impact in VR on Quest/standalone, PC VR and PSVR2, so streaks of nothing feel worse; use pity on wanted drops. Keep roll results server- or host-authoritative in multiplayer, never on the client that grabs the chest.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Level 4: Probability and Randomness](https://gamebalanceconcepts.wordpress.com/2010/07/28/level-4-probability-and-randomness/) (Ian Schreiber, 2010). The basics of dice, independent events and expected value for game balance.
- [Level 5: Probability and Randomness Gone Horribly Wrong](https://gamebalanceconcepts.wordpress.com/2010/08/04/level-5-probability-and-randomness-gone-horribly-wrong/) (Ian Schreiber, 2010). How players misread probability, and design responses to perceived unfairness.
- [A linear algorithm for generating random numbers with a given distribution](https://doi.org/10.1109/32.92917) (Michael D. Vose, 1991). The standard O(n) setup, O(1) sampling alias method for weighted tables.
- [Darts, Dice, and Coins: Sampling from a Discrete Distribution](https://www.keithschwarz.com/darts-dice-coins/) (Keith Schwarz, 2011). Clear walkthrough of weighted-sampling methods up to a numerically stable Vose alias method.
- [Calculate Pseudo Random for Dota 2](https://gist.github.com/SiAce/0a5ffadc0b58023ece037de16eb91c99) (SiAce, 2019). Code that solves the PRD constant C for a given nominal probability.
- [Video game loot boxes are linked to problem gambling: Results of a large-scale survey](https://doi.org/10.1371/journal.pone.0206767) (David Zendle, Paul Cairns, 2018). Survey evidence linking loot box spending to problem gambling, the ethical limit on paid random rewards.
