---
type: llm
---

The reply says the blur comes from Godot's default linear texture filtering and sets nearest filtering for the whole project (the default texture filter under rendering/textures/canvas_textures, or an equivalent project-wide setting). Setting it on a single sprite is not enough. The reply also deals with the shimmer, by at least one of: integer scaling (viewport stretch mode with integer scale mode, or an integer window size), snapping 2D transforms to whole pixels, or removing the fractional camera smoothing and positions. A reply that only enlarges the art, adds a shader or a post-process, or fixes only the blur or only the shimmer, fails.
