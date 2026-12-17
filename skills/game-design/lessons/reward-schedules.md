# Reward schedules and drops

Also called: variable ratio schedule, fixed ratio schedule, operant conditioning, Skinner box, intermittent reinforcement, daily rewards, login rewards, compulsion loop, variable rewards, reward timing, reinforcement schedule.

A reward schedule is the rule that decides when a player gets something: every time, every Nth time, or at random. Fixed schedules are predictable; players pause after each reward and push hard just before the next. Variable schedules, where each attempt has some chance, produce steady, persistent play, which is why random loot is so compelling. Pure randomness also produces long dry streaks that feel unfair, so most games add a pity timer (bad-luck protection): the chance rises with every miss and resets on a hit, or a guaranteed drop arrives after N tries. Variable rewards bought with real money (loot boxes) behave like gambling for some players and are regulated in several countries. Use the same tools to make play feel generous, not to extract spending.

**Read first** [Schedules of reinforcement](https://doi.org/10.1037/10627-000) by C. B. Ferster, B. F. Skinner. The original catalog of fixed/variable ratio and interval schedules and the response patterns each one produces.

## When to use it

Loot, crafting materials, rare enemy spawns, critical hits, daily rewards and any repeated action with a chance of success. Prefer fixed, visible progress (XP bars, shard counters) for things players must get to finish the game.

## When not to use it

Don't use random drops for items the player must have to finish the game; use a fixed or visible progress counter. Skip pity timers on cosmetic or throwaway drops, and in a very short game players will see everything anyway. Do not add randomized rewards sold for real money without asking: they are regulated in several countries and need published odds. In an online game roll on the server, not the client.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Give each drop table a base chance p and a pity rule: after each miss add p·0.5 to the chance (capped at 1) and guarantee the drop after ceil(2.5/p) misses, reset on a hit; key the RNG per player and table so it cannot be rerolled by reloading, show progress toward the guarantee in the UI, and never sell randomized rewards for real money without published odds.

- **Unity:** Drop tables as ScriptableObjects; System.Random or Unity.Mathematics.Random seeded per player and table; persist pity counters with your save system.
- **Unreal:** Loot tables in DataTables (row = item, weight); FRandomStream seeded per table; pity counters on the PlayerState or SaveGame object.
- **Godot:** Drop tables as Resources with exported weights; RandomNumberGenerator with a stored seed/state per table; counters saved in ConfigFile or a save Resource.

## Symptoms

- players stop after getting the rare item and never return
- forum threads about 200-kill dry streaks
- players save-scum chests
- engagement spikes only right before a guaranteed reward
- complaints that drops feel rigged

## Mistakes to avoid

Pure random drops for a required item, so some players grind ten times longer than others. Rerollable RNG (save-scum) that makes the system a reload loop. Hidden odds. Stacking many low-probability gates in a row. Making the reward itself tiny so the schedule does all the work.

## Check that it worked

Run a Monte Carlo test with 1,000,000 simulated players: the measured drop rate must match the design, and the longest miss streak must never exceed the guarantee, ceil(2.5/p). For p = 0.05 pure random leaves about 7.7% of players with nothing after 50 tries (0.95^50); with pity that must be 0%. Add a test that saving and reloading, or reloading mid-roll, cannot change the next result. Log the pity counter and show it in the UI.

## In VR

Rewards in VR are physical: picking up and inspecting a drop takes seconds and arm movement, so fewer, more tangible rewards with strong haptic and audio confirmation work better than showers of small pickups.

## Sources

- [Schedules of reinforcement](https://doi.org/10.1037/10627-000) (C. B. Ferster, B. F. Skinner, 1957). The original catalog of fixed/variable ratio and interval schedules and the response patterns each one produces.
- [A neural substrate of prediction and reward](https://doi.org/10.1126/science.275.5306.1593) (Wolfram Schultz, Peter Dayan, P. Read Montague, 1997). Dopamine neurons fire to unexpected rewards, shift to the cue once a reward is predicted, and dip when a predicted reward is missing.
- [What is the role of dopamine in reward: hedonic impact, reward learning, or incentive salience?](https://doi.org/10.1016/S0165-0173(98)00019-8) (Kent C. Berridge, Terry E. Robinson, 1998). Argues dopamine signals 'wanting' (incentive salience) rather than pleasure: the useful correction to 'dopamine hit' talk.
- [Video game loot boxes are linked to problem gambling: Results of a large-scale survey](https://doi.org/10.1371/journal.pone.0206767) (David Zendle, Paul Cairns, 2018). Survey of 7,422 gamers: loot-box spending correlated with problem-gambling severity. Read before shipping paid random rewards.
- [Video game loot boxes are psychologically akin to gambling](https://doi.org/10.1038/s41562-018-0360-1) (Aaron Drummond, James D. Sauer, 2018). Checks loot boxes in 22 games against the psychological criteria for gambling.
- [The Art of Game Design: A Book of Lenses, 3rd ed.](https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses-Third-Edition/Schell/p/book/9781138632059) (Jesse Schell, 2019, Ch. 12 The Player's Mind Is Driven by the Player's Motivation; Ch. 14 Game Mechanics Must Be in Balance). Intrinsic vs. extrinsic motivation and how rewards should be paced.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/reward-schedules

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
