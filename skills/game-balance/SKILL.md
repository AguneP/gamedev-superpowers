---
name: game-balance
description: "Read before designing XP curves, economies, loot tables, damage formulas or stat modifiers, or simulating balance. Also when progression is too fast or slow, or money is worthless."
---

# Systems design

Economies, progression, loot, damage and stats: the numbers behind long-term play, and how to balance them.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user names a fix ("add pooling", "bump the iterations"), compare it with the lesson's "When not to use it" section first. When it fits, build it. When a smaller change fixes the real cause, say so, make that change and offer their fix as a next step. If the user states a goal or a target instead ("5000 units on screen", "make the water look real"), build what that target needs now. Don't stop at the first step to ask for numbers you can work out from the code.

When you reply, pass on what the lesson gave you:
- the technique you used and where it comes from: a shipped game, talk or paper from its "Shipped games" or "Sources" sections, named correctly;
- what it costs in this project: draw calls, milliseconds, memory or extra passes;
- how to check it: the specific measurement or debug view from "Check that it worked", not only "run it and see".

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
