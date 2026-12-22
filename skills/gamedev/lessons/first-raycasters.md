# Before Wolfenstein: Hovertank and Catacomb 3-D

Also called: Hovertank 3-D, Catacomb 3-D, wall follower, raycasting, column renderer, compiled scaler.

Cast two rays, then walk along the walls between them. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/first-raycasters/

## Symptoms

- A retro wall renderer skips a wall at some angles
- Walls vanish when the camera stands against a corner
- Sprites show through walls in a grid renderer
- A software maze renderer is too slow at higher resolution

## Use it when

Reach for a wall follower or a ray per column only in a renderer you write yourself for a grid map: a retro project, a tiny device, or a game that wants this exact look. In a general engine, build the maze as ordinary meshes.

## Not when

Do not write either method inside an engine that already draws the maze as meshes. Do not use a wall follower for maps with diagonal or moving geometry. Prefer a ray per column unless a measurement on the target says it is too slow.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Method of finding walls: work grows with walls in view or with screen columns
- View width: fewer columns is less work for any per-column step
- Wall texture: a solid color fills spans, a texture needs a source strip for every column
- Longest sight line: longer corridors cost more grid steps
- Sprite clipping: needs a depth per column

## Targets and checks

Render the same camera path with the follower and with a ray per column and count differing pixels, including positions right against corners, views down long corridors and every material change.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

For a grid-maze renderer of your own, pick one of two ways to find walls and say which. Ray per column: walk the grid from the eye for each column and keep the depth of each hit. Wall follower: cast a ray at each edge of the view, start at the left hit and walk along solid tile edges, turning at inner and outer corners, until the right hit; before adding each point, trace back to the eye and end the current wall if something nearer covers it. Emit a wall segment when the tile's material changes. Either way keep one depth value per column so that sprites can be clipped. Cap the wall list and, on overflow, fall back to a ray per column and log the camera position and angle. Keep the simpler ray-per-column version as a reference image to compare against.

- **Unity:** Build the grid as meshes and let the camera render them. For a software look, fill a Color32 array and upload it with Texture2D.SetPixels32 and Apply.
- **Unreal:** Build the maze from instanced static meshes. A hand-written wall renderer has no place in the normal pipeline; keep it to a texture you update yourself, shown in UMG.
- **Godot:** Use GridMap for the maze. For a software look, write an Image and update an ImageTexture with it.

## In VR

Do not show a column renderer in a headset: it assumes a level camera and walls that stand upright, and it cannot give a tilted head a correct view.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [HOVTRACE.C](https://github.com/FlatRockSoft/Hovertank3D/blob/master/HOVTRACE.C) (id Software, 1991, FollowWalls and BackTrace). The wall walk itself, with its corner cases and its overflow escape.
- [HOVDRAW.C](https://github.com/FlatRockSoft/Hovertank3D/blob/master/HOVDRAW.C) (id Software, 1991, NewScene, TraceRay, DrawWall and DrawWallList). Shows the two edge rays, the solid-color walls and the depth list for sprites.
- [C3_DRAW.C](https://github.com/FlatRockSoft/Catacomb3D/blob/master/C3_DRAW.C) (id Software, 1991, DrawVWall). The step that turns a wall between two corners into textured columns.
- [C3_SCALE.C](https://github.com/FlatRockSoft/Catacomb3D/blob/master/C3_SCALE.C) (id Software, 1991, BuildCompScale). Machine code generated ahead of time to stretch a texture strip to each height.
- [WL_DR_A.ASM](https://github.com/id-Software/wolf3d/blob/master/WOLFSRC/WL_DR_A.ASM) (id Software, 1992, pixxloop). The next step: a ray for every screen column.
- [Hovertank One](https://en.wikipedia.org/wiki/Hovertank_3D) (Wikipedia contributors, Development). Why the team chose walls only, and when the game shipped.
- [Catacomb 3-D](https://en.wikipedia.org/wiki/Catacomb_3-D) (Wikipedia contributors, Introduction). Release date, textures and the 2014 source release.
