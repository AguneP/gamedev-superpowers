# Raycasting: 3D from a 2D map (1992)

Early-1990s PCs could not draw textured polygons fast enough. Wolfenstein 3D (1992) cast one ray per screen column across a 2D grid, found the first wall, and drew a vertical strip whose height was inversely proportional to the distance. The cost depended on screen width, not level size. Use the distance perpendicular to the camera plane rather than the ray length, or walls bulge at the screen edges. Turn off the correction in the demo to see that fisheye effect. Use the arrow keys to walk.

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

## In VR

Column raycasting cannot look up or down correctly, so it breaks in a headset. VR needs a true perspective view per eye.

## Sources

- [Raycasting](https://lodev.org/cgtutor/raycasting.html) (Lode Vandevenne, 2004, The basic idea; DDA; perpendicular distance). The standard tutorial: camera plane, DDA stepping and the fisheye correction, with code.
- [Game Engine Black Book: Wolfenstein 3D, 2nd ed.](https://fabiensanglard.net/gebbwolf3d/) (Fabien Sanglard, 2018, The software chapter, on the renderer). How id Software made raycasting fast on a 386 with fixed-point math.
- [Game Engine Black Book: DOOM](https://fabiensanglard.net/gebbdoom/) (Fabien Sanglard, 2018, Chapter 3, Moving from Raycasting to BSP). Explains exactly which limits of 2D grid raycasting led id Software to invent DOOM's sector/BSP renderer.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/raycast-rendering
