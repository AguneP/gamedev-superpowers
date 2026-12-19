# Hits and damage feel wrong or unfair

Open this page when the symptom could come from several areas and the checks in the translator did not settle it.

**Check first:** Draw the hitboxes and slow the game down. If the overlap is wrong, fix shapes, timing or network lag compensation. If hits connect cleanly but feel weak, check swing anticipation and follow-through, target recoil or stagger, layered impact audio, and knockback before reaching for hit stop.

Then match what the user sees to one line below and read that lesson. Skip areas the project does not have (no network code, no VR, no physics engine).

## Game design

- tutorial completion is high but later deaths cluster on that mechanic: [Teaching through level design](../../game-design/lessons/teaching-through-level-design.md)
- players say they got hit by nothing; deaths cluster on one enemy type; hard mode feels unfair rather than hard; players cannot tell which enemy is about to attack: [Telegraphing attacks](../../game-design/lessons/telegraphing.md)

## Game feel

- hits feel weak even though the damage numbers are right: [Juice and feedback layers](../../game-feel/lessons/juice-and-feedback-layers.md)
- player dies instantly from overlapping hits; damage ticks every frame while touching an enemy: [Invincibility frames](../../game-feel/lessons/invincibility-frames.md)
- attacks feel sluggish or unresponsive; players can spam an attack with no risk; enemies hit you before you can react; a dodge pressed during an attack is ignored: [Attack phases and cancel windows](../../game-feel/lessons/attack-phases-and-cancel-windows.md)
- hits feel weightless; players can't tell whether an attack connected: [Hit stop](../../game-feel/lessons/hit-stop.md)

## Systems design

- rubber banding feels unfair: [Positive and negative feedback loops](../../game-balance/lessons/feedback-loops.md)
- a crit or stun lands three times in a row and the fight feels unfair: [Loot tables and pity systems](../../game-balance/lessons/loot-tables-and-pity.md)
- some enemies take 0 damage from fast weapons: [Damage formulas and armor](../../game-balance/lessons/damage-formulas.md)
- one build hits damage numbers far beyond anything else because multipliers chain: [Stat systems and modifiers](../../game-balance/lessons/stat-modifiers.md)
- the spreadsheet and the game disagree on a weapon's damage: [Balancing with spreadsheets and simulation](../../game-balance/lessons/balancing-with-simulation.md)

## Visual foundations

- players attack the friendly NPC: [Shape language](../../game-art-foundations/lessons/shape-language.md)
- attacks feel sluggish: [Timing and spacing](../../game-art-foundations/lessons/timing-and-spacing.md)

## Collisions & queries

- attacks hit during wind-up or recovery; one swing hits the same enemy many times; hits register on sprite overlap that looks wrong: [Hitbox and hurtbox](../../game-collision/lessons/hitbox-hurtbox.md)
- hitscan hits the shooter: [Raycasting](../../game-collision/lessons/raycasting.md)
- A convex overlap test reports a hit but gives no push-out vector: [GJK and EPA](../../game-collision/lessons/gjk-epa.md)

## AI & navigation

- the guard reacts instantly and feels unfair: [Sense, think, act](../../game-ai/lessons/sense-think-act.md)
- stealth feels unfair or random: [Perception and stealth](../../game-ai/lessons/perception-and-stealth.md)

## Multiplayer

- remote players move smoothly but are hard to hit: [Interpolation and extrapolation (netcode)](../../game-networking/lessons/network-interpolation.md)
- you shot right at someone but the hit did not count: [Client-side prediction and reconciliation](../../game-networking/lessons/client-prediction.md)
- hit registration feels off: [Tick rate and bandwidth budgets](../../game-networking/lessons/tick-rate-bandwidth.md)
- players must aim ahead of moving targets by their ping; 'I was already behind the wall' complaints in killcams; hit markers appear but no damage is dealt: [Lag compensation (server rewind)](../../game-networking/lessons/lag-compensation.md)

## Tools & pipeline

- i cannot tell why the attack did not hit; networked objects look right but hits do not register: [Debug drawing and in-game tools](../../game-tools/lessons/debug-visualization.md)

## Procedural generation

- every level feels random but unfair: [Designed randomness](../../game-procgen/lessons/designed-randomness.md)

## Animation

- attack animation should move the character forward but it stays in place: [Root motion and motion warping](../../game-animation/lessons/root-motion.md)
- shoulder hit makes the whole character collapse; legs stop walking during a hit reaction; second hit snaps the arm back to its starting pose: [Physical hit reactions](../../game-animation/lessons/physical-hit-reactions.md)
