# Flow fields

Also called: vector field pathfinding, Dijkstra map, integration field, RTS crowd pathfinding, Supreme Commander flowfield, crowd navigation, flowfield, many units pathfinding, cost field, swarm pathfinding, tower defense pathfinding, vector field.

One map of arrows, a thousand units. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/flow-fields/

## Symptoms

- hundreds of units each running A* stall the frame
- units in a big group bunch up and get stuck on each other
- a crowd follows one line in single file
- pathfinding cost grows with unit count instead of with goal count
- units jitter at junctions between path segments

## Use it when

RTS armies, zombie hordes, crowds and tower defense: many agents, few destinations. For a handful of units with different goals, plain A* per unit is simpler and cheaper.

## Not when

Don't use a flow field for a handful of units or when each unit has its own goal; A* or the engine's navmesh agents are simpler and cheaper. Under a few hundred agents sharing one goal, navmesh agents with avoidance are often fast enough, so measure first. A grid field also fits poorly in 3D flight or stacked multi-level spaces. Don't rebuild a large map's field every frame.

## Shipping bar

What a shipped version does that a first working version leaves out: Supreme Commander 2 splits the map into sectors of 10 by 10 grid squares joined by portals, runs A* over the portal graph and builds fields only for the sectors on the route: an 8-bit cost field (clear sectors share one), an integration field and an 8-bit flow field. A line-of-sight pass flags squares that can see the goal, where agents steer straight at it. Requests toward the same goal merge their portal routes so they share fields, and finished fields go into a cache.

Signs of the first-try version, to look for in a render or a run:
- Agents approach the goal along diamond-shaped paths instead of straight lines, because there is no line-of-sight pass
- One field covering the whole map is rebuilt for every order
- Each unit in a group order builds its own fields instead of sharing them

From [Crowd Pathfinding and Steering Using Flow Field Tiles](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter23_Crowd_Pathfinding_and_Steering_Using_Flow_Field_Tiles.pdf).

## Targets and checks

Benchmark 100, 1,000 and 5,000 units heading to one goal, with per-unit A* and with the field, and print milliseconds per frame for building the field and for steering. Field build time should depend on grid size, not unit count. Draw the arrows and cost values in a debug view and check every walkable cell points to a lower-cost neighbour and none cut across wall corners. Open and close a door and log how many cells are recomputed; only the affected sector should be. After 30 seconds, count units that are stuck on one cell or oscillating. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Use a flow field when many units share a goal: build a cost grid, compute an integration field with a Dijkstra or BFS from the goal, derive a direction per cell (pointing to the lowest-cost neighbor, with corner-cutting rules), and let each unit sample the direction with bilinear blending, combined with separation steering. Cache fields per goal, split large maps into sectors with a high-level portal graph, and update only dirty sectors.

- **Unity:** No built-in flow fields (NavMesh/NavMeshAgent solve per agent): build the grid with the C# Job System + Burst into a NativeArray and sample it from agents or ECS systems.
- **Unreal:** No built-in flow fields (Recast/Detour navmesh): compute a grid field yourself and drive agents with Mass Entity / Mass Crowd processors.
- **Godot:** No built-in flow fields: compute a Dijkstra/BFS integration field over a grid (TileMapLayer data or a PackedFloat32Array) and steer agents by sampling it; AStarGrid2D only solves single paths.

## Traps

Recomputing the whole field every frame. Units stacking on one cell because there is no separation steering. Diagonal moves that cut through wall corners. Using a flow field for one unit with a unique goal, where A* is cheaper. Rebuilding the whole map when one door opens instead of the affected sectors.

## In VR

Flow fields fit VR well because they keep the AI cost per frame low and steady, which matters at 72–120 Hz on Quest and PSVR2. Treat the player's play-space position as a moving goal and rebuild fields time-sliced across frames rather than all at once.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Crowd Pathfinding and Steering Using Flow Field Tiles](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter23_Crowd_Pathfinding_and_Steering_Using_Flow_Field_Tiles.pdf) (Elijah Emerson, 2013, Chapter 23). The Supreme Commander 2 system: cost, integration and flow field tiles plus a portal graph, so thousands of units share one path solve.
- [Continuum crowds](https://doi.org/10.1145/1141911.1142008) (Adrien Treuille, Seth Cooper, Zoran Popović, 2006). The research that treats a crowd as a field: a dynamic potential field steers every agent toward its goal and around each other.
- [Flow Field Pathfinding for Tower Defense](https://www.redblobgames.com/pathfinding/tower-defense/) (Amit Patel, 2014). An interactive explanation of one breadth-first search from the goal turning into a direction for every tile.
- [Basic Flow Fields](https://howtorts.github.io/2014/01/04/basic-flow-fields.html) (How to RTS, 2014). A step-by-step Dijkstra grid, flow vectors and steering that combines with flocking, with runnable code.
- [Flow Field Pathfinding](https://leifnode.com/2013/12/flow-field-pathfinding/) (Leif Erkenbrach, 2013). Implements Emerson's cost, integration and flow pipeline and shows the integration field step by step.
