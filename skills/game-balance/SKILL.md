---
name: game-balance
description: "Use when designing XP curves, economies, loot tables, damage formulas or stat modifiers, or when simulating game balance."
---

# Systems design

Economies, progression, loot, damage and stats: the numbers behind long-term play, and how to balance them.

Find the closest match below and read that lesson. Each one says when the technique fits and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Progression curves](lessons/progression-curves.md) | players quit at a specific level where time per level suddenly jumps; early levels fly by so fast that unlocks overwhelm the player; max-level players outnumber everyone else within weeks |
| [Economy sinks and faucets](lessons/economy-sinks-and-faucets.md) | late-game players have millions of gold and nothing to spend it on; player market prices keep rising patch after patch; new players cannot afford anything in trading hubs |
| [Loot tables and pity systems](lessons/loot-tables-and-pity.md) | forum threads about 'cursed' accounts that never drop an item; a crit or stun lands three times in a row and the fight feels unfair; observed drop rates in telemetry differ from the design document |
| [Damage formulas and armor](lessons/damage-formulas.md) | some enemies take 0 damage from fast weapons; stacking defensive items makes a character immortal; players say armor is useless past a point (they are reading the percentage, not effective HP) |
| [Stat systems and modifiers](lessons/stat-modifiers.md) | move speed slowly drifts after many buffs are applied and removed; tooltips disagree with actual numbers; one build hits damage numbers far beyond anything else because multipliers chain |
| [Balancing with spreadsheets and simulation](lessons/balancing-with-simulation.md) | each balance patch introduces a new dominant option; nobody can say why an item costs what it costs; playtests spend hours finding math problems a sheet would catch in seconds |
