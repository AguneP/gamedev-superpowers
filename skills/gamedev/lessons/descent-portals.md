# Descent's six-axis portal engine

Also called: Descent, segment, portal rendering, cells and portals, screen window, six degrees of freedom.

Build the mine from six-sided rooms and you always know what is next door. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/descent-portals/

## Symptoms

- Rooms vanish when seen through two doorways
- The far end of a long tunnel is missing
- An object disappears as it crosses between rooms
- Indoor level draws rooms that are behind walls

## Use it when

Use connected convex cells for tight 3D spaces seen from any angle: tunnels, ship interiors, caves. It suits levels made from blocks in an editor, and games that also need to know which room each object is in.

## Not when

Do not use cells and portals for open terrain or scenes without narrow openings: the windows never shrink. Do not replace an engine's culling before a profile shows it is the problem.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Depth cap: how far you see and how much you walk
- Cell size: fewer large cells walk faster and cull less
- Window shape: rectangles are cheap and let through more than the true opening
- Level layout: bends shorten sight lines
- Draw order: far to near needs no depth buffer and repeats pixels
- Where the camera's cell comes from: a stale index draws the wrong world

## Targets and checks

Compare against a render with every cell drawn. Include a room seen through two openings at once, a loop of corridors, a view longer than the depth cap and a camera standing in a doorway.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

For a 3D interior built from convex cells, give each cell its faces and, per face, the index of the neighbor or none. To draw, put the camera's cell in a list with the full screen as its window. Walk the list breadth first: for each open face, skip it if all corners are behind the camera or outside the same edge of the window, project it, take its screen bounding box, intersect it with the cell's window and add the neighbor if anything remains. If a corner cannot be projected, pass the parent window through. If the neighbor is already listed and the new window sticks out of the old one, widen it and process that cell again. Cap depth and length and log when either cap is hit. Draw from the far end of the list, clipped to each window, with objects in their cells. Keep each object's cell index up to date by following the face it crossed, and search all cells only as a logged fallback.

- **Unity:** Use the built-in occlusion culling with OcclusionPortal on doors. Write your own cell walk only for a custom renderer, and draw the windows with Gizmos while you debug.
- **Unreal:** Hardware occlusion queries already hide covered rooms. A cell graph of your own is still useful for sound, AI and streaming.
- **Godot:** Turn on occlusion culling and bake an OccluderInstance3D. Track the room of each object with Area3D volumes if gameplay needs it.

## In VR

Traverse for both eyes and keep the union of the windows, or traverse once from a point behind them with a wider view.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [RENDER.C](https://github.com/videogamepreservation/descent/blob/master/MAIN/RENDER.C) (Parallax Software, 1995, build_segment_list and render_mine). The breadth-first walk, the windows, the merge and the back-to-front draw.
- [SEGMENT.H](https://github.com/videogamepreservation/descent/blob/master/MAIN/SEGMENT.H) (Parallax Software, 1995, side and segment structures). Six sides, six neighbors and eight vertices per block.
- [GAMESEG.C](https://github.com/videogamepreservation/descent/blob/master/MAIN/GAMESEG.C) (Parallax Software, 1995, get_seg_masks, trace_segs and find_point_seg). How the game finds which segment a point is in by crossing sides.
- [Descent (video game)](https://en.wikipedia.org/wiki/Descent_(video_game)) (Wikipedia contributors, Development). Release dates and why levels are built from deformable cubes.
- [Inside Quake: Visible-Surface Determination](https://valvedev.info/archives/abrash/chap64.html) (Michael Abrash, 1997, Portals). Where portal clipping sat among the options id weighed for Quake.
