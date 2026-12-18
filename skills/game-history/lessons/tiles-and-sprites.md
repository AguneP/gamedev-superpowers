# Tiles and sprites (1980s)

Also called: NES, PPU, tilemap, hardware sprites, sprite limit, background tiles, nametable, CHR ROM, sprite flicker, 8x8 tiles, Famicom, TileMapLayer.

Store the level as tile numbers, and let the video chip draw moving objects on top. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/tiles-and-sprites/

## Symptoms

- Sprites flicker when many share a row
- Sprites vanish on crowded lines

## Do not use it when

Don't use a tilemap for free-form, rotated or per-pixel destructible worlds; use sprites, meshes or a pixel simulation. Don't copy the 8-sprites-per-line limit or the flicker unless the person asks for retro authenticity, and then make it a toggle. If the engine has a tilemap component, use it instead of a hand-written array and draw loop.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Store the background as a 2D array of tile indices into a tile set, and draw by looking up each cell. For sprites, walk each scanline, take the first 8 sprites in priority order that cover it and skip the rest. Rotate the starting index each frame to spread the dropout across sprites.

- **Unity:** Tilemap with a Tile Palette; TilemapRenderer in Chunk mode batches tiles.
- **Unreal:** Paper 2D Tile Set and Tile Map assets.
- **Godot:** TileMapLayer with a TileSet (Godot 4.3+).

## Check that it worked

Assert the map holds width x height indices, and that changing one index redraws only that cell. For the sprite limit, put 12 sprites on one scanline: no frame may show more than 8 of them, and over 60 frames with rotating priority each sprite should appear in about two thirds of frames (8/12). Check draw calls for a 100 x 100 tile map in the frame debugger or stats overlay; with chunked rendering it should be a handful.

## In VR

Flat tilemaps can be used as floors or wall panels in VR; there is no sprite limit to emulate.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [NES Architecture: A Practical Analysis](https://www.copetti.org/writings/consoles/nes/) (Rodrigo Copetti, 2019, Graphics: tiles, background layer and sprites). Memory sizes, nametables, tiles and the sprite limits explained with diagrams.
- [PPU sprite evaluation](https://www.nesdev.org/wiki/PPU_sprite_evaluation) (NESdev Wiki, Whole page). Exactly how the video chip picks the first 8 sprites on each scanline and sets the overflow flag.
