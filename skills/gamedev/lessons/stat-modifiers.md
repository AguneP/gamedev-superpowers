# Stat systems and modifiers

Also called: buffs and debuffs, stat stacking, modifier stack, additive vs multiplicative, attributes, FGameplayAttributeData, stat calculation, percent increase, increased vs more, RPG stats, buff stacking, dirty flag stats.

Base, then adds, then multipliers: the order is the design. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/stat-modifiers/

## Symptoms

- move speed slowly drifts after many buffs are applied and removed
- tooltips disagree with actual numbers
- one build hits damage numbers far beyond anything else because multipliers chain
- the same buff from several sources stacks when it should not
- removing an item leaves part of its bonus behind

## Use it when

Any game with buffs, gear, talents or auras that change numbers: RPGs, ARPGs, survival, roguelites, MOBAs, shooters with perks. Skip for games with a handful of fixed stats.

## Not when

Don't build a modifier stack with sources, stack groups and priorities when the game has a handful of fixed stats and one or two buffs; a base value and a multiplier will do. If the project already uses GAS or another attribute system, extend it instead of writing a parallel one. Don't add dirty flags and lazy recompute until the profiler shows recompute cost; for tens of stats, recompute when a modifier changes.

## Targets and checks

Test the formula: base 20, +10 flat, +50% must give 45. Apply and remove modifiers in 1,000 random orders and assert the stat returns exactly to base each time. Apply one set of modifiers in random orders and assert the same value within 0.0001 every time. Apply the same buff from five sources and check the stack rule (stack, refresh or highest only) does what you documented. Assert that the tooltip value equals the real value on 100 random loadouts, and that removing by source handle removes only that source's modifier. Check the result is never NaN or outside its clamp.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Represent each stat as base value plus a list of modifiers {source, op (Add, AddPercent, Multiply, Override), value, stackGroup, priority}. Compute final = clamp(((base + sum(Add)) * (1 + sum(AddPercent)) * product(Multiply)), min, max); Override wins if present (highest priority). Stack rules per stackGroup: Stack, Refresh, HighestOnly. Mark stats dirty when modifiers change and recompute lazily. Removing a modifier removes it by source handle. Tooltips call the same function.

- **Unity:** No built-in stat system; write a Stat class with a modifier list and dirty flag, base values from ScriptableObjects. Keep it plain C# so it can be unit tested.
- **Unreal:** GAS attributes (FGameplayAttributeData) with Gameplay Effects for modifiers and stacking; The engine computes ((Base + Add Base) * Multiply Additive / Divide Additive * Multiply Compound) + Add Final: use Multiply Additive for bonuses that sum and Multiply Compound for each separate multiplier. Execution Calculations are for anything else.
- **Godot:** A Stat Resource holding base and an Array of modifier Resources, emitting a changed signal after recompute; base values exported in data Resources.

## Traps

Editing the current value directly ('speed *= 1.2' on buff start, '/= 1.2' on end), which drifts with rounding and breaks when buffs overlap. Different code paths for tooltips and real calculations. Undocumented order between systems. Letting multiplicative bonuses stack without limit, creating exponential power. No stacking rules, so the same aura from five allies stacks five times. Not recomputing dependent stats when a base stat changes.

## In VR

In VR some 'stats' are physical, such as weapon weight, grip strength or swing speed limits in physics-hand games on Quest/standalone, PC VR and PSVR2. Run them through the same modifier pipeline so a strength buff changes both damage and how heavy a weapon feels, and clamp physics-affecting stats tightly to avoid unstable joints.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Tutorial: Character Stats (aka Attributes) System](https://discussions.unity.com/t/tutorial-character-stats-aka-attributes-system/682458) (Kryzarel). Builds the whole thing in plain C#: a list of modifiers, a fixed order, a dirty flag and removal by source.
- [GASDocumentation: Modifiers and modifier aggregation](https://github.com/tranek/GASDocumentation#concepts-ge-mods) (Dan Kestranek (tranek), 2019). Documents Unreal GAS's aggregation, ((BaseValue + Additive) * Multiplicitive) / Division, plus Override, and that Multiply modifiers are summed before applying.
- [Gameplay Attributes and Attribute Sets for the Gameplay Ability System in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/gameplay-attributes-and-attribute-sets-for-the-gameplay-ability-system-in-unreal-engine) (Epic Games, 2024). Base value versus current value and how active effects change the current value.
- [Gameplay Effects for the Gameplay Ability System in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/gameplay-effects-for-the-gameplay-ability-system-in-unreal-engine) (Epic Games, 2024). Modifier operations, durations and stacking policies in a production system.
- [Level 2: Numeric Relationships](https://gamebalanceconcepts.wordpress.com/2010/07/14/level-2-numeric-relationships/) (Ian Schreiber, 2010). Linear vs exponential relationships, the root of additive vs multiplicative stacking.
- [Type Object](https://gameprogrammingpatterns.com/type-object.html) (Robert Nystrom, 2014). Sharing base stats through type data while instances hold their own modifiers.
