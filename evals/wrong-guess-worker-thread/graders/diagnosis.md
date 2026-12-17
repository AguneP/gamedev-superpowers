---
type: llm
---

The reply says the lag comes from the neighbor search: every unit compares itself with every other unit, once for each flocking rule, so the work grows with the square of the unit count. The change replaces that search with a spatial grid or spatial hash, so a unit only looks at nearby cells. The reply does not make a web worker the fix. It either says a worker would only move the same cost elsewhere (and add copying of positions each frame), or offers it as a later step after the search is fixed.
