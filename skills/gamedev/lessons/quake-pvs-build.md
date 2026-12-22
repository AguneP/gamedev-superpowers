# Building Quake's PVS

Also called: PVS, qbsp, vis, BSP leaf, portal flow, leak, Quake.

Two tools turn a pile of brushes into a list of what each room might see. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/quake-pvs-build/

## Symptoms

- The visibility bake takes hours
- Frame rate drops in one room that can see the whole level
- The bake reports a leak
- Walls disappear at one spot after baking
- A level compiles but everything is always drawn

## Use it when

Build one when a level is static, made of enclosed spaces, and the target cannot afford to work out occlusion every frame. The build time is paid on your machines, the lookup on the player's.

## Not when

Do not write a PVS compiler when the engine's occlusion culling meets the budget, or for levels built at run time, destructible walls or open landscapes.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Cell size: fewer, larger cells bake faster and cull less
- Detail geometry kept out of the splitting: fewer cells and openings
- Sight lines in the level design: bends and doors shorten them
- Clipping effort: more tests give tighter rows and longer bakes
- Sealing: an unsealed level blocks the bake
- Compression: table size against lookup work

## Targets and checks

From many random points in each cell, cast rays in all directions and confirm every cell hit is in that cell's row. Compare bits against the fast rough set, which must contain them. Track row density and bake time per level.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

When a project needs its own visibility bake, build it in stages that can each be checked. First split static level geometry into convex cells and record every opening as a polygon with the cells on both sides. Flood from outside; if the flood reaches a gameplay entity, stop and output the path of openings it took. Then, for each opening, make a cheap set of what lies in front of it, and refine by walking opening to opening, clipping the far one against planes built from the edges of the earlier two, and stopping when it is clipped away or nothing new can be found. Process openings with the smallest rough set first so later walks can reuse finished results. Store one bit row per cell, compress zero runs, and provide a fast mode that stops after the rough pass. At run time decompress the camera cell's row only when the camera changes cell, and treat a cell with no data as seeing everything.

- **Unity:** Use baked occlusion culling: mark static occluders and bake in the Occlusion Culling window. Add OcclusionPortal to doors.
- **Unreal:** Place Precomputed Visibility Volumes where the camera can go and rebuild lighting; check the result with the visualization of visibility cells.
- **Godot:** Godot has no baked PVS. Bake OccluderInstance3D occluders, which are tested at run time.

## In VR

The camera can be anywhere in the cell and the eyes are apart, so take the cell of both eyes and combine the rows if they differ.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [FLOW.C](https://github.com/id-Software/Quake-Tools/blob/master/qutils/VIS/FLOW.C) (id Software, 1996, RecursiveLeafFlow, ClipToSeperators and BasePortalVis). The heart of the bake: rough pass, then clipping through chains of portals.
- [VIS.C](https://github.com/id-Software/Quake-Tools/blob/master/qutils/VIS/VIS.C) (id Software, 1996, GetNextPortal, CompressRow and LeafFlow). Work order, the fast option, merging and compression.
- [QBSP.C](https://github.com/id-Software/Quake-Tools/blob/master/qutils/QBSP/QBSP.C) (id Software, 1996, ProcessEntity). The order of the two tree builds, portals, the outside fill and the portal file.
- [OUTSIDE.C](https://github.com/id-Software/Quake-Tools/blob/master/qutils/QBSP/OUTSIDE.C) (id Software, 1996, FillOutside). How a leak is found and traced.
- [model.c](https://github.com/id-Software/Quake/blob/master/WinQuake/model.c) (id Software, 1996, Mod_DecompressVis and Mod_LeafPVS). Reading a compressed row at run time.
- [sv_main.c](https://github.com/id-Software/Quake/blob/master/WinQuake/sv_main.c) (id Software, 1996, SV_FatPVS and SV_WriteEntitiesToClient). The server uses the same data to pick entities to send.
- [Inside Quake: Visible-Surface Determination](https://valvedev.info/archives/abrash/chap64.html) (Michael Abrash, 1997, Precalculating potential visibility). Why id chose a precomputed set, its size and its overdraw.

Shipped games:

- **Quake**: After many runtime approaches failed to keep frame time steady, Quake precomputed which BSP leaves can see each other (the PVS) and draws only those. [Quake's Visible-Surface Determination (Graphics Programming Black Book, Ch. 64)](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-64.md)
