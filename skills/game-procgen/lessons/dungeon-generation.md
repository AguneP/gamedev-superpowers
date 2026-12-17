# Dungeon and level generation

Also called: procedural dungeon, roguelike level generation, cellular automata caves, drunkard's walk, BSP dungeon, room and corridor, procedural levels, random level generator, Spelunky level generation, flood fill, PCG, procedural content generation.

A dungeon generator works in two steps: carve space, then check it. There are four common ways to carve. BSP splits the map in half again and again, puts a room in each small piece and joins neighbors with corridors, which gives tidy rectangles. Cellular automata fill the map with random walls, then repeatedly make a cell a wall if five or more of its nine cells (itself included) are walls, which gives caves. A drunkard walk sends a digger wandering at random, which gives winding tunnels. A graph-first method, used by Spelunky and by Joris Dormans in Unexplored, designs the route first (start, key, lock, exit, shortcuts) and builds rooms to match. Dormans's cyclic version builds loops, so the player has two ways to a goal and a reason to backtrack. The trap with the carving methods is that nothing guarantees the level can be finished: a cave can split into islands and a room can seal off the exit. So the check is part of the algorithm. Flood-fill from the start, confirm the exit is reachable, then repair the map or throw it away. Start with a 60 by 40 grid.

**Read first** [Spelunky Generator Lessons](https://tinysubversions.com/spelunkyGen/) by Darius Kazemi. A working copy of Spelunky that shows how a 4 by 4 grid of rooms gets a guaranteed solution path first, and the rest of the rooms second.

## When to use it

Use it when hand-made levels would cost too much or when replayability is the promise: roguelikes, arena maps, loot runs. Pick the method by the shape you want: BSP for rooms and corridors, cellular automata for caves, a drunkard walk for rough tunnels, and a graph or grammar first when the level needs a story with keys, locks and shortcuts. Do not use pure random carving when the game depends on pacing or puzzles, because random shapes carry no intent and have no difficulty curve. With only five or six levels, build them by hand. To get a hand-made feel on random layouts, stitch authored room templates along a guaranteed path, as Spelunky does.

## When not to use it

Do not use a random carver when the level must teach, pace difficulty or deliver a puzzle with keys, locks and bosses: random shapes carry no intent. Build the mission graph first (start, key, lock, exit, optional loops) and fit rooms to it, or stitch hand-authored rooms along a guaranteed path as Spelunky does. For a short game with a handful of levels, hand-made maps cost less than a generator plus its validators, and they play better. Never ship any carver without a reachability check.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Generate a 60 by 40 grid of floor and wall cells from a seed. Implement three carvers: BSP (split until leaves are about 10 by 8, put a room at 70% of each leaf, join sibling rooms with an L-shaped corridor), cellular automata (45% random walls, then 4 smoothing passes with the 5-wall rule) and a drunkard walk (stop at 40% floor). After carving, run a breadth-first flood fill from the start cell and keep the largest region. Put the exit at the cell with the longest path from the start. If the region is under 35% of the grid or the path is under 30 steps, retry, up to 20 attempts. Debug view: unreachable floor in red, the start-to-exit path highlighted, and the floor percentage and region count printed.

- **Unity:** Keep the grid in a plain int[,] or NativeArray<byte> and carve there. Write it to a Tilemap with SetTilesBlock, with a RuleTile for the borders. Run the flood fill on your array, not on tiles read back from the Tilemap. Use Unity.Mathematics.Random(seed) per level. If enemies need to walk it, build the navigation surface after carving (AI Navigation package, NavMeshSurface.BuildNavMesh).
- **Unreal:** Generate on a grid in C++ with FRandomStream, then spawn room meshes as Instanced Static Mesh instances, or feed the grid into the PCG Framework. For AI set Project Settings > Navigation Mesh > Runtime Generation to Dynamic, so the navmesh rebuilds after spawning. Your grid flood fill stays the authority on reachability.
- **Godot:** Use TileMapLayer (Godot 4.3+; TileMap is deprecated) with set_cell, and keep your own array for the flood fill. AStarGrid2D gives a ready reachability check: get_id_path returns an empty array when there is no route. Use set_cells_terrain_connect to draw borders after carving, and RandomNumberGenerator with a seed per level.

## Symptoms

- generated levels have unreachable rooms or an exit that is walled off
- caves split into disconnected islands
- generated levels feel random and have no pacing
- levels are all dead ends with no loops or shortcuts
- roguelike levels need to be generated but must always be finishable

## Mistakes to avoid

Checking connectivity once and then adding doors, locks or props that change the walls; check again after every step that changes walls. Flood-filling with eight neighbors when the player cannot squeeze through a diagonal gap; use the same moves as the player. Running cellular automata once at a high wall density and shipping the islands; keep the largest region and tune the density near 45%. Placing a key behind the door it opens; simulate a playthrough that collects keys in order. Retrying forever when a seed is hard, which hangs the frame; cap the attempts, generate off the main thread and fall back to a hand-made level. Sharing one global random stream, so the same seed gives a different level once other code calls random; give each level its own generator.

## Check that it worked

Generate 1000 seeds and flood-fill each from the start. Assert that every floor cell you keep and the exit are reachable, and log the failure rate: target 0 after repair, and under 10% of attempts rejected before repair. Print the start-to-exit path length and its minimum, median and maximum over all seeds (target: no seed below the minimum you chose, for example 30 steps). If the game has keys and locks, simulate a playthrough that picks up keys and opens locks, and assert it reaches the exit on every seed. Add a debug overlay that colors unreachable floor red.

## Variants

Ways to lay out a level, from the oldest carvers to graph-first design.

- **BSP rooms** (classic): Split the map in halves again and again, put a room in each leaf, join sibling rooms with corridors. Cost: Cheap, linear in the number of rooms. Good: Tidy rooms; connected by construction when every pair of siblings is joined. Watch out: Looks like a grid; no loops unless you add them.
- **Cellular automata caves** (classic): Fill with about 45% random walls, then smooth with a neighbor-count rule. Cost: Cheap; a few passes over the grid. Good: Organic cave shapes in a few lines. Watch out: Can leave disconnected islands.
- **Drunkard walk** (classic): A digger takes random steps and clears each cell it visits until enough floor exists. Cost: Cheap, but needs many steps. Good: Winding tunnels; always one connected region. Watch out: Uneven density; can wander into a corner.
- **Guaranteed path plus room templates** (2008): Walk a path through a grid of rooms from top to bottom first, then fill the rest with authored room templates. Cost: Needs a library of hand-made rooms. Good: Always finishable and still hand-made in feel. Watch out: A fixed room grid limits the shapes.
- **Cyclic graph grammar** (2017): Build a mission graph out of loops with rewrite rules, then turn each node into a room. Cost: Needs a rule set and a tool to author it. Good: Keys, locks and shortcuts by design; levels have pacing. Watch out: Real design work up front.

## In VR

Room-scale play needs corridors wide enough for the player body plus a controller swing, so check minimum width in the same pass as connectivity. Sharp bends and cramped caves are also uncomfortable with smooth locomotion.

## Sources

- [Spelunky Generator Lessons](https://tinysubversions.com/spelunkyGen/) (Darius Kazemi, 2013). A working copy of Spelunky that shows how a 4 by 4 grid of rooms gets a guaranteed solution path first, and the rest of the rooms second.
- [Dungeon Generation in Unexplored](https://www.boristhebrave.com/2021/04/10/dungeon-generation-in-unexplored/) (Boris the Brave, 2021). How the graph rewriting rules of Unexplored build lock-and-key dungeons, with the rule examples.
- [Unexplored's Secret: 'Cyclic Dungeon Generation'](https://www.gamedeveloper.com/design/unexplored-s-secret-cyclic-dungeon-generation-) (Tommy Thompson, 2021). A readable account of Joris Dormans's cycles: why loops make better levels than trees and how the locked-door pattern is built.
- [Generating Missions and Spaces for Adaptable Play Experiences](https://doi.org/10.1109/TCIAIG.2011.2149523) (Joris Dormans, Sander Bakkes, 2011). The research behind cyclic generation: a mission graph first, then a space built to fit it.
- [Rooms and Mazes: A Procedural Dungeon Generator](https://journal.stuffwithstuff.com/2014/12/21/rooms-and-mazes/) (Bob Nystrom, 2014). Places rooms, grows mazes around them and then connects regions on purpose, with a connectivity step you can copy.
- [Basic BSP Dungeon generation](https://www.roguebasin.com/index.php/Basic_BSP_Dungeon_generation) (RogueBasin). The binary space partition method step by step, with the choice of split and the way rooms get joined.
- [Cellular Automata Method for Generating Random Cave-Like Levels](https://www.roguebasin.com/index.php/Cellular_Automata_Method_for_Generating_Random_Cave-Like_Levels) (RogueBasin). The 4-5 rule for caves, and a section on the isolated cave problem with flood fill as the fix.
- [Random Walk Cave Generation](https://www.roguebasin.com/index.php?title=Random_Walk_Cave_Generation) (RogueBasin, 2014). The drunkard walk: how long to walk and how to stop, and what the shapes look like.
- [Procedural Content Generation in Games, Ch. 3 Constructive generation methods for dungeons and levels](https://pcgbook.com/) (Noor Shaker, Antonios Liapis, Julian Togelius, Ricardo Lopes, Rafael Bidarra, 2016). A free textbook chapter that compares the carving methods and shows how to combine them.
- [Spelunky](https://bossfightbooks.com/products/spelunky-by-derek-yu) (Derek Yu, 2016, the chapters on prototyping and procedural room design). Derek Yu on how room templates, a guaranteed path and systemic traps made the levels both readable and surprising.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/dungeon-generation

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
