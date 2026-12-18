# A Wolfenstein-style raycaster

*3D corridors from a 2D grid, one ray per screen column* · intermediate · a weekend

A raycaster is the shortest road from a flat map to a first-person view. You write the projection yourself and see why walls bend near the screen edge, why the 1992 hardware could do it and how depth sorting works with one array.

**You end up with:** A textured first-person maze with floor, ceiling and depth-correct sprites that runs at 60 fps at 640x400 in a browser.

**Build first:** [game-loop-arcade](game-loop-arcade.md)

## 1. Map, player and a top-down debug view

Create a 24x24 grid map, a player with position and direction, movement with wall collision and a 2D debug view that draws the map and the player.

**Check:** You can walk along every wall of the test map without entering a wall, and rotate 360 degrees returning to the same direction vector within 1e-6.

**Lessons:** [Debug drawing and in-game tools](../../game-tools/lessons/debug-visualization.md), [Hitbox and hurtbox](../../game-collision/lessons/hitbox-hurtbox.md)

- [Raycasting (Lode's Computer Graphics Tutorial)](https://lodev.org/cgtutor/raycasting.html) (Lode Vandevenne, 2004). The map format and player setup used by the rest of the tutorial.

## 2. Cast a ray per column with a grid walk

For each screen column, build a ray from the camera and the camera plane and step it through the grid cell by cell (the DDA method) until it hits a wall. Draw the rays on your debug view.

**Check:** In a square room with the camera at the center, the four wall hit distances along the axes are equal (within 1e-6). Every ray in the debug view ends on a wall cell, none inside one.

**Lessons:** [Raycasting](../../game-collision/lessons/raycasting.md), [Wolfenstein 3D and the grid maze](../../game-classic-engines/lessons/raycast-rendering.md)

- [Raycasting (Lode's Computer Graphics Tutorial)](https://lodev.org/cgtutor/raycasting.html) (Lode Vandevenne, 2004). The grid walk in detail with a diagram of the step variables.
- [Super Fast Ray Casting in Tiled Worlds using DDA](https://www.youtube.com/watch?v=NbSee-XM7WA) (javidx9 (OneLoneCoder), 2021). A video build of the same algorithm that shows each ray step by step.

## 3. Turn distance into wall height

Use the distance perpendicular to the camera plane, not the length of the ray, and draw a vertical strip of height proportional to its inverse. Shade one wall side darker.

**Check:** A straight wall seen face-on has a perfectly straight top edge: every column's height is within 1 px of the next. Switching to the ray length makes it bow, which shows the fisheye error you removed.

**Lessons:** [Wolfenstein 3D and the grid maze](../../game-classic-engines/lessons/raycast-rendering.md)

- [Raycasting (Lode's Computer Graphics Tutorial)](https://lodev.org/cgtutor/raycasting.html) (Lode Vandevenne, 2004). Explains the perpendicular distance and why it removes the fisheye effect.
- [Ray-Casting Tutorial](https://permadi.com/1996/05/ray-casting-tutorial-table-of-contents/) (F. Permadi, 1996). Derives the projection with trigonometry for comparison.

## 4. Texture the walls

Compute where along the wall the ray hit, pick a texture column from it and sample the texture for each pixel in the strip. Use a different texture per wall type.

**Check:** A 64x64 test texture with an arrow reads correctly (not mirrored) on all four wall orientations. A wall seen from close up shows no gaps between texture columns.

**Lessons:** [Texture filtering](../../game-textures/lessons/texture-filtering.md), [Integer pixel scaling](../../game-art-2d/lessons/pixel-scaling.md)

- [Raycasting (Lode's Computer Graphics Tutorial)](https://lodev.org/cgtutor/raycasting.html) (Lode Vandevenne, 2004). Texture coordinate calculation and the mirroring fix for two of the wall sides.

## 5. Draw floor, ceiling and sprites with a depth array

Fill the floor and ceiling by casting per row. Store the wall distance for each column in an array. Draw sprites as billboards sorted far to near and skip every column where the wall is nearer.

**Check:** A sprite behind a pillar is hidden in exactly the columns where the wall distance is less than the sprite distance and visible in the others. Sprites do not flicker order when you walk around them.

**Lessons:** [Billboarding](../../game-rendering/lessons/billboarding.md), [Z-fighting](../../game-rendering/lessons/z-fighting.md)

- [Raycasting II: Floor and Ceiling](https://lodev.org/cgtutor/raycasting2.html) (Lode Vandevenne, 2004). Casts the floor and ceiling per row.
- [Raycasting III: Sprites](https://lodev.org/cgtutor/raycasting3.html) (Lode Vandevenne, 2004). Sprite projection and sorting with a one-dimensional depth buffer.

## 6. Make it fast and compare it with the original

Write pixels to one typed array, avoid allocations in the loop and measure. Then read how the original game did the same work with fixed-point math and compare.

**Check:** At 640x400 the frame takes under 8 ms at the 95th percentile on your machine over 60 s. You can explain in two sentences one thing the 1992 version did differently from yours.

**Lessons:** [Fixed-point math](../../gameplay-systems/lessons/fixed-point-math.md), [Profiling and instrumentation](../../game-performance/lessons/profiling-instrumentation.md), [Frame budget](../../game-loop/lessons/frame-budget.md)

- [Game Engine Black Book: Wolfenstein 3D](https://fabiensanglard.net/gebbwolf3d/) (Fabien Sanglard, 2018). A detailed study of how Wolfenstein 3D rendered and what limits shaped it.

## Go further

- Add doors that slide open and block rays while closed.
- Add a minimap that shows only the cells the player has seen.
- Port the renderer to run at 320x200 with a 256-color palette and a fixed-point DDA.
- Add enemies that use a flow field for movement.

Background for people: https://gamedevsuperpowers.com/build/wolfenstein-raycaster/
