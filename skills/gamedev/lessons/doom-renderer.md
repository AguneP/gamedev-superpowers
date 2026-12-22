# Inside the DOOM renderer

Also called: DOOM, sectors, subsectors, solidsegs, visplanes, colormaps, John Carmack.

Walk upstairs, freeze the view and rebuild it one wall segment at a time. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/doom-renderer/

## Symptoms

- Build a Doom-style 2.5D renderer
- The room behind the stairs goes black
- The picture smears where a wall is missing
- Ceiling leaks through a doorway
- Hidden walls still cost fill time

## Use it when

Project ordered wall segments when a level camera looks through connected spaces with horizontal floors and ceilings.

## Not when

Use ordinary meshes and depth testing for arbitrary stacked spaces, overhangs and free camera rotation.

## Targets and checks

Cross every stair in both directions. Compare fully stepped and uninterrupted frames. Assert that solid ranges stay ordered and disjoint and each completed pixel is covered exactly once.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Build the tree once, offline: pick a wall line, split the segs it crosses and repeat on both sides until every leaf is convex. Prefer lines that split few segs and leave the two sides about equal. Each frame, walk the tree from the root. Visit the child on the eye's side first, then the other one, and skip that one when its bounding box projects only onto solid columns. Project the two ends of every seg that faces the eye to a half-open column range [x1, x2), rounding shared ends the same way, and subtract the sorted list of solid ranges. What is left falls into one of three cases. A wall with nothing behind it draws its full height and joins the solid list. An opening draws the strip above and the strip below, sets top = max(top, ceiling row) and bottom = min(bottom, floor row) in those columns, and stays out of the solid list. An opening whose floor meets its ceiling, such as a shut door, counts as a wall. Stop when one range covers the screen. Then draw floors and ceilings. Group their pixels by height, texture and light, end a span at every gap, and use one depth per row: focal * (eye height - plane height) / (row - horizon). Draw sprites last, from far to near, clipped by the segs in front of them. Darken by distance with a lookup table. Show the current leaf, the current seg and the solid ranges in a debug overlay.

- **Unity:** Write columns and floor runs to a CPU pixel array and upload once per frame to a point-filtered Texture2D.
- **Unreal:** Use a transient texture for the color buffer. Draw the BSP and exposed column intervals in a separate debug overlay.
- **Godot:** Update one ImageTexture from an Image and draw the leaf outlines with a Node2D.

## In VR

Present this fixed-horizon renderer on a virtual screen. It cannot track arbitrary head pitch and roll.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Doom Engine source code review](https://fabiensanglard.net/doomIphone/doomClassicRenderer.php) (Fabien Sanglard, 2010, From designer screen to player screen, and the big picture of runtime). Follows the first level from the editor through the tree to the screen, with pictures and videos of every pass.
- [DOOM Open Source Release](https://github.com/id-Software/DOOM) (id Software, John Carmack’s README and GPL license). Carmack discusses the renderer in the 1997 release notes. The repository separates source code from game data.
- [r_bsp.c](https://raw.githubusercontent.com/id-Software/DOOM/master/linuxdoom-1.10/r_bsp.c) (id Software, R_RenderBSPNode and R_ClipSolidWallSegment). Follow the viewer-side child and the screen ranges already covered by solid walls.
- [r_segs.c](https://raw.githubusercontent.com/id-Software/DOOM/master/linuxdoom-1.10/r_segs.c) (id Software, R_RenderSegLoop). Trace upper and lower wall strips and updates to the ceiling and floor clips.
- [r_plane.c](https://raw.githubusercontent.com/id-Software/DOOM/master/linuxdoom-1.10/r_plane.c) (id Software, R_FindPlane, R_CheckPlane and R_MakeSpans). Shows plane grouping, overlap handling and the conversion to horizontal spans.
- [DOOM source: r_main.c](https://raw.githubusercontent.com/id-Software/DOOM/master/linuxdoom-1.10/r_main.c) (id Software, 1997, R_InitLightTables and R_ExecuteSetViewSize). Shows light tables indexed by distance or scale.
- [Game Engine Black Book: DOOM](https://fabiensanglard.net/gebbdoom/) (Fabien Sanglard, 2018, Software renderer). Reconstructs a frame and dates the original release.
- [Classic Game Postmortem - DOOM](https://www.gdcvault.com/play/1014627/ClassicGame-Postmortem) (Tom Hall and John Romero, 2011, GDC 2011). The original developers recall designing the game around its evolving capabilities.

Shipped games:

- **DOOM (1993)**: DOOM walks a BSP tree built offline, so walls come out in front-to-back order. Each wall column it draws is marked as solid, so walls behind it are skipped with no depth buffer. Floors and ceilings are filled afterward from visplanes, and too many of them crashes the game (128 max). [Doom Engine source code review](https://fabiensanglard.net/doomIphone/doomClassicRenderer.php)
- **DOOM (1993)**: Tom Hall and John Romero revisit how a level designer could make a place feel larger and less predictable by using height changes and different lighting across connected spaces. [Classic Game Postmortem - DOOM](https://www.gdcvault.com/play/1014627/ClassicGame-Postmortem)
