---
name: game-balance
description: "Read before designing XP curves, economies, loot tables, damage formulas or stat modifiers, or simulating balance. Also when progression is too fast or slow, or money is worthless."
---

# Systems design

Economies, progression, loot, damage and stats: the numbers behind long-term play, and how to balance them.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Progression curves](lessons/progression-curves.md) (XP curve, leveling curve, experience curve, level-up curve, XP table, exponential XP) | players quit at a specific level where time per level suddenly jumps; early levels fly by so fast that unlocks overwhelm the player; max-level players outnumber everyone else within weeks |
| [Economy sinks and faucets](lessons/economy-sinks-and-faucets.md) (game economy, virtual economy, inflation, currency sink, money sink, faucet and drain) | late-game players have millions of gold and nothing to spend it on; player market prices keep rising patch after patch; new players cannot afford anything in trading hubs |
| [Loot tables and pity systems](lessons/loot-tables-and-pity.md) (drop tables, drop rate, weighted random, pity timer, bad luck protection, gacha) | forum threads about 'cursed' accounts that never drop an item; a crit or stun lands three times in a row and the fight feels unfair; observed drop rates in telemetry differ from the design document |
| [Damage formulas and armor](lessons/damage-formulas.md) (armor formula, damage reduction, armor penetration, diminishing returns armor, damage mitigation, defense stat) | some enemies take 0 damage from fast weapons; stacking defensive items makes a character immortal; players say armor is useless past a point (they are reading the percentage, not effective HP) |
| [Stat systems and modifiers](lessons/stat-modifiers.md) (buffs and debuffs, stat stacking, modifier stack, additive vs multiplicative, attributes, FGameplayAttributeData) | move speed slowly drifts after many buffs are applied and removed; tooltips disagree with actual numbers; one build hits damage numbers far beyond anything else because multipliers chain |
| [Balancing with spreadsheets and simulation](lessons/balancing-with-simulation.md) (game balance, Monte Carlo, DPS, damage per second, TTK, time to kill) | each balance patch introduces a new dominant option; nobody can say why an item costs what it costs; playtests spend hours finding math problems a sheet would catch in seconds |
