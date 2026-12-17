# Tiles and sprites (1980s)

Also called: NES, PPU, tilemap, hardware sprites, sprite limit, background tiles, nametable, CHR ROM, sprite flicker, 8x8 tiles, Famicom, TileMapLayer.

The NES had 2 KB of work RAM and 2 KB of video RAM. A full 256×240 picture at 2 bits per pixel needs 15,360 bytes, so the background was a grid of 8×8 tile numbers instead: 960 bytes per screen, each pointing at a shared tile pattern. Moving objects were sprites, drawn by the video chip over the background. The chip handled 64 sprites, but only 8 on any scanline. Games rotated sprite priority each frame so the hidden ones changed, which turned disappearing sprites into flicker. The demo shows both limits.

**Read first** [NES Architecture: A Practical Analysis](https://www.copetti.org/writings/consoles/nes/) by Rodrigo Copetti. Memory sizes, nametables, tiles and the sprite limits explained with diagrams.

## When not to use it

Don't use a tilemap for free-form, rotated or per-pixel destructible worlds; use sprites, meshes or a pixel simulation. Don't copy the 8-sprites-per-line limit or the flicker unless the person asks for retro authenticity, and then make it a toggle. If the engine has a tilemap component, use it instead of a hand-written array and draw loop.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Store the background as a 2D array of tile indices into a tile set, and draw by looking up each cell. For sprites, walk each scanline, take the first 8 sprites in priority order that cover it and skip the rest. Rotate the starting index each frame to spread the dropout across sprites.

- **Unity:** Tilemap with a Tile Palette; TilemapRenderer in Chunk mode batches tiles.
- **Unreal:** Paper 2D Tile Set and Tile Map assets.
- **Godot:** TileMapLayer with a TileSet (Godot 4.3+).

## Symptoms

- Sprites flicker when many share a row
- Sprites vanish on crowded lines

## Mistakes to avoid

"Retro games flickered because programmers were careless." The flicker was a deliberate fix. Without rotating priority, the same sprites would vanish completely whenever too many shared a row.

## Check that it worked

Assert the map holds width x height indices, and that changing one index redraws only that cell. For the sprite limit, put 12 sprites on one scanline: no frame may show more than 8 of them, and over 60 frames with rotating priority each sprite should appear in about two thirds of frames (8/12). Check draw calls for a 100 x 100 tile map in the frame debugger or stats overlay; with chunked rendering it should be a handful.

## In VR

Flat tilemaps can be used as floors or wall panels in VR; there is no sprite limit to emulate.

## Sources

- [NES Architecture: A Practical Analysis](https://www.copetti.org/writings/consoles/nes/) (Rodrigo Copetti, 2019, Graphics: tiles, background layer and sprites). Memory sizes, nametables, tiles and the sprite limits explained with diagrams.
- [PPU sprite evaluation](https://www.nesdev.org/wiki/PPU_sprite_evaluation) (NESdev Wiki, Whole page). Exactly how the video chip picks the first 8 sprites on each scanline and sets the overflow flag.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/tiles-and-sprites

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
