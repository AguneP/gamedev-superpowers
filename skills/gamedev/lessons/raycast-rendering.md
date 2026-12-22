# Wolfenstein 3D and the grid maze

Also called: Wolfenstein 3D, DDA algorithm, digital differential analyzer, ray casting engine, pseudo 3D, 2.5D, Doom-style raycaster, fisheye correction, grid raycasting, column rendering, Catacomb 3D, Lode Vandevenne tutorial.

Follow one screen column from the camera to the first brick it hits. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/raycast-rendering/

## Symptoms

- My raycaster walls look curved
- Walls bend outward at the screen edges
- Fisheye walls in a Wolfenstein-style game
- The maze renderer slows down in long corridors

## Use it when

Use a first-hit grid walk for a maze of full-height walls or a line-of-sight test on a tile map.

## Not when

Use this first-hit column renderer for a level camera and opaque grid walls. Choose a renderer with vertical clipping for windows or stairs. Measure cost per column on the target hardware before choosing a resolution.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Distance used for the strip height: forward depth keeps a flat wall straight, ray length bends it
- Field of view: a project that draws walls as meshes has no such distance to fix. Its edges stretch by 1 / cos² of half the horizontal field of view, 1.4 times at 66 degrees and 2 times at 90
- Number of columns: sharper edges with the same curve
- Grid steps per ray: a long corridor costs more than a closet at the same resolution
- Texture sampling: the fraction of the hit coordinate along the wall, not the one across it

## Targets and checks

Face a perpendicular wall at depth d. Require a projected unit height of focalLength / d within one pixel in every column. Switch to Euclidean distance and check for shorter outer columns. Log crossed cells as well as ray count.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Cast one ray per screen column and draw one wall strip per ray. Take dir, the unit view direction, and plane, the vector at right angles to it with length tan(fov / 2), which is 0.65 for a 66 degree view. For column x, c = 2 * (x + 0.5) / width - 1 and ray = dir + plane * c. Leave the ray unnormalized. Walk the grid from the camera's cell: deltaX = |1 / ray.x| and deltaY = |1 / ray.y|, infinity when the component is zero, and sideX and sideY start as the ray distance to the first vertical and the first horizontal grid line. Each turn take the smaller of the two, step one cell in that direction and add its delta, until the cell is solid. Depth is sideX - deltaX if the last step was in x, else sideY - deltaY. That value is already the forward depth, so apply no further fisheye correction. Strip height = focal * wall height / depth, with focal = width / (2 * tan(fov / 2)), centered on the horizon. The fraction of the hit coordinate that runs along the wall picks the texture column. Darken the faces hit in y so corners read. Close the map with solid cells or stop after a maximum number of steps, and keep the player at least 0.2 cells from a wall so the depth never reaches zero. Keep the depth of every column and skip the sprite columns that lie behind it.

- **Unity:** Write the DDA loop in C# into a Texture2D (SetPixels32 + Apply) or in a full-screen shader. Physics.Raycast is for gameplay queries.
- **Unreal:** Prototype in a post-process material, or fill a UTexture2D on the CPU. LineTraceByChannel is for gameplay queries.
- **Godot:** Fill an Image each frame and upload it with ImageTexture.update(), or write the loop in a canvas_item shader.

## In VR

Column raycasting cannot look up or down correctly, so it breaks in a headset. VR needs a true perspective view per eye.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Raycasting](https://lodev.org/cgtutor/raycasting.html) (Lode Vandevenne, DDA and perpendicular wall distance). Derives the camera-plane form used in the demo.
- [WL_DR_A.ASM](https://raw.githubusercontent.com/id-Software/wolf3d/master/WOLFSRC/WL_DR_A.ASM) (id Software, AsmRefresh, vertentry and horizentry). Follow alternating grid intercepts and tile lookups in the original assembly.
- [WL_DRAW.C](https://raw.githubusercontent.com/id-Software/wolf3d/master/WOLFSRC/WL_DRAW.C) (id Software, CalcHeight and HitVertWall). Find the forward projection and the offset into the texture.
- [Game Engine Black Book: Wolfenstein 3D, 2nd ed.](https://fabiensanglard.net/gebbwolf3d/) (Fabien Sanglard, 2018, The software chapter, on the renderer). How id Software made raycasting fast on a 386 with fixed-point math.
- [Game Engine Black Book: DOOM](https://fabiensanglard.net/gebbdoom/) (Fabien Sanglard, 2018, Software renderer). Places the 1993 move to sectors and wall segments in context.
- [Wolfenstein 3D](https://store.steampowered.com/app/2270/Wolfenstein_3D/) (id Software, About This Game). Dates the original PC game to 1992.

Shipped games:

- **Wolfenstein 3D (1992)**: Wolf3D casts one ray per screen column across a flat tile grid, so walls are always the same height and at right angles. DOOM swapped this for BSP rendering to get varying heights, angled walls and lighting. [Game Engine Black Book: Wolfenstein 3D (2nd ed.)](https://fabiensanglard.net/gebbwolf3d/)
