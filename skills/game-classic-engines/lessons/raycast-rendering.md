# Wolfenstein 3D and the grid maze

Also called: Wolfenstein 3D, DDA algorithm, digital differential analyzer, ray casting engine, pseudo 3D, 2.5D, Doom-style raycaster, fisheye correction, grid raycasting, column rendering, Catacomb 3D, Lode Vandevenne tutorial.

Follow one screen column from the camera to the first brick it hits. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/raycast-rendering/

## Symptoms

- Walls bend outward at the screen edges
- Fisheye walls

## Use it when

Use a first-hit grid walk for a maze of full-height walls or a line-of-sight test on a tile map.

## Do not use it when

Use this first-hit column renderer for a level camera and opaque grid walls. Choose a renderer with vertical clipping for windows or stairs. Measure cost per column on the target hardware before choosing a resolution.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Form unnormalized camera-plane rays through column centers. Advance to the nearer grid crossing until the first solid cell. Sample a texture column from the fractional hit coordinate. Compare focal length divided by forward depth with focal length divided by ray length. Expose the visited cells.

- **Unity:** Write the DDA loop in C# into a Texture2D (SetPixels32 + Apply) or in a full-screen shader. Physics.Raycast is for gameplay queries.
- **Unreal:** Prototype in a post-process material, or fill a UTexture2D on the CPU. LineTraceByChannel is for gameplay queries.
- **Godot:** Fill an Image each frame and upload it with ImageTexture.update(), or write the loop in a canvas_item shader.

## Check that it worked

Face a perpendicular wall at depth d. Require a projected unit height of focalLength / d within one pixel. Switch to Euclidean distance and check for shorter outer columns. Log crossed cells as well as ray count.

## In VR

Column raycasting cannot look up or down correctly, so it breaks in a headset. VR needs a true perspective view per eye.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Game Engine Black Book: Wolfenstein 3D, 2nd ed.](https://fabiensanglard.net/gebbwolf3d/) (Fabien Sanglard, 2018, The software chapter, on the renderer). How id Software made raycasting fast on a 386 with fixed-point math.
- [WL_DR_A.ASM](https://raw.githubusercontent.com/id-Software/wolf3d/master/WOLFSRC/WL_DR_A.ASM) (id Software, AsmRefresh, vertentry and horizentry). Follow alternating grid intercepts and tile lookups in the original assembly.
- [WL_DRAW.C](https://raw.githubusercontent.com/id-Software/wolf3d/master/WOLFSRC/WL_DRAW.C) (id Software, CalcHeight and HitVertWall). Find the forward projection and the offset into the texture.
- [Game Engine Black Book: DOOM](https://fabiensanglard.net/gebbdoom/) (Fabien Sanglard, 2018, Software renderer). Places the 1993 move to sectors and wall segments in context.
- [Raycasting](https://lodev.org/cgtutor/raycasting.html) (Lode Vandevenne, DDA and perpendicular wall distance). Derives the camera-plane form used in the demo.
- [Wolfenstein 3D](https://store.steampowered.com/app/2270/Wolfenstein_3D/) (id Software, About This Game). Dates the original PC game to 1992.

Shipped games:

- **Wolfenstein 3D (1992)**: Wolf3D casts one ray per screen column across a flat tile grid, so walls are always the same height and at right angles. DOOM swapped this for BSP rendering to get varying heights, angled walls and lighting. [Game Engine Black Book: Wolfenstein 3D (2nd ed.)](https://fabiensanglard.net/gebbwolf3d/)
