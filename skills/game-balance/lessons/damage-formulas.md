# Damage formulas and armor

Also called: armor formula, damage reduction, armor penetration, diminishing returns armor, damage mitigation, defense stat, flat vs percent reduction, damage calculation, UGameplayEffectExecutionCalculation, effective health, armor scaling.

The damage formula turns attack and defense into health lost. Flat subtraction (damage - armor) is easy to read, but small hits drop to zero and armor is worth far more against many weak hits than against one big hit. Percentage reduction (damage * (1 - reduction)) treats all hits the same, but if reduction grows linearly with armor it reaches 100% and makes things immortal. The common answer is a curve such as reduction = armor / (armor + K): each point gives less percentage than the last, yet effective HP (HP / (1 - reduction) = HP * (1 + armor / K)) grows linearly, so every point of armor keeps the same value in toughness (own arithmetic from the formula). Effective HP is the clearest way to compare defenses. Multiple reduction sources usually stack multiplicatively, so 50% and 50% gives 75%, not 100%.

**Read first** [Game Balance](https://doi.org/10.1201/9781315156422) by Ian Schreiber, Brenda Romero. The balance textbook covering combat math, numeric relationships and how to compare costs and benefits.

## When to use it

Any game with health and defensive stats: RPGs, action games, MOBAs, shooters with armor. Flat subtraction suits games with few, large, readable numbers (board-game-like tactics). Curved reduction suits games with wide stat ranges and many sources of armor.

## When not to use it

Don't use the armor / (armor + K) curve in a game with a few large, readable numbers (board-game tactics, small-stat RPGs) where players do the maths in their heads; flat subtraction reads better there. Don't add penetration, several multiplier stages and a long operation order when there is one damage type and one armor stat. Don't choose K before you know typical mid-game armor. If you already use GAS or another damage framework, plug the formula into its existing calculation rather than adding a second calculator.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Use damageTaken = rawDamage * K / (K + max(0, armor - penetration)) with K chosen so that 'typical mid-game armor' gives about 50% reduction. Apply other reductions multiplicatively. Clamp final damage to a minimum (e.g. 1 or 5% of raw) so nothing becomes immune. Show effective HP in the UI or dev tools and balance defenses by effective HP per cost. Keep the order of operations fixed and documented: raw damage, crit, attacker multipliers, armor, defender multipliers, flat reductions, minimum clamp.

- **Unity:** One static DamageCalculator used by every source; numbers from ScriptableObjects; unit tests that check expected outputs for a table of inputs.
- **Unreal:** UGameplayEffectExecutionCalculation in GAS for damage (captures attacker and target attributes), with a Damage meta-attribute applied in PostGameplayEffectExecute.
- **Godot:** A DamageInfo Resource or Dictionary passed through a single autoload or static function; Health nodes apply the result and emit signals.

## Symptoms

- some enemies take 0 damage from fast weapons
- stacking defensive items makes a character immortal
- players say armor is useless past a point (they are reading the percentage, not effective HP)
- tooltips show different numbers from what is dealt
- one stat dominates every build

## Mistakes to avoid

Linear percentage reduction that can reach 100%. Flat subtraction with a wide range of hit sizes, making fast weapons useless against armor. Additive stacking of reductions, so combined items make players immune. Undocumented operation order that differs between systems, so tooltips lie. Showing percentage reduction alone, which makes players think armor has steeply diminishing returns when its value in effective HP is constant. No minimum damage clamp.

## Check that it worked

Unit test a table of inputs: armor equal to K gives exactly 50% reduction, armor 0 gives full damage, and huge armor still gives at least the minimum clamp. Assert effective HP equals HP × (1 + armor / K) at several armor values. Sweep raw damage 1 to 10,000 against armor 0 to 10 × K and check damage taken rises with raw damage and falls with armor. Stack two 50% reductions and expect 75%. Call the tooltip function and the real damage path on 100 random inputs and assert the results match.

## In VR

Physics-based melee and shooting in VR (on Quest/standalone, PC VR and PSVR2) produce hit strengths from swing speed and hit location, so damage inputs vary much more than button-press damage. Clamp and curve velocity-based damage, keep a minimum, and be careful with flat subtraction, which can make light but valid swings do nothing.

## Sources

- [Game Balance](https://doi.org/10.1201/9781315156422) (Ian Schreiber, Brenda Romero, 2021). The balance textbook covering combat math, numeric relationships and how to compare costs and benefits.
- [Level 2: Numeric Relationships](https://gamebalanceconcepts.wordpress.com/2010/07/14/level-2-numeric-relationships/) (Ian Schreiber, 2010). Comparing items by the HP they save, plus linear vs diminishing-returns relationships.
- [Level 3: Transitive Mechanics and Cost Curves](https://gamebalanceconcepts.wordpress.com/2010/07/21/level-3-transitive-mechanics-and-cost-curves/) (Ian Schreiber, 2010). Putting a defense stat on the same cost curve as offense.
- [Diablo 3 Damage Reduction Explained](https://maxroll.gg/d3/resources/damage-reduction-explained) (Northwar, 2020). A worked shipped example: multiplicative stacking of reduction sources and toughness as effective HP.
- [GASDocumentation: Gameplay Effect Execution Calculation](https://github.com/tranek/GASDocumentation) (Dan Kestranek (tranek), 2019). How damage is computed in Unreal's GAS with an execution calculation that reads attacker and target attributes.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/damage-formulas

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
