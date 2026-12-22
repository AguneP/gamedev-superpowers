# Value chains in game economies

Also called: value chain, economy design, faucet and drain, sources and sinks, motivation anchor, crafting economy, meaningless resources, content treadmill, currency design, taut economy.

A stick is worth what it lets the player do next. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/value-chains/

## Symptoms

- players ask what the point is
- players ignore crafting materials
- the inventory fills with useless items
- players only farm one activity and skip the rest
- gathering is boring
- rewards stop mattering after a few hours

## Use it when

Games with crafting, currencies or unlocks, above all progression and live games. Write the chains before the numbers. To run the numbers over time, use a flow diagram; to keep the money supply in check, use the sources and sinks lesson.

## Not when

Don't build a value chain for a game whose actions are their own reward, such as a short arcade or sandbox toy. Don't add currencies only to make the graph look complete: each one adds something to learn. Don't use the chain to prop up an action that feels bad to perform.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- anchor: why the whole chain matters
- next step: whether a resource is wanted at all
- source type and rate: scarcity or glut
- sink type and price: how strong the pull is
- storage caps: how long pooled stock removes the pull
- distinct outputs or caps per activity: whether both get played
- visibility of later steps: whether early actions make sense
- chain length: effort before the payoff
- the action itself: whether repeating it is pleasant

## Targets and checks

Run the graph check in CI: every resource has a source and a sink, and every chain reaches an anchor. From play logs, list per resource the stock held over time and spend rate, and per activity its share of play. Investigate stocks that only grow and activities nobody chooses. Ask testers why they are collecting something and compare with the chain.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Write every chain as text before changing numbers: action (inputs) -> outputs, down to a named player motivation. Flag resources with no consumer, actions whose output no chain uses, chains with no anchor and currencies with several interchangeable sources. Mark each source (capped, trickle, grind, investment, random) and sink (fixed, repeatable, exponential, competitive), and never let a source grow faster than the sinks it feeds. Keep sinks slightly ahead of sources. Where two activities should both matter, give them different outputs or caps. Show players what the next step or anchor is.

- **Unity:** Recipes and drops as ScriptableObjects, so a script can walk the graph and list dead ends; log each resource's gains and spends with Analytics custom events.
- **Unreal:** Recipes and rewards in Data Tables; export them to check the graph; record gains and spends by source and sink through the Analytics plugin.
- **Godot:** Recipes and drops as custom Resources; an editor script that walks them and reports unused outputs; log transactions to a file or your analytics.

## Traps

A resource with no next step. Anchors such as "numbers go up" that the audience does not want. A one-time sink fed by an endless source. Two activities paying the same currency, so one is never played. Hiding the far end of a chain from new players.

## In VR

Physical gathering costs more effort per unit than a button press, so long chains tire players sooner. Shorten chains or raise yields.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Value chains: A method for creating and balancing faucet-and-drain game economies](https://lostgarden.com/2021/12/12/value-chains/) (Daniel Cook, 2021, Chapters 1 to 3). The whole method: notation, the source and sink types, how to debug a broken chain and how several chains fit together.
- [The Designer's Notebook: Machinations, A New Way to Design Game Mechanics](https://www.gamedeveloper.com/design/the-designer-s-notebook-machinations-a-new-way-to-design-game-mechanics) (Ernest Adams, 2012). The diagram form of the same economy, for when you need to run it.
- [Engineering Emergence: Applied Theory for Game Design (PhD thesis, chapters on Machinations)](https://eprints.illc.uva.nl/id/document/11998) (Joris Dormans, 2012). A formal treatment of resources, converters and the feedback a chain leaves out.
- [Virtual Economies: Design and Analysis](https://doi.org/10.7551/mitpress/9525.001.0001) (Vili Lehdonvirta, Edward Castronova, 2014). Textbook on demand, money supply and market design in game economies.
- [Loops and Arcs](https://lostgarden.com/2012/04/30/loops-and-arcs/) (Daniel Cook, 2012). The difference between actions that can repeat and content that is used up, which sets how long a chain holds.
