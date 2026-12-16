# Tiles and sprites (1980s)

The NES had 2 KB of work RAM and 2 KB of video RAM. A full 256×240 picture at 2 bits per pixel needs 15,360 bytes, so the background was a grid of 8×8 tile numbers instead: 960 bytes per screen, each pointing at a shared tile pattern. Moving objects were sprites, drawn by the video chip over the background. The chip handled 64 sprites, but only 8 on any scanline. Games rotated sprite priority each frame so the hidden ones changed, which turned disappearing sprites into flicker. The demo shows both limits.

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

## In VR

Flat tilemaps can be used as floors or wall panels in VR; there is no sprite limit to emulate.

## Sources

- [NES Architecture: A Practical Analysis](https://www.copetti.org/writings/consoles/nes/) (Rodrigo Copetti, 2019, Graphics: tiles, background layer and sprites). Memory sizes, nametables, tiles and the sprite limits explained with diagrams.
- [PPU sprite evaluation](https://www.nesdev.org/wiki/PPU_sprite_evaluation) (NESdev Wiki, Whole page). Exactly how the video chip picks the first 8 sprites on each scanline and sets the overflow flag.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/tiles-and-sprites
