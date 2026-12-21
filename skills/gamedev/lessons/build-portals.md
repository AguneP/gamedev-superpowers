# Build and the view through a door

Also called: Build engine, Duke Nukem 3D, Ken Silverman, wall bunches, nextsector.

A room can be connected to yours and still be impossible to see. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/build-portals/

## Symptoms

- Rendering rooms hidden around corners
- A linked room disappears at a door edge

## Use it when

Clip sightlines at openings when solid room boundaries and narrow doors hide large parts of the level.

## Not when

Skip portal graphs in open terrain or rooms whose walls can disappear without updating connectivity.

## Targets and checks

Sweep the camera past two offset doors. Compare the visible pixels to an unculled render. Test revisiting one room through a wider second window and shutting a door completely.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Propagate the intersection of the incoming angular interval and each projected opening through a chain of convex rooms. Reject empty windows. Count candidates against unfiltered connectivity. In a general graph, revisit a room only for newly exposed portions of the window.

- **Unity:** Store openings in room-local coordinates and debug the clipped window with Gizmos.
- **Unreal:** Draw the clipped portal polygon with debug lines before filtering room submissions.
- **Godot:** Display the clipped cone with a Node2D draw callback and compare against the full level.

## In VR

Union the eyes’ visibility or traverse separately. A door visible in either eye must survive.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Ken Silverman’s Build Engine Source Code Page](https://advsys.net/ken/buildsrc/default.htm) (Ken Silverman, Ken-Build and source release notes). The author dates the sector engine and provides the original source archive.
- [engine.c](https://raw.githubusercontent.com/icculus/buildengine/main/engine.c) (Ken Silverman and Build port contributors, scansector, bunchfront and drawalls). Follow sector links, ordering and remaining vertical coverage.
- [Duke Nukem 3D: Build Engine Internals](https://fabiensanglard.net/duke3d/build_engine_internals.php) (Fabien Sanglard, The portal system). Diagrams how the renderer groups projected wall chains and decides what to draw next.
- [Duke Nukem 3D Code Review](https://fabiensanglard.net/duke3d/) (Fabien Sanglard, Overview). Connects the 1996 game with its engine module.
