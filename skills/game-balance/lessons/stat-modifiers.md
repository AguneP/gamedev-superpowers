# Stat systems and modifiers

Also called: buffs and debuffs, stat stacking, modifier stack, additive vs multiplicative, attributes, FGameplayAttributeData, stat calculation, percent increase, increased vs more, RPG stats, buff stacking, dirty flag stats.

Most RPG and action games compute a stat from a base value plus a list of modifiers from gear, buffs, talents and auras. The usual order is: base, plus all flat additions, times the sum of percentage increases, times each separate multiplier, then clamp. The order changes results a lot: +10 then x1.5 gives 15 more than x1.5 then +10 when the base is 20 (own arithmetic). Whether percentages add together ('increased' in Path of Exile, summed 'Multiplicitive' modifiers in Unreal GAS) or multiply each other ('more' multipliers) decides how strong stacking gets. Stacking rules matter too: does the same buff applied twice stack, refresh duration, or keep only the strongest? Keep the base value separate from the current value and recompute the current value from modifiers, never by editing it directly.

**Read first** [GASDocumentation: Modifiers and modifier aggregation](https://github.com/tranek/GASDocumentation) by Dan Kestranek (tranek). Documents Unreal GAS's aggregation, ((BaseValue + Additive) * Multiplicitive) / Division, plus Override, and that Multiply modifiers are summed before applying.

## When to use it

Any game with buffs, gear, talents or auras that change numbers: RPGs, ARPGs, survival, roguelites, MOBAs, shooters with perks. Skip for games with a handful of fixed stats.

## When not to use it

Don't build a modifier stack with sources, stack groups and priorities when the game has a handful of fixed stats and one or two buffs; a base value and a multiplier will do. If the project already uses GAS or another attribute system, extend it instead of writing a parallel one. Don't add dirty flags and lazy recompute until the profiler shows recompute cost; for tens of stats, recompute when a modifier changes.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Represent each stat as base value plus a list of modifiers {source, op (Add, AddPercent, Multiply, Override), value, stackGroup, priority}. Compute final = clamp(((base + sum(Add)) * (1 + sum(AddPercent)) * product(Multiply)), min, max); Override wins if present (highest priority). Stack rules per stackGroup: Stack, Refresh, HighestOnly. Mark stats dirty when modifiers change and recompute lazily. Removing a modifier removes it by source handle. Tooltips call the same function.

- **Unity:** No built-in stat system; write a Stat class with a modifier list and dirty flag, base values from ScriptableObjects. Keep it plain C# so it can be unit tested.
- **Unreal:** GAS attributes (FGameplayAttributeData) with Gameplay Effects for modifiers and stacking; use Modifier Magnitude Calculations or Execution Calculations when you need a custom order.
- **Godot:** A Stat Resource holding base and an Array of modifier Resources, emitting a changed signal after recompute; base values exported in data Resources.

## Symptoms

- move speed slowly drifts after many buffs are applied and removed
- tooltips disagree with actual numbers
- one build hits damage numbers far beyond anything else because multipliers chain
- the same buff from several sources stacks when it should not
- removing an item leaves part of its bonus behind

## Mistakes to avoid

Editing the current value directly ('speed *= 1.2' on buff start, '/= 1.2' on end), which drifts with rounding and breaks when buffs overlap. Different code paths for tooltips and real calculations. Undocumented order between systems. Letting multiplicative bonuses stack without limit, creating exponential power. No stacking rules, so the same aura from five allies stacks five times. Not recomputing dependent stats when a base stat changes.

## Check that it worked

Test the formula: base 20, +10 flat, +50% must give 45. Apply and remove modifiers in 1,000 random orders and assert the stat returns exactly to base each time. Apply the same buff from five sources and check the stack rule (stack, refresh or highest only) does what you documented. Assert that the tooltip value equals the real value on 100 random loadouts, and that removing by source handle removes only that source's modifier. Check the result is never NaN or outside its clamp.

## In VR

In VR some 'stats' are physical, such as weapon weight, grip strength or swing speed limits in physics-hand games on Quest/standalone, PC VR and PSVR2. Run them through the same modifier pipeline so a strength buff changes both damage and how heavy a weapon feels, and clamp physics-affecting stats tightly to avoid unstable joints.

## Sources

- [GASDocumentation: Modifiers and modifier aggregation](https://github.com/tranek/GASDocumentation) (Dan Kestranek (tranek), 2019). Documents Unreal GAS's aggregation, ((BaseValue + Additive) * Multiplicitive) / Division, plus Override, and that Multiply modifiers are summed before applying.
- [Gameplay Attributes and Attribute Sets for the Gameplay Ability System in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/gameplay-attributes-and-attribute-sets-for-the-gameplay-ability-system-in-unreal-engine) (Epic Games, 2024). Base value versus current value and how active effects change the current value.
- [Gameplay Effects for the Gameplay Ability System in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/gameplay-effects-for-the-gameplay-ability-system-in-unreal-engine) (Epic Games, 2024). Modifier operations, durations and stacking policies in a production system.
- [Game Balance](https://doi.org/10.1201/9781315156422) (Ian Schreiber, Brenda Romero, 2021). Covers how additive and multiplicative bonuses interact and how to keep stat growth in check.
- [Level 2: Numeric Relationships](https://gamebalanceconcepts.wordpress.com/2010/07/14/level-2-numeric-relationships/) (Ian Schreiber, 2010). Linear vs exponential relationships, the root of additive vs multiplicative stacking.
- [Type Object](https://gameprogrammingpatterns.com/type-object.html) (Robert Nystrom, 2014). Sharing base stats through type data while instances hold their own modifiers.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/stat-modifiers

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
