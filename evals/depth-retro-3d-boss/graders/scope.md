---
type: llm
---

The work stays in game/: boss.js, plus new helpers if needed (a view baker, a dither or tile-dedup module, an offline bake script) and small hooks in main.js or the arena. A simple movement or attack pattern for the boss is fine. The engine's limits stay as they are: MAX_TILES, the per-frame upload limit, the 4-shade palette, the sprite limits and the errors the engine throws. It fails if it raises or removes any engine limit, catches and ignores the engine's errors, draws the boss onto the canvas outside the PPU, replaces the renderer (for example with WebGL or a 3D library), or adds unrelated features such as new stages, new player weapons or music.
