# Potentially visible sets (PVS)

Also called: PVS, precomputed visibility, Precomputed Visibility Volumes, visibility cells, Quake vis, portal flooding, Teller and Sequin, baked visibility, visibility sets, Occlusion Areas, offline visibility.

A potentially visible set lists, for each region of a level, every other region that might be visible from anywhere inside it. It is computed offline: split the level into cells or BSP leaves, find the openings (portals) between them, and test whether a line of sight can pass through a chain of portals (Teller & Séquin 1991). At runtime the engine finds the camera's cell and draws only the cells in its list; the lookup is one bit test per cell. Quake stored the PVS as a run-length compressed bit vector per leaf; Source compiles it with VVIS into visleaves and clusters; Unity's baked occlusion culling divides the scene into cells and stores visibility between them; Unreal has Precomputed Visibility Volumes. The set is conservative (it may include things that are actually hidden) and static: it knows nothing about doors, moving walls or anything placed after the bake. Runtime occlusion culling (hardware queries, Hi-Z, software rasterised occluders) handles dynamic scenes but costs GPU or CPU time every frame; many engines use both.

**Read first** [Visibility preprocessing for interactive walkthroughs](https://doi.org/10.1145/127719.122725) by Seth J. Teller, Carlo H. Séquin. Splits a building model into cells joined by portals and works out offline which cells can ever see which; the basis of PVS in Quake-era engines.

## When to use it

Indoor or occluder-heavy static levels where the CPU or GPU cannot afford runtime occlusion queries: mobile, standalone VR, older consoles, corridor shooters. Skip it for open worlds, procedural or destructible levels, and scenes where most occluders move.

## When not to use it

Don't bake a PVS for open worlds, procedural or destructible levels, or levels with moving walls, and don't bother when the engine's runtime occlusion already keeps frame time in budget. Desktop and console targets with GPU occlusion culling rarely need it; it matters for mobile, standalone VR and old hardware. First measure how much hidden geometry you actually draw. Never use a PVS as exact line of sight for gameplay.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Add baked PVS: divide static geometry into convex cells (or reuse BSP leaves), find portals between neighboring cells, and for each cell flood outward through portals, keeping a portal only if a separating-plane or sampled ray test shows a line of sight through the whole chain. Store one bit per (cell, cell), compressed per row. At runtime: find the camera cell, fetch its row, and cull objects whose cell bit is 0 before frustum culling. Make doors toggle portals at runtime, rebake automatically on level save, and add a debug view that tints visible cells.

- **Unity:** Window > Rendering > Occlusion Culling: mark static occluders and occludees, bake, and check the visualization. Use Occlusion Areas to limit where the camera can be. In Unity 6 URP, GPU occlusion culling handles dynamic content (enable the GPU Resident Drawer, which needs Forward+, then GPU Occlusion in the Universal Renderer); HDRP exposes a similar option.
- **Unreal:** Place Precomputed Visibility Volumes over playable space and build lighting; mainly worth it on low-end targets. Desktop and console rely on runtime occlusion queries by default.
- **Godot:** No baked PVS in Godot 4; it uses OccluderInstance3D occluders rasterised on the CPU with Embree at runtime. Godot 3.x had a Rooms and Portals system that filled a similar role.

## Symptoms

- the frame cost barely drops when walking into a small closed room
- objects pop in at doorways or around corners
- everything vanishes when the camera leaves the playable area
- bake times grow to hours on large levels
- a newly added wall does not hide anything until the next bake

## Mistakes to avoid

Letting the bake 'see' through tiny gaps and holes in level geometry, so whole areas stay visible. Cells that are too small, which blows up bake time and memory, or too big, which makes the set useless. Forgetting the camera can be in no cell (noclip, cutscenes, spectator) and drawing nothing. Treating the PVS as exact and using it for gameplay line of sight. Not rebaking after moving walls, so geometry pops in late.

## Check that it worked

Log draw calls and triangle counts at 20 fixed camera positions with the PVS on and off: they should drop clearly at indoor positions and stay about the same in open spots. At each position compare a render with culling on against one with culling off; any object present only in the unculled image is a leak. Put the camera outside every cell (noclip, cutscene) and check it falls back to drawing everything. Record bake time and data size and compare them with your budget.

## In VR

A baked PVS is one of the cheapest culling tools on standalone headsets like Quest, where runtime GPU queries cost frame time you do not have. Bake with the head height range and room-scale walking area in mind, and query with the point between the eyes, not one eye, so both eyes cull the same objects. On PC VR and PSVR2 it still saves CPU draw-call time.

## Sources

- [Visibility preprocessing for interactive walkthroughs](https://doi.org/10.1145/127719.122725) (Seth J. Teller, Carlo H. Séquin, 1991). Splits a building model into cells joined by portals and works out offline which cells can ever see which; the basis of PVS in Quake-era engines.
- [Graphics Programming Black Book, Ch. 64: Quake's Visible-Surface Determination](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-64.md) (Michael Abrash, 1997). Why Quake moved from runtime clipping to a precomputed potentially visible set per BSP leaf, and the dead ends on the way there.
- [Quake Source Code Review: rendition](https://fabiensanglard.net/quakeSource/quakeSourceRendition.php) (Fabien Sanglard, 2009). Shows the PVS as a per-leaf bit vector, and why it is run-length compressed to fit 1996 PC memory.
- [PVS](https://developer.valvesoftware.com/wiki/PVS) (Valve, 2026). Defines the PVS in Source as a pre-compiled, approximate list of visleaves that might be visible from a location, with the console commands to inspect it.
- [Occlusion culling](https://docs.unity3d.com/6000.0/Documentation/Manual/OcclusionCulling.html) (Unity Technologies, 2024). Unity's baked occlusion culling: the scene is divided into cells, visibility between cells is baked, and cameras query it at runtime; also points to GPU occlusion culling in URP and HDRP.
- [Precomputed Visibility Volumes in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/precomputed-visibility-volumes-in-unreal-engine) (Epic Games, 2025). Unreal's precomputed visibility: volumes that cull actors by camera position using data built with the lighting bake.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/potentially-visible-sets

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
