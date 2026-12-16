# Balancing with spreadsheets and simulation

Balance is cheaper to check in a model than in playtests. A spreadsheet can list every weapon with damage, rate and cost and compute damage per second, time to kill and value per cost, so outliers jump out. Cost curves put every item on one line of power versus cost and show what is above or below it. When interactions get complex (economies, card games, builds), simulation helps: write a small model of the rules and run thousands of games with simple bot strategies, then look at win rates, game length and resource flow. Research tools such as Machinations diagrams, restricted-play analysis (how much does a strategy win if limited to one option?) and automatic balancing with evolutionary search grew out of this idea. Models do not replace playtests: they find math problems so playtests can focus on feel.

## When to use it

Any game with many tunable options: weapons, units, cards, classes, items, economies. Most valuable for competitive and strategy games and live games with frequent balance patches. Small linear games can get away with a spreadsheet alone.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Keep all tuning numbers in a single source of truth (data assets exported to or imported from a spreadsheet). In the sheet compute DPS, time-to-kill against reference enemies, effective HP and value per cost, and flag rows more than 10-15% off the cost curve. Build a headless simulation of the core rules (no rendering) that can run 10,000 matches with simple bot policies in seconds. Report win rates per option, game length distributions and resource flows. Run it in CI on every balance change and fail if any option's win rate leaves a set band.

- **Unity:** Import/export ScriptableObject data to CSV or Google Sheets with an editor script; run the simulation as plain C# in an Edit Mode test or batch-mode build.
- **Unreal:** Data Tables and Curve Tables round-trip with CSV; run headless sims with a commandlet or automation tests; Gauntlet for larger automated runs.
- **Godot:** Resources exported to CSV/JSON; run simulations headless with godot --headless --script for CI.

## Symptoms

- each balance patch introduces a new dominant option
- nobody can say why an item costs what it costs
- playtests spend hours finding math problems a sheet would catch in seconds
- the spreadsheet and the game disagree on a weapon's damage
- win rates for one class swing wildly between patches

## Mistakes to avoid

Spreadsheet numbers drifting from the game data because they are copied by hand. Simulations whose bots play so badly that win rates say nothing about real players. Balancing everything to exactly equal, which removes interesting choices. Trusting averages and missing combos or edge cases that break the game. Using only the model and skipping playtests, so the math is right but the game feels bad. Ignoring telemetry once the game is live.

## In VR

Simulations cannot model VR body mechanics well: reach, arm fatigue, tracking limits and how hard it is to aim while moving differ from flatscreen, and also between Quest/standalone, PC VR and PSVR2 controllers. Use the model for the math, then check time-to-kill and accuracy assumptions with in-headset telemetry on each target platform.

## Sources

- [Game Balance](https://doi.org/10.1201/9781315156422) (Ian Schreiber, Brenda Romero, 2021). The standard textbook on game balance, with chapters on spreadsheets, cost curves, simulation and analytics.
- [Level 8: Metrics and Statistics](https://gamebalanceconcepts.wordpress.com/2010/08/25/level-8-metrics-and-statistics/) (Ian Schreiber, 2010). Using data from play and statistics to check balance.
- [Level 3: Transitive Mechanics and Cost Curves](https://gamebalanceconcepts.wordpress.com/2010/07/21/level-3-transitive-mechanics-and-cost-curves/) (Ian Schreiber, 2010). How to build and use a cost curve in a spreadsheet.
- [Evaluating Competitive Game Balance with Restricted Play](https://doi.org/10.1609/aiide.v8i1.12513) (Alexander Jaffe, Alex Miller, Erik Andersen, Yun-En Liu, Anna Karlin, Zoran Popovic, 2012). Measuring balance by how well automated agents do when restricted to one strategy.
- [Demonstrating the Feasibility of Automatic Game Balancing](https://doi.org/10.1145/2908812.2908913) (Vanessa Volz, Günter Rudolph, Boris Naujoks, 2016). Evolutionary search plus simulated play to tune card decks toward balance goals.
- [Simulating Mechanics to Study Emergence in Games](https://doi.org/10.1609/aiide.v7i3.12477) (Joris Dormans, 2011). Machinations used to simulate and balance a game design before it was built.
- [Game Balance](https://www.routledge.com/Game-Balance/Schreiber-Romero/p/book/9781498799577) (Ian Schreiber, Brenda Romero, 2021, Chapters 12–14, Probability, Spreadsheets & Monte Carlo Simulation). Shows how to combine spreadsheet models and automated match simulations with human playtesting.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/balancing-with-simulation
