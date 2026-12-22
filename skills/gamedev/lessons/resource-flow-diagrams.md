# Resource flow diagrams (Machinations)

Also called: Machinations, resource flow, economy diagram, source, pool, drain, converter, feedback connection, economy simulation, Joris Dormans.

Draw the economy, then run the drawing. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/resource-flow-diagrams/

## Symptoms

- the economy breaks after a few hours of play
- players hoard a currency with nothing to spend it on
- late-game resources grow without bound
- progress stalls with no way to earn

## Use it when

Use it when an economy has several resources that feed each other (crafting, base building, idle games, strategy), when balance problems appear only after hours of play, or before adding a new currency. A spreadsheet is enough for a single linear cost curve.

## Not when

Do not trust the diagram's numbers for live tuning without telemetry; use it for shapes and trends. Do not model rare one-off rewards as steady flows.

## Targets and checks

Run the model for the full intended play length and plot every pool. Confirm no unintended exponential growth (fit the curve), no permanent stall, and that the time to each milestone matches the design. After playtests, overlay telemetry on the model curves.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Model the economy as a graph of sources, pools, converters and drains with rates, and add every feedback edge where a pool's level changes a rate. Run it as a discrete-time simulation (fixed step, for example 1 s) for the target play length and plot each pool. Check the shape against design goals: no pool grows without bound unless intended, no stall where the player cannot progress. Tune rates and feedback strength in the model before changing the game, then compare with playtest telemetry.

- **Unity:** Write the economy model as plain C# with no engine dependencies so it can run in edit-mode tests and in the game.
- **Unreal:** Keep economy rules in a plain C++ or data-driven module that a commandlet or automation test can step without a world.
- **Godot:** Keep the economy model in a plain GDScript or C# class that a headless run (godot --headless) can simulate.

## Traps

Modeling flows as constant rates and missing the feedback edges that make them grow. Running the model for minutes when players play for weeks. Treating the simulated player as perfectly efficient. Never comparing the model with real telemetry after launch.

## In VR

Same as flat games.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Engineering Emergence: Applied Theory for Game Design (PhD thesis, chapters on Machinations)](https://eprints.illc.uva.nl/id/document/11998) (Joris Dormans, 2012). Dormans' thesis defines the Machinations notation (pools, sources, drains, converters, gates, feedback) and analyzes real game economies with it.
- [The Designer's Notebook: Machinations, A New Way to Design Game Mechanics](https://www.gamedeveloper.com/design/the-designer-s-notebook-machinations-a-new-way-to-design-game-mechanics) (Ernest Adams, 2012). Introduces the diagrams with pictures, one node at a time: pools, connections, sources and drains, until a small economy runs.
- [Machinations documentation](https://docs.machinations.io/) (Machinations, 2024). Documentation of the current Machinations tool, with the node types and how to run diagrams.
- [Value chains: A method for creating and balancing faucet-and-drain game economies](https://lostgarden.com/2021/12/12/value-chains/) (Daniel Cook, 2021). Value chains: a practical method for mapping and balancing faucet-and-drain economies step by step.
- [Game Balance](https://www.routledge.com/Game-Balance/Schreiber-Romero/p/book/9781498799577) (Ian Schreiber, Brenda Romero, 2021, Chapter 6, Economic Systems). The kinds of resources and flows that a diagram like this has to hold.
