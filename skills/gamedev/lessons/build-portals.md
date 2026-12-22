# Build and the view through a door

Also called: Build engine, Duke Nukem 3D, Ken Silverman, wall bunches, nextsector.

A room can be connected to yours and still be impossible to see. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/build-portals/

## Symptoms

- Rooms behind walls still cost draw calls
- Indoor level is slow although I only see one room
- A room disappears at the edge of a doorway
- The next room flickers when I walk through the door

## Use it when

Clip sightlines at openings when solid room boundaries and narrow doors hide large parts of the level.

## Not when

Use the engine's own occlusion culling first, and write a portal traversal only for a renderer of your own or where a profile shows that culling is not enough. Skip portal graphs in open terrain or rooms whose walls can disappear without updating connectivity.

## Targets and checks

Sweep the camera past two offset doors. Compare the visible pixels to an unculled render. Test revisiting one room through a wider second window and shutting a door completely.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Store rooms as convex polygons with a list of openings, each naming the room behind it. Start in the camera's room with the full field of view as the window. For every opening that faces the eye, clip it against the near plane, project its two ends to angles and intersect that interval with the window. Skip the opening when nothing is left. Otherwise draw the room behind it, clipped to the narrower window, and repeat from there. When the eye is closer to an opening than the near plane, pass the window through unchanged, or the next room blinks as the player walks through the door. Remember which intervals each room has already covered and enter it again only for the part that is new. A second door can then add its slice, and a loop of rooms still ends. In 3D, use the opening's screen rectangle as the window: it lets a little too much through and never hides a visible room. Give a shut door an empty window. Show the window as an overlay and count the rooms drawn against the rooms reachable.

- **Unity:** Mark walls as occluder static, bake occlusion culling, put an OcclusionPortal on each door and set its open property when the door moves. For portal code of your own, draw the clipped window with Gizmos.
- **Unreal:** Hardware occlusion queries hide covered rooms by default and work with moving doors. Add Precomputed Visibility Volumes on mobile and low-end hardware. For portal code of your own, draw the clipped polygon with DrawDebugLine.
- **Godot:** Turn on occlusion culling in the project settings and bake an OccluderInstance3D. Keep a door's occluder separate from the door, hide it when the door starts to open and show it again when the door is shut. For portal code of your own, draw the clipped cone with _draw.

## In VR

Union the eyes’ visibility or traverse separately. A door visible in either eye must survive.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Duke Nukem 3D: Build Engine Internals](https://fabiensanglard.net/duke3d/build_engine_internals.php) (Fabien Sanglard, The portal system). Diagrams how the renderer groups projected wall chains and decides what to draw next.
- [Ken Silverman’s Build Engine Source Code Page](https://advsys.net/ken/buildsrc/default.htm) (Ken Silverman, Ken-Build and source release notes). The author dates the sector engine and provides the original source archive.
- [engine.c](https://raw.githubusercontent.com/icculus/buildengine/main/engine.c) (Ken Silverman and Build port contributors, scansector, bunchfront and drawalls). Follow sector links, ordering and remaining vertical coverage.
- [Duke Nukem 3D Code Review](https://fabiensanglard.net/duke3d/) (Fabien Sanglard, Overview). Connects the 1996 game with its engine module.
