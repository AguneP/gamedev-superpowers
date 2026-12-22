# Mission and space grammars

Also called: graph grammar, mission and space, cyclic dungeon generation, graph rewriting, lock and key, shape grammar, Ludoscope, Unexplored, Joris Dormans, quest graph.

Write the quest as a graph first, then grow rooms to fit it. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/mission-space-grammars/

## Symptoms

- the dungeon is just random rooms with no sense of progress
- a key spawns behind the door it opens
- players can skip most of the level through a shortcut
- every generated level is a corridor with dead ends
- the boss room is next to the start

## Use it when

Use it when a level needs intent: locks and keys, shortcuts, teaching a tool before testing it, a climax. It suits action-adventures and roguelikes where players should feel a designed route on a new map each time. It pays off once you have several kinds of obstacle to combine. For a few handmade dungeons, draw the mission graph on paper and build by hand. When all you need is connected rooms, a tree or a carver is far less work. When rooms are already authored, a guaranteed path through templates gets much of the safety with no grammar.

## Not when

Do not build a grammar for levels without locks, order or branching, or for a game with only one kind of obstacle. Do not rewrite an existing generator that players like: add the mission as a layer that places keys and gates on its rooms. Do not expect the grammar to make an encounter fun; it arranges content someone has to author.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Rule set and weights: what kinds of structure appear
- Starting shape (line, loop, hub): pacing and backtracking
- Size target and recursion limit: length and depth of the level
- Order of resolution: whether theme and difficulty stay consistent
- Embedding method and grid: how often a layout fails and how rooms feel
- Room templates per node type: the look, separate from the structure
- Obstacle and key variety: how repetitive the same graph feels

## Shipping bar

What a shipped version does that a first working version leaves out: Unexplored grows each floor by graph rewriting on a fixed grid, starting from a loop with one of 24 cycle types, keeps lock and key links through every later rule, leaves obstacles abstract until themes and enemy pools are chosen, and only then expands the graph into tiles in several passes.

Signs of the first-try version, to look for in a render or a run:
- Every level is a tree with keys at the ends of dead ends
- The same three rooms in the same order on every seed
- A lock whose key was placed by a separate random pass

Measured cost: About 5,000 authored find-and-replace rules in each of the game's two generators.

From [Dungeon Generation in Unexplored](https://www.boristhebrave.com/2021/04/10/dungeon-generation-in-unexplored/).

## Targets and checks

Generate 10,000 seeds: assert each mission graph is solvable by collecting keys in order, each key is linked to one lock and reachable without passing it, and the finished map passes the same test with the player's real moves. Assert no connection in the map is missing from the graph, since that would be a shortcut. Report retries and fallbacks per 1,000 seeds, generation time at the 99th percentile, the share of seeds that use each rule, and the spread of route length. A rule used under 1% of the time is dead or mis-weighted. Runnable recipes: [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Keep two data models. Mission: a directed graph of typed task nodes (start, goal, obstacle, lock, key, reward, boss) with an explicit link from every key to its lock. Space: rooms and connections on a grid, each room recording the mission node it came from. Write rewrite rules as data (pattern, replacement, weight, limits) and apply them with a seeded generator until a size target, with an attempt cap; resolve abstract nodes into concrete content last. Start from a loop between entrance and goal if the level should offer two routes or a way back. Validate the graph by simulating a player who collects keys, then embed it so that connections exist only where the graph has edges, and validate the finished map again with the game's movement. Retry with a new seed on failure and keep a hand-made fallback. Add a viewer that prints the graph after each rule with the rule's name.

- **Unity:** No built-in graph grammar. Author rules as ScriptableObject assets, generate the graph in plain C#, then place room prefabs or paint a Tilemap from it, with System.Random seeded per level.
- **Unreal:** No built-in mission grammar. Store rules in Data Assets, generate in C++ or Blueprint with an FRandomStream, then load room levels or spawn modules from the result. The PCG framework can dress rooms after the layout is fixed.
- **Godot:** No built-in grammar. Define rules as custom Resource classes, generate with a seeded RandomNumberGenerator, then instance room scenes or fill TileMapLayer cells.

## Traps

Generating the map first and hiding keys in it afterwards, which loses the order of events. Rules that move a lock without its key, so store the pair as a link that every rule keeps. Allowing the layout step to add a corridor between two rooms the mission keeps apart, which skips half the level. Unbounded recursion, so one seed in a thousand never stops growing. Assuming any graph fits a grid: a node with five neighbors has nowhere to go on a square tiling. Only trees of rooms, so every dead end is a walk back. Testing by looking at pictures rather than solving thousands of seeds.

## In VR

Loops and shortcuts cut backtracking, which matters more when walking is tiring. Check room sizes at headset scale, since a grid cell that reads well on a monitor can feel cramped.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Adventures in Level Design: Generating Missions and Spaces for Action Adventure Games](https://www.pcgworkshop.com/archive/dormans2010adventures.pdf) (Joris Dormans, 2010). The idea with its rules: graph grammars for the mission, shape grammars for the space and how one drives the other.
- [Dungeon Generation in Unexplored](https://www.boristhebrave.com/2021/04/10/dungeon-generation-in-unexplored/) (Boris the Brave, 2021). The shipped generator step by step: the grid, the cycles, key links, late resolution and the number of rules.
- [Unexplored's Secret: 'Cyclic Dungeon Generation'](https://www.gamedeveloper.com/design/unexplored-s-secret-cyclic-dungeon-generation-) (Tommy Thompson, 2021). Why loops make better levels than trees, and the many shapes a lock and key can take.
- [Generating Missions and Spaces for Adaptable Play Experiences](https://doi.org/10.1109/TCIAIG.2011.2149523) (Joris Dormans, Sander Bakkes, 2011). The journal version, which also adapts the generated level to a model of the player.
- [Practical Procedural Generation for Everyone](https://www.youtube.com/watch?v=WumyfLEa6bU) (Kate Compton, 2017, 12:18). Grammars among the other basic generators, with replacement grammars for dungeons from about 12:18.
