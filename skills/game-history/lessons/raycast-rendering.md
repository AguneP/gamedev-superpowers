# Raycasting: 3D from a 2D map (1992)

Also called: Wolfenstein 3D, DDA algorithm, digital differential analyzer, ray casting engine, pseudo 3D, 2.5D, Doom-style raycaster, fisheye correction, grid raycasting, column rendering, Catacomb 3D, Lode Vandevenne tutorial.

Early-1990s PCs could not draw textured polygons fast enough. Wolfenstein 3D (1992) cast one ray per screen column across a 2D grid, found the first wall, and drew a vertical strip whose height was inversely proportional to the distance. The cost depended on screen width, not level size. Use the distance perpendicular to the camera plane rather than the ray length, or walls bulge at the screen edges. Turn off the correction in the demo to see that fisheye effect. Use the arrow keys to walk.

**Read first** [Raycasting](https://lodev.org/cgtutor/raycasting.html) by Lode Vandevenne. The standard tutorial: camera plane, DDA stepping and the fisheye correction, with code.

## When not to use it

Don't use column raycasting when you need slopes, floors at different heights, rooms above rooms, looking up and down, or VR; use the engine's 3D renderer. Don't write a software raycaster in an engine that already has 3D unless the point is a retro look or learning. A per-pixel CPU loop at 1080p is too slow, so render at a low resolution such as 320 x 200 or use a shader.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

For each screen column x, build a ray direction dir + plane × (2x / width − 1). Step through the grid with DDA until the ray enters a wall cell. Compute the perpendicular distance and draw a strip of height screenHeight / distance. Shade walls hit on the x side differently from walls hit on the y side.

- **Unity:** Write the DDA loop in C# into a Texture2D (SetPixels32 + Apply) or in a full-screen shader. Physics.Raycast is for gameplay queries.
- **Unreal:** Prototype in a post-process material, or fill a UTexture2D on the CPU. LineTraceByChannel is for gameplay queries.
- **Godot:** Fill an Image each frame and upload it with ImageTexture.update(), or write the loop in a canvas_item shader.

## Symptoms

- Walls bend outward at the screen edges
- Fisheye walls

## Mistakes to avoid

"Wolfenstein 3D was a true 3D engine." The map is flat: every wall has the same height, and floors and ceilings are solid colors. The renderer only finds one wall per column.

## Check that it worked

Put a wall at a known perpendicular distance d and assert the strip height equals screenHeight / d within 1 px. Face a flat wall head-on: with the correction on, all column heights must be equal within 1 px; with it off the center must differ visibly from the edges (a quick way to catch fisheye). Compare 10,000 random DDA ray results with a brute-force grid test, and log CPU time per frame at the chosen resolution (aim for under 2 ms).

## In VR

Column raycasting cannot look up or down correctly, so it breaks in a headset. VR needs a true perspective view per eye.

## Sources

- [Raycasting](https://lodev.org/cgtutor/raycasting.html) (Lode Vandevenne, 2004, The basic idea; DDA; perpendicular distance). The standard tutorial: camera plane, DDA stepping and the fisheye correction, with code.
- [Game Engine Black Book: Wolfenstein 3D, 2nd ed.](https://fabiensanglard.net/gebbwolf3d/) (Fabien Sanglard, 2018, The software chapter, on the renderer). How id Software made raycasting fast on a 386 with fixed-point math.
- [Game Engine Black Book: DOOM](https://fabiensanglard.net/gebbdoom/) (Fabien Sanglard, 2018, Chapter 3, Moving from Raycasting to BSP). Explains exactly which limits of 2D grid raycasting led id Software to invent DOOM's sector/BSP renderer.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/raycast-rendering

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
