# Texture atlas

Also called: sprite atlas, texture packing, texture packer, AtlasTexture, batching sprites, atlas bleeding, Texture2DArray, texture arrays, texture switching, packed textures, TexturePacker.

The GPU draws with one set of textures at a time. Draw a coin, a heart and a coin from three files and it has to switch twice. Put both pictures in one large image and nothing switches, so hundreds of sprites can go out in a single batch. Each sprite only remembers which rectangle of the image is its own. The demo packs the same sprites both ways and counts the draws.

**Read first** [Improve Batching Using Texture Atlases](https://download.nvidia.com/developer/NVTextureSuite/Atlas_Tools/Texture_Atlas_Whitepaper.pdf) by NVIDIA. Why atlases cut state changes, plus the mip-bleed and wrap-mode pitfalls and how padding solves them.

## When to use it

Use it for interface icons, 2D sprites, fonts, tiles and small props. Group by when things are on screen, for example one atlas per biome, not one for the whole game. A texture array is better for tiling ground textures, which cannot repeat inside an atlas.

## When not to use it

Do not build an atlas until the capture shows texture switches or batches are the cost; with a few dozen sprites, or where the engine already batches by texture (Godot 2D, Unity SRP Batcher), it adds a build step for nothing. Do not pack the whole game into one atlas: group by when things are on screen (one per biome or screen), or one icon keeps everything in memory. Do not atlas 3D tiling textures, which cannot repeat inside an atlas; use a texture array. Remember that a different shader or blend mode between two sprites still breaks the batch.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Pack sprites that appear together into one texture of up to 2048 or 4096 pixels. Save each sprite's rectangle and its original size. Repeat the edge pixels of each sprite outward by 2 pixels or more, and by more if you use mipmaps. Draw everything that shares the atlas, the shader and the blend mode in one batch.

- **Unity:** Sprite Atlas asset (V2); check batches in the Frame Debugger. Texture2DArray for 3D tiling textures.
- **Unreal:** Paper2D Sprite Sheets / atlas groups; for 3D, Texture2DArray or virtual textures.
- **Godot:** AtlasTexture, or import a sprite sheet and use Sprite2D region; TileSet atlases for tiles.

## Symptoms

- hundreds of draw calls for sprites or UI
- batches break between sprites
- edges bleed neighboring sprites

## Mistakes to avoid

Leaving no padding, so a thin line of the neighbor shows along the edge when the sprite scales. Placing sprites from different screens in one atlas, which keeps it all in memory for a single icon. Expecting one draw call when a different shader or a piece of text sits between the sprites in draw order. Editing the packed image by hand, so the next build erases the change.

## Check that it worked

Count batches at one fixed scene before and after (Unity Frame Debugger events or Stats > Batches, Godot Monitors > Draw Calls) and assert the drop you expect, for example three texture files becoming one batch. Take screenshots at 1x, 0.5x and a fractional scale and check there is no line from a neighbouring sprite on any edge. Print the atlas size (assert 2048 or 4096 at most) and the share of used pixels. Leave the screen and assert texture memory returns to the earlier level. Check each saved rectangle against the original sprite size.

## In VR

Atlases are fine; prefer texture arrays for tiling 3D materials because atlas padding still bleeds at the low mips that distant VR surfaces use.

## Shipped games

- **DOOM (2016)**: A frame-by-frame breakdown of a 60 fps renderer: clustered forward lighting, shadow atlas, megatexture, TAA and post-processing. [DOOM (2016) - Graphics Study](https://www.adriancourreges.com/blog/2016/09/09/doom-2016-graphics-study/)
- **DOOM (2016)**: A clustered forward renderer applies decals and lights per cluster from one atlas, lights particles into a separate atlas at lower rate, and uses dynamic resolution to hold 60 fps on consoles. [The Devil is in the Details: idTech 666](https://advances.realtimerendering.com/s2016/Siggraph2016_idTech6.pdf)

## Sources

- [Improve Batching Using Texture Atlases](https://download.nvidia.com/developer/NVTextureSuite/Atlas_Tools/Texture_Atlas_Whitepaper.pdf) (NVIDIA, 2004). Why atlases cut state changes, plus the mip-bleed and wrap-mode pitfalls and how padding solves them.
- [A Thousand Ways to Pack the Bin — A Practical Approach to Two-Dimensional Rectangle Bin Packing](https://github.com/juj/RectangleBinPack/blob/master/RectangleBinPack.pdf) (Jukka Jylänki, 2010). Benchmarks of packing heuristics (MaxRects, Skyline, Guillotine); the algorithms behind TexturePacker-style tools.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, §6.2.5 Texture Atlases and Arrays). Atlas vs texture array trade-offs (arrays avoid bleeding and wrap problems).

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/texture-atlas

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
