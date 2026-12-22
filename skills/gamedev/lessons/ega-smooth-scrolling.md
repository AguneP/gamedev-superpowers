# Smooth scrolling on EGA PCs

Also called: EGA, adaptive tile refresh, CRTC start address, pel panning, dirty tiles, Commander Keen.

Move the window, then redraw only the tiles that changed. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/ega-smooth-scrolling/

## Symptoms

- Scrolling stutters in steps of one tile
- A new column pops in at the screen edge
- Sprites leave trails on a scrolling background
- Redrawing the tile map every frame is too slow

## Use it when

Use the idea when redrawing the whole layer costs too much and the view moves less than a tile per frame: a huge tile world on a weak target, a terrain or clipmap texture that follows the player, or a retro renderer.

## Not when

Do not build a dirty-rectangle cache on a GPU that draws the whole tile map in a fraction of the frame. Measure first. It also buys little when most tiles animate or lighting changes the whole screen.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Camera speed: how many new strips enter per frame
- Tile size: larger tiles cross less often and cost more each
- Buffer margin: how far the view can move before anything is drawn
- Number of moving objects: each one dirties background
- Number of buffers: stops flicker and multiplies memory and repair work
- Pixel snapping: trades smoothness for sharpness

## Targets and checks

Scroll in all four directions and diagonally at odd speeds, including jumps longer than the buffer. Compare every frame with a full redraw pixel by pixel, and confirm that a still camera draws no tiles.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

For a scrolling layer too expensive to redraw whole, keep a render target or texture one tile larger than the view in each axis and address it as a ring. Store the camera in sub-pixel units. Each frame set the display offset to the camera position modulo the buffer size, snapped to whole screen pixels, and draw only the rows and columns that entered since the last frame, however many there are. If the jump is at least the buffer size, redraw everything. Track the rectangles that moving objects covered in the last frame and restore them from the background before drawing the objects again; with two or more buffers, track this per buffer. Log tiles drawn per frame.

- **Unity:** Let Tilemap draw ordinary levels. For pixel-art scrolling use the Pixel Perfect Camera in URP. For a cached layer, draw into a RenderTexture and offset its UVs.
- **Unreal:** Use Paper 2D tile maps for ordinary levels. For a cached layer, draw into a render target and move the UVs in the material.
- **Godot:** Let TileMapLayer draw ordinary levels, and turn on rendering/2d/snap/snap_2d_transforms_to_pixel for pixel art. For a cached layer, use a SubViewport that is not cleared and scroll its UVs.

## In VR

Do not snap a world-locked view to whole pixels in a headset. Head motion needs full rendering each frame; keep this technique for flat panels.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Commander Keen's Adaptive Tile Refresh](https://fabiensanglard.net/ega/) (Fabien Sanglard, Smooth scrolling, sprites and drifting). Draws the registers, the redraw and the later wrap-around method, step by step.
- [id_rf.c](https://github.com/keendreams/keen/blob/master/id_rf.c) (id Software, 1991, RF_Scroll, RF_Refresh and RFL_EraseBlocks). The tile-crossing test, the new strip, the dirty marks and the fallback for cards that do not wrap.
- [id_vw_ae.asm](https://github.com/keendreams/keen/blob/master/id_vw_ae.asm) (id Software, 1991, VW_SetScreen). The start address and pel panning writes, timed to the display.
- [id_rf_a.asm](https://github.com/keendreams/keen/blob/master/id_rf_a.asm) (id Software, 1991, RFL_UpdateTiles). Copies the marked tiles from the clean screen.
- [Drawing Functions](https://cosmodoc.org/topics/assembly-drawing-functions/) (Cosmodoc, EGA memory and latches). Explains the four planes and why a copy inside video memory is cheap.
- [Adaptive tile refresh](https://en.wikipedia.org/wiki/Adaptive_tile_refresh) (Wikipedia contributors, History). Where the technique first appeared and what each card feature is used for.
- [Enhanced Graphics Adapter](https://en.wikipedia.org/wiki/Enhanced_Graphics_Adapter) (Wikipedia contributors, Hardware). The date of the card and how much memory it carried.
- [The Early Days of id Software](https://www.youtube.com/watch?v=E2MIpi8pIvY) (John Romero, 2016, 3:50 to 6:30). Romero on seeing the first smooth-scrolling demo and making the first Keen trilogy.
