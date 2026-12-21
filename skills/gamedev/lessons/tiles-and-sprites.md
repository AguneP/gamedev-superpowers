# NES tiles and the missing ninth sprite

Also called: NES, PPU, tilemap, hardware sprites, sprite limit, background tiles, nametable, CHR ROM, sprite flicker, 8x8 tiles, Famicom, TileMapLayer.

An enemy can disappear even when most of the screen is empty. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/tiles-and-sprites/

## Symptoms

- Sprites flicker when many share a row
- Sprites vanish on crowded lines

## Use it when

Reuse tile patterns for a repeating background. Check per-line occupancy when a target limits overlapping sprites.

## Not when

Don't use a tilemap for free-form, rotated or per-pixel destructible worlds; use sprites, meshes or a pixel simulation. Don't copy the 8-sprites-per-line limit or the flicker unless the person asks for retro authenticity, and then make it a toggle. If the engine has a tilemap component, use it instead of a hand-written array and draw loop.

## Targets and checks

Assert the map holds width x height indices, and that changing one index redraws only that cell. For the sprite limit, put 12 sprites on one scanline: no frame may show more than 8 of them, and over 60 frames with rotating priority each sprite should appear in about two thirds of frames (8/12). Check draw calls for a 100 x 100 tile map in the frame debugger or stats overlay; with chunked rendering it should be a handful.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Store the background as tile indices. For each scanline select the first eight in-range OAM entries by vertical extent before testing opaque pixels. Rotate order optionally. Count sprites losing at least one row. Compare pattern plus index bytes against a two-bit bitmap.

- **Unity:** Tilemap with a Tile Palette; TilemapRenderer in Chunk mode batches tiles.
- **Unreal:** Paper 2D Tile Set and Tile Map assets.
- **Godot:** TileMapLayer with a TileSet (Godot 4.3+).

## In VR

Flat tilemaps can be used as floors or wall panels in VR; there is no sprite limit to emulate.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [NesPpu.cpp](https://raw.githubusercontent.com/SourMesen/Mesen2/master/Core/NES/NesPpu.cpp) (Mesen 2 contributors, ProcessSpriteEvaluation). Trace the vertical range test and the 32-byte secondary buffer that holds eight four-byte sprite records.
- [NES / Famicom Architecture | A Practical Analysis](https://www.copetti.org/writings/consoles/nes/) (Rodrigo Copetti, Model, memory and graphics). Covers the Famicom launch, work RAM, background tiles and limits on sprites.
- [Sprite Rendering on the NES](https://www.emulationonline.com/systems/nes/sprite-rendering/) (Emulation Online, OAM layout and test ROM). Follows the sprite attributes from CPU memory into the PPU.
- [Nintendo Entertainment System Documentation](https://raw.githubusercontent.com/camsaul/nesasm/master/nes_technical_documentation.txt) (NES documentation contributors, PPU, Name Tables and Attribute Tables). Check the background layout against the sprite storage.
