# Navigation mesh generation

Also called: navmesh, navigation mesh, Recast, Detour, funnel algorithm, string pulling, NavMeshSurface, RecastNavMesh, off-mesh link, agent radius.

Turn level geometry into convex walkable polygons, then path and string-pull through them. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/navmesh-generation/

## Symptoms

- agents walk in zigzags
- large enemies get stuck in doorways
- ai walks into walls or clips corners
- navmesh does not go through a door
- pathfinding is slow on a big map
- rebuilding the navmesh causes a hitch

## Use it when

Use a navmesh for any 3D game with walking agents and for 2D games with irregular, non-tile spaces. Use a grid when the world already is a grid (tactics, RTS on tiles) or changes every frame everywhere. Use a flow field when hundreds of agents share one goal. Add off-mesh links for jumps, ladders and doors, and a separate mesh per agent size class (human, large creature, vehicle).

## Do not use it when

Do not build a navmesh for a tile-based game where the grid is the world; A* on the grid is simpler. Do not use per-agent pathfinding for hundreds of agents to one goal; use a flow field.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Use the engine's navmesh (Recast-based) rather than writing one. Configure: cell size = agent radius / 2 to / 3, cell height = cell size / 2, agent radius, height, max climb, max slope. Build per-tile (tile size 32-128 cells) so dynamic changes rebuild only affected tiles. Query: A* over polygons then funnel/string-pull through portals; path following steers toward the next corner and replans when off-mesh. Separate navmeshes or agent types per radius class. Debug view: polygons, the polygon corridor, portals and the string-pulled path with corner count.

- **Unity:** AI Navigation package: NavMeshSurface (bake per surface, agent type with radius, height, step height and max slope), NavMeshObstacle with carving for dynamic changes, NavMeshLink for jumps. NavMesh.CalculatePath returns the string-pulled corners.
- **Unreal:** RecastNavMesh actor settings (Cell Size, Agent Radius, Agent Max Slope) with Runtime Generation set to Dynamic for tile rebuilds; NavLinkProxy for jumps; supported agent types in Project Settings > Navigation System. Press P in the editor to see the mesh.
- **Godot:** NavigationRegion3D bakes a NavigationMesh (cell_size, agent_radius, agent_max_slope); NavigationAgent3D follows paths; NavigationLink3D for jumps; NavigationServer3D can bake at runtime on a thread.

## Traps

Building with a cell size larger than the agent radius, so doorways close or the mesh leaks through thin walls. One navmesh for all agent sizes, so big creatures plan through gaps they cannot fit. Walking polygon centers instead of string pulling, so agents zigzag. Rebuilding the whole mesh when one door opens; use tiles and obstacles (carving). Forgetting off-mesh links, so agents cannot use ladders or jumps that the player uses all the time.

## Check that it worked

Show the navmesh and check every doorway the player can pass has a polygon for each agent size. Log path query times (target: well under 1 ms) and count path corners. Write automated tests that path between pairs of points that must be connected. Measure tile rebuild time when a door opens.

## In VR

In VR, AI companions that walk next to the player need smooth, natural paths; use string pulling plus path smoothing and keep the agent radius slightly larger so they do not brush past the player's body.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Recast & Detour](https://github.com/recastnavigation/recastnavigation) (Mikko Mononen and contributors, 2009). The open-source navmesh builder and path query library used directly or as the base in Unity, Unreal and Godot. The build steps in the README map to every engine's settings.
- [Simple Stupid Funnel Algorithm](http://digestingduck.blogspot.com/2010/03/simple-stupid-funnel-algorithm.html) (Mikko Mononen, 2010). The short string-pulling algorithm used by Detour, with pictures of the funnel tightening and code.
- [Fixing Pathfinding Once and For All](http://www.ai-blog.net/archives/000152.html) (Paul Tozour, 2008). Why waypoint graphs fail and navmeshes do not, illustrated with shipped-game bugs.
