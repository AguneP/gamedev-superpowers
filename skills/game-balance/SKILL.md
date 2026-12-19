---
name: game-balance
description: "Systems design and balance: XP and progression curves, economies with sinks and faucets, loot tables and pity timers, damage formulas, stat modifiers and balance simulation. Use when designing or tuning these, or when progression is too fast or slow, money is worthless or one option dominates."
---

# Systems design

The numbers behind long-term play: feedback loops, progression, economies and their flow diagrams, loot, damage and stats, and balancing by simulation.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Positive and negative feedback loops](lessons/feedback-loops.md) (positive feedback loop, negative feedback loop, snowballing, rubber banding, catch-up mechanic, rich get richer) | matches are decided in the first minutes; players quit once they fall behind; leaders complain the game punishes them |
| [Progression curves](lessons/progression-curves.md) (XP curve, leveling curve, experience curve, level-up curve, XP table, exponential XP) | players quit at a specific level where time per level suddenly jumps; early levels fly by so fast that unlocks overwhelm the player; max-level players outnumber everyone else within weeks |
| [Economy sinks and faucets](lessons/economy-sinks-and-faucets.md) (game economy, virtual economy, inflation, currency sink, money sink, faucet and drain) | late-game players have millions of gold and nothing to spend it on; player market prices keep rising patch after patch; new players cannot afford anything in trading hubs |
| [Resource flow diagrams (Machinations)](lessons/resource-flow-diagrams.md) (Machinations, resource flow, economy diagram, source, pool, drain) | the economy breaks after a few hours of play; players hoard a currency with nothing to spend it on; late-game resources grow without bound |
| [Loot tables and pity systems](lessons/loot-tables-and-pity.md) (drop tables, drop rate, weighted random, pity timer, bad luck protection, gacha) | forum threads about 'cursed' accounts that never drop an item; a crit or stun lands three times in a row and the fight feels unfair; observed drop rates in telemetry differ from the design document |
| [Damage formulas and armor](lessons/damage-formulas.md) (armor formula, damage reduction, armor penetration, diminishing returns armor, damage mitigation, defense stat) | some enemies take 0 damage from fast weapons; stacking defensive items makes a character immortal; players say armor is useless past a point (they are reading the percentage, not effective HP) |
| [Stat systems and modifiers](lessons/stat-modifiers.md) (buffs and debuffs, stat stacking, modifier stack, additive vs multiplicative, attributes, FGameplayAttributeData) | move speed slowly drifts after many buffs are applied and removed; tooltips disagree with actual numbers; one build hits damage numbers far beyond anything else because multipliers chain |
| [Balancing with spreadsheets and simulation](lessons/balancing-with-simulation.md) (game balance, Monte Carlo, DPS, damage per second, TTK, time to kill) | each balance patch introduces a new dominant option; nobody can say why an item costs what it costs; playtests spend hours finding math problems a sheet would catch in seconds |
