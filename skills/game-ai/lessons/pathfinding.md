# A* pathfinding

Also called: A-star, A star, Dijkstra, NavMesh, navigation mesh, Recast and Detour, JPS, jump point search, NavMeshAgent, NavigationServer3D, AStarGrid2D, AI Navigation.

A* explores a map outward from the start, but it does not explore evenly. For each tile it adds the distance walked so far to a guess of the distance left, and it opens the lowest total first. The guess pulls the search toward the goal. Dijkstra, the top map in the demo, has no guess and spreads in all directions. Both find the shortest route as long as the guess is never too high.

**Read first** [Introduction to the A* Algorithm](https://www.redblobgames.com/pathfinding/a-star/introduction.html) by Amit Patel (Red Blob Games). Interactive build-up from BFS to Dijkstra to A*, with code. The best first read.

## When to use it

Use it for units that go to different places on a grid, a set of waypoints or a navigation mesh. When hundreds of units share one goal, a flow field is cheaper. On open ground with no walls, walk straight there. Most engines ship a navigation mesh, so use that first.

## When not to use it

Do not write A* when the engine has navigation (navmesh, AStarGrid2D, Detour): use that first. Do not search on open ground with no walls (walk straight), and do not run one search per unit when hundreds of units share a goal (use a flow field). Do not search every frame for unreachable goals or for every unit at once; cap searches per frame. Signs that you need your own: units on a tile map or waypoint graph with different goals and no engine navmesh.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Keep the tiles to visit in a priority queue ordered by cost so far plus estimate. Use Manhattan distance for four directions and octile distance for eight. Store where each tile was reached from, stop when the goal comes out of the queue, and walk back through those links. Limit the number of searches per frame.

- **Unity:** AI Navigation package (NavMeshSurface, NavMeshAgent, NavMesh.CalculatePath). Grid games: your own A* with a binary heap.
- **Unreal:** Recast/Detour NavMesh (UNavigationSystemV1::FindPathToLocationSynchronously or async); Mass for crowds.
- **Godot:** NavigationServer3D / NavigationAgent3D for meshes; AStarGrid2D for grids, with diagonal_mode and heuristics built in.

## Symptoms

- paths are slow to compute
- units take ugly zig-zag paths
- search explores the whole map

## Mistakes to avoid

Using an estimate that is too high, such as Manhattan distance on a map with diagonal moves, which can return a longer path. Letting units cut between two diagonal walls. Searching the whole map each time a goal is unreachable, every frame, for every unit. Following tile centers exactly, so units walk in zigzags; smooth the path first. Never recomputing when a door closes.

## Check that it worked

On 100 random grids compare your path length to a plain Dijkstra and assert they are equal, never longer. For an unreachable goal assert it returns 'no path' quickly, within a node cap and about 1 ms. On a 256 by 256 worst-case map print nodes expanded and ms per search, and assert it fits the budget or is sliced across frames. With 200 units assert searches per frame stay under the cap. Check a path does not cut between two diagonal walls and that closing a door triggers a repath.

## Variants

Graph search trades upfront precomputation and memory for faster routes across large maps or crowds.

- **Dijkstra's algorithm** (1959): Expand the lowest-cost frontier node first until the goal is reached; no directional guess. Cost: O(E log V). Good: guaranteed shortest path; finds distances to every reachable tile at once. Watch out: explores equally away from the goal, wasting work on single-target queries.
- **A* (A-star)** (1968, SRI): Order frontier by cost-so-far g(n) plus an admissible heuristic h(n) toward the goal. Cost: far fewer nodes than Dijkstra. Good: optimal shortest path with a fraction of explored cells; standard game default. Watch out: grid A* still creates jagged paths and slows down on huge open maps.
- **Jump Point Search (JPS)** (2011): Skip symmetric empty-space grid steps by jumping straight along corridors until a forced neighbor appears. Cost: 10–30× faster than grid A*. Good: exact same shortest path as A* on uniform-cost grids with tiny open lists. Watch out: uniform-cost grids only; breaks with weighted terrain like mud or roads.
- **NavMesh + Funnel smoothing** (2000s → (Recast/Detour)): Run A* on a coarse mesh of walkable convex polygons, then pull the path taut through portal edges. Cost: very low (hundreds vs millions of nodes). Good: smooth natural 3D routes across bridges, ramps and open rooms; modern 3D standard. Watch out: dynamic obstacles need local carving or tile rebuilds.
- **Flow fields (vector fields)** (2006 → (Supreme Commander 2)): Run one reverse Dijkstra from the goal and store a unit direction arrow in every cell for all agents to read. Cost: O(map) once, O(1) per agent. Good: scales to thousands of RTS or horde units sharing one destination. Watch out: memory grows with distinct goals; coarse around narrow doorways.

## In VR

Teleport locomotion can use the same NavMesh to validate targets, so players can't teleport into places the AI can't reach.

## Shipped games

- **F.E.A.R.**: A three-state FSM plus a goal-oriented action planner produced squad tactics that looked smart without hand-scripted transitions. [Three States and a Plan: The A.I. of F.E.A.R.](https://www.gamedevs.org/uploads/three-states-plan-ai-of-fear.pdf)
- **Hitman (2016)**: Routing sound through a graph of rooms and openings lets the player hear events from the right direction across big sandbox levels. [Sound Propagation in Hitman](https://www.gdcvault.com/play/1022774/Sound-Propagation-in-Hitman)
- **Left 4 Dead**: The AI Director estimates each survivor's emotional intensity and cycles build-up, peak, fade and relax, spawning enemies out of sight along the nav-mesh flow distance. [The AI Systems of Left 4 Dead](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf)

## Sources

- [Introduction to the A* Algorithm](https://www.redblobgames.com/pathfinding/a-star/introduction.html) (Amit Patel (Red Blob Games), 2014). Interactive build-up from BFS to Dijkstra to A*, with code. The best first read.
- [A Formal Basis for the Heuristic Determination of Minimum Cost Paths](https://doi.org/10.1109/TSSC.1968.300136) (Peter E. Hart, Nils J. Nilsson, Bertram Raphael, 1968). The original A* paper and the admissibility proof behind 'never overestimate'.
- [Heuristics (Amit's A* Pages)](http://theory.stanford.edu/~amitp/GameProgramming/Heuristics.html) (Amit Patel, 2024). Manhattan vs octile vs Euclidean, tie-breaking, and the speed vs optimality dial.
- [Online Graph Pruning for Pathfinding on Grid Maps (Jump Point Search)](https://ojs.aaai.org/index.php/AAAI/article/view/7994) (Daniel Harabor, Alban Grastien, 2011). An order of magnitude faster than A* on uniform-cost grids, with no preprocessing.
- [Game AI Pro: Collected Wisdom of Game AI Professionals](http://www.gameaipro.com/) (Steve Rabin (ed.), 2013, Ch. 17 Pathfinding Architecture Optimizations). Practical speedups for A* in shipped games.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/pathfinding

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
