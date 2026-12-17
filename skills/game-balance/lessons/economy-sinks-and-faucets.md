# Economy sinks and faucets

Also called: game economy, virtual economy, inflation, currency sink, money sink, faucet and drain, resource sinks, gold inflation, economy balance, currency flow, hyperinflation in games.

A game economy is a set of flows. Faucets create resources (enemy drops, quest rewards, daily login gold). Sinks destroy them (repair costs, consumables, crafting fees, taxes, upgrades). Converters turn one resource into another, and stocks are what players hold. If faucets outpace sinks, players pile up currency, prices in player markets rise (inflation) and rewards stop feeling rewarding. If sinks outpace faucets, players feel squeezed and grind. In multiplayer games with trading, the totals across all players matter; Castronova's early study of EverQuest and later work on EVE Online and other MMOs show these economies behave like real ones. A good design maps every source and sink, estimates flows per player-hour, and keeps the long-run net close to what progression needs.

**Read first** [Value chains: A method for creating and balancing faucet-and-drain game economies](https://lostgarden.com/2021/12/12/value-chains/) by Daniel Cook. A practical method to map resources from source to drain and tie each to a player need.

## When to use it

Any game with currencies, crafting materials, trading, shops or upgrade costs: RPGs, MMOs, survival, base builders, live-service and free-to-play games. Even a single-player game benefits from a source/sink map to avoid late-game currency that has nothing to buy.

## When not to use it

Don't build a full faucet and sink model with telemetry and live tuning for a short single-player game with one currency and fixed prices. A table of total earnable currency against total purchasable cost is enough. In a game with no trading, a growing stockpile usually means there is nothing to buy, so add things worth buying rather than punishing sinks like repair fees or taxes. Skip the inflation maths unless players trade with each other or the game runs for months.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Model the economy as a graph of resources with faucets, sinks, converters and stocks. For each faucet and sink, estimate the expected rate per player-hour at each stage of progression and log the real rates in telemetry (gold in, gold out, by source and sink). Target a small positive net that matches the cost curve of the next upgrade. Prefer sinks that players choose (upgrades, cosmetics, convenience) over punishing ones. Review the money supply per active player weekly in live games, and add sinks before raising faucets.

- **Unity:** Keep currencies, prices and drop rates in ScriptableObjects or remote config; log faucet/sink events through your analytics service with the source as a parameter.
- **Unreal:** Store prices and rewards in Data Tables/Curve Tables; track currency as a GAS attribute or a save-game struct; send telemetry events through the Analytics plugin.
- **Godot:** Economy numbers in Resources or JSON; an autoload Economy node that is the only place currency changes, so every faucet and sink can be logged in one spot.

## Symptoms

- late-game players have millions of gold and nothing to spend it on
- player market prices keep rising patch after patch
- new players cannot afford anything in trading hubs
- rewards stop motivating because the currency is worthless
- players hoard consumables instead of using them

## Mistakes to avoid

Adding new faucets (events, rewards) without matching sinks. Sinks that only bite new players, while rich veterans are untouched. Fixed sinks that become trivial as income scales (a 100-gold repair when players earn 10,000 per hour). Trading that lets bots convert time into currency and flood the market. Balancing with averages only, ignoring the top 1% who hold most of the money. Removing currency abruptly, which players experience as theft.

## Check that it worked

Route every gain and loss of currency through one function and log source, amount and running balance. Simulate 1, 5 and 20 hours of play with a script or bot and plot the balance: the median should stay within one to three upgrade costs of the next purchase and should not climb forever. Add a conservation check: total earned minus total spent must equal the balance. In a multiplayer game, report money supply per active player per day and the share held by the top 1% of players.

## In VR

VR sessions are often shorter and more physical than flatscreen ones, on Quest/standalone, PC VR and PSVR2 alike, so tune faucets per session rather than per long grind, and avoid sinks that require lots of menu shopping in a headset; diegetic sinks (repairing a weapon at a bench, paying a hand-held toll) fit better.

## Shipped games

- **Dome Keeper**: Compare the benefit of digging deeper with the time needed to return before the next wave. The same resources fund upgrades that change the cost of future trips. [Dome Keeper — game overview](https://godotengine.org/showcase/dome-keeper/)

## Sources

- [Value chains: A method for creating and balancing faucet-and-drain game economies](https://lostgarden.com/2021/12/12/value-chains/) (Daniel Cook, 2021). A practical method to map resources from source to drain and tie each to a player need.
- [Virtual Worlds: A First-Hand Account of Market and Society on the Cyberian Frontier](https://doi.org/10.2139/ssrn.294828) (Edward Castronova, 2001). Early economic study of EverQuest showing virtual economies follow real economic behavior. Crossref lists 2002 for the SSRN record.
- [Virtual Economies: Design and Analysis](https://doi.org/10.7551/mitpress/9525.001.0001) (Vili Lehdonvirta, Edward Castronova, 2014). Textbook on designing virtual economies: money supply, sinks, inflation and market design.
- [Simulating Mechanics to Study Emergence in Games](https://doi.org/10.1609/aiide.v7i3.12477) (Joris Dormans, 2011). Machinations diagrams: sources, drains, pools and converters, simulated before the game is built.
- [Game Balance](https://doi.org/10.1201/9781315156422) (Ian Schreiber, Brenda Romero, 2021). Chapters on economic systems, resource flows and cost curves in a full balance textbook.
- [Machinations documentation](https://docs.machinations.io/) (Machinations, 2024). Tool for modeling and simulating faucet, pool and drain economies visually.
- [Game Balance](https://www.routledge.com/Game-Balance/Schreiber-Romero/p/book/9781498799577) (Ian Schreiber, Brenda Romero, 2021, Chapter 16, Economies, Faucets & Sinks). Detailed models of currency inflation, proportional sinks and late-game gold absorption.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/economy-sinks-and-faucets

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
