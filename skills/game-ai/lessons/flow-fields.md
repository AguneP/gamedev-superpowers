# Flow fields

Also called: vector field pathfinding, Dijkstra map, integration field, RTS crowd pathfinding, Supreme Commander flowfield, crowd navigation, flowfield, many units pathfinding, cost field, swarm pathfinding, tower defense pathfinding, vector field.

When hundreds of units head for the same place, running A* for each one wastes time and makes them queue along the same narrow line. A flow field turns the problem around: run one search outward from the goal over the whole grid (a Dijkstra or breadth-first integration field), then store at each cell the direction to the cheapest neighbor. Every unit just reads the arrow under its feet, so the cost no longer grows with the number of units. Add local steering (separation, avoidance) on top so units do not overlap, and recompute only the sectors that change when a wall or door changes.

**Read first** [Crowd Pathfinding and Steering Using Flow Field Tiles](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter23_Crowd_Pathfinding_and_Steering_Using_Flow_Field_Tiles.pdf) by Elijah Emerson. The Supreme Commander 2 system: cost, integration and flow field tiles plus a portal graph, so thousands of units share one path solve.

## When to use it

RTS armies, zombie hordes, crowds and tower defense: many agents, few destinations. For a handful of units with different goals, plain A* per unit is simpler and cheaper.

## When not to use it

Don't use a flow field for a handful of units or when each unit has its own goal; A* or the engine's navmesh agents are simpler and cheaper. Under a few hundred agents sharing one goal, navmesh agents with avoidance are often fast enough, so measure first. A grid field also fits poorly in 3D flight or stacked multi-level spaces. Don't rebuild a large map's field every frame.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Use a flow field when many units share a goal: build a cost grid, compute an integration field with a Dijkstra or BFS from the goal, derive a direction per cell (pointing to the lowest-cost neighbor, with corner-cutting rules), and let each unit sample the direction with bilinear blending, combined with separation steering. Cache fields per goal, split large maps into sectors with a high-level portal graph, and update only dirty sectors.

- **Unity:** No built-in flow fields (NavMesh/NavMeshAgent solve per agent): build the grid with the C# Job System + Burst into a NativeArray and sample it from agents or ECS systems.
- **Unreal:** No built-in flow fields (Recast/Detour navmesh): compute a grid field yourself and drive agents with Mass Entity / Mass Crowd processors.
- **Godot:** No built-in flow fields: compute a Dijkstra/BFS integration field over a grid (TileMapLayer data or a PackedFloat32Array) and steer agents by sampling it; AStarGrid2D only solves single paths.

## Symptoms

- hundreds of units each running A* stall the frame
- units in a big group bunch up and get stuck on each other
- a crowd follows one line in single file
- pathfinding cost grows with unit count instead of with goal count
- units jitter at junctions between path segments

## Mistakes to avoid

Recomputing the whole field every frame. Units stacking on one cell because there is no separation steering. Diagonal moves that cut through wall corners. Using a flow field for one unit with a unique goal, where A* is cheaper. Rebuilding the whole map when one door opens instead of the affected sectors.

## Check that it worked

Benchmark 100, 1,000 and 5,000 units heading to one goal, with per-unit A* and with the field, and print milliseconds per frame for building the field and for steering. Field build time should depend on grid size, not unit count. Draw the arrows and cost values in a debug view and check every walkable cell points to a lower-cost neighbour and none cut across wall corners. Open and close a door and log how many cells are recomputed; only the affected sector should be. After 30 seconds, count units that are stuck on one cell or oscillating.

## In VR

Flow fields fit VR well because they keep the AI cost per frame low and steady, which matters at 72–120 Hz on Quest and PSVR2. Treat the player's play-space position as a moving goal and rebuild fields time-sliced across frames rather than all at once.

## Sources

- [Crowd Pathfinding and Steering Using Flow Field Tiles](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter23_Crowd_Pathfinding_and_Steering_Using_Flow_Field_Tiles.pdf) (Elijah Emerson, 2013, Chapter 23). The Supreme Commander 2 system: cost, integration and flow field tiles plus a portal graph, so thousands of units share one path solve.
- [Continuum crowds](https://doi.org/10.1145/1141911.1142008) (Adrien Treuille, Seth Cooper, Zoran Popović, 2006). The research that treats a crowd as a field: a dynamic potential field steers every agent toward its goal and around each other.
- [Flow Field Pathfinding for Tower Defense](https://www.redblobgames.com/pathfinding/tower-defense/) (Amit Patel, 2014). An interactive explanation of one breadth-first search from the goal turning into a direction for every tile.
- [Basic Flow Fields](https://howtorts.github.io/2014/01/04/basic-flow-fields.html) (How to RTS, 2014). A step-by-step Dijkstra grid, flow vectors and steering that combines with flocking, with runnable code.
- [Flow Field Pathfinding](https://leifnode.com/2013/12/flow-field-pathfinding/) (Leif Erkenbrach, 2013). Implements Emerson's cost, integration and flow pipeline and shows the integration field step by step.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/flow-fields

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
