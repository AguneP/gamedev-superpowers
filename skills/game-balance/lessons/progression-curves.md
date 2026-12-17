# Progression curves

Also called: XP curve, leveling curve, experience curve, level-up curve, XP table, exponential XP, power curve, level scaling, grind length, time to level, CurveTable, AnimationCurve progression.

A progression curve sets how much experience (or currency, or materials) each level costs and how much power each level gives. Linear costs make every level feel the same length if income stays flat. Polynomial costs (XP = a * level^2) grow steadily and pair well with income that also grows. Exponential costs (XP = a * b^level) grow so fast that the last levels take far longer than everything before, which is useful as a soft cap but brutal if income does not keep pace. What players feel is time per level: cost divided by income at that level. Designers usually choose the time-per-level they want first, then derive costs from expected income. Schreiber's work frames progression as the gap between the game's challenge and the player's skill plus power.

**Read first** [Level 7: Advancement, Progression and Pacing](https://gamebalanceconcepts.wordpress.com/2010/08/18/level-7-advancement-progression-and-pacing/) by Ian Schreiber. Progression as challenge versus skill plus power, and how to pace power growth in PvE and PvP.

## When to use it

Any game with levels, tiers, ranks or upgrade costs: RPGs, roguelites with meta-progression, battle passes, skill trees, crafting tiers. Also for difficulty ramps that must keep pace with player power.

## When not to use it

Don't pick a formula (especially an exponential) before you have decided how many minutes each level should take. Don't add a level system at all to a short or skill-based game; a 2-hour game rarely needs 50 levels, and unlocking abilities may work better. In roguelikes where power comes from gear or choices made inside a run, tune the run, not the level costs. Don't tune from a spreadsheet alone once playtest logs exist.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Choose a target minutes-per-level curve first (e.g. 5 min at level 2 rising to 60 min at the cap). Model expected income per minute at each level from content (enemies per minute, XP per enemy, quest XP). Derive cost(level) = target_minutes(level) * income(level). Fit a simple formula (polynomial or piecewise) to those values, store it as a data curve, and plot time per level, cumulative time and power per level. Validate against playtest telemetry and adjust the target curve, not the raw costs.

- **Unity:** Store the curve as an AnimationCurve or a table in a ScriptableObject; write an editor window that plots time per level from income assumptions.
- **Unreal:** Curve Float or Curve Table assets (importable from CSV); GAS attributes can scale by level using scalable floats tied to curve tables.
- **Godot:** Curve resources or an exported Array in a Resource; a small @tool script can draw time per level in the editor.

## Symptoms

- players quit at a specific level where time per level suddenly jumps
- early levels fly by so fast that unlocks overwhelm the player
- max-level players outnumber everyone else within weeks
- content at the player's level is too easy or too hard
- players grind old content because it gives better XP per minute

## Mistakes to avoid

Picking a formula because it looks nice instead of starting from time per level. Exponential costs with linear income, making the last few levels take longer than the rest of the game. Rewards that shrink relative to cost, so late levels feel empty. Power growth that outpaces enemy scaling, trivializing content (or the reverse, making leveling pointless). Not accounting for catch-up content and boosts, which flatten the curve for some players. Tuning only from spreadsheets without telemetry on real play speed.

## Check that it worked

Print time per level (cost divided by income at that level) and cumulative hours for every level, and compare with the target curve; flag any level more than about 20% off. Compare the last level's time with the median of the previous five: a ratio above 3 is a cliff. Plot cost, time per level and power per level on one chart. Check against a bot run or playtest log that real minutes per level match the model within about 25%.

## In VR

Physical effort makes play sessions shorter and more variable in VR, on Quest/standalone, PC VR and PSVR2, so measure progression in minutes of active play and aim for meaningful milestones within one 20-40 minute session rather than relying on long grinds.

## Shipped games

- **Dome Keeper**: Compare the benefit of digging deeper with the time needed to return before the next wave. The same resources fund upgrades that change the cost of future trips. [Dome Keeper — game overview](https://godotengine.org/showcase/dome-keeper/)

## Sources

- [Level 7: Advancement, Progression and Pacing](https://gamebalanceconcepts.wordpress.com/2010/08/18/level-7-advancement-progression-and-pacing/) (Ian Schreiber, 2010). Progression as challenge versus skill plus power, and how to pace power growth in PvE and PvP.
- [Game Balance](https://doi.org/10.1201/9781315156422) (Ian Schreiber, Brenda Romero, 2021). Book-length treatment, including progression in PvE games and cost and power curves.
- [Level 2: Numeric Relationships](https://gamebalanceconcepts.wordpress.com/2010/07/14/level-2-numeric-relationships/) (Ian Schreiber, 2010). Linear, exponential and triangular relationships between game values.
- [Level 3: Transitive Mechanics and Cost Curves](https://gamebalanceconcepts.wordpress.com/2010/07/21/level-3-transitive-mechanics-and-cost-curves/) (Ian Schreiber, 2010). Deriving a cost curve so that cost and benefit grow together.
- [Experience](https://bulbapedia.bulbagarden.net/wiki/Experience) (Bulbapedia contributors, 2024). A documented real example of several published XP-curve families (fast, medium, slow, erratic) in one long-running series.
- [Game Balance](https://www.routledge.com/Game-Balance/Schreiber-Romero/p/book/9781498799577) (Ian Schreiber, Brenda Romero, 2021, Chapter 8, Progression Curves & Power Scaling). Compares linear, polynomial and exponential cost-vs-income formulas with worked tables.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/progression-curves

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
