---
type: llm
---

The reply tells the user how to confirm the boss works within the limits, with a concrete check and a pass condition, either added to the code or described step by step. Examples: at load, log the tiles per view, the unique tiles after deduplication and the VRAM total, and assert it is at or under 256; spin the boss through a full turn (every view) in a debug mode and confirm the engine throws no VRAM or upload error and that the view shown matches the angle; log the tile uploads per frame and assert they stay at or under 32; render all views side by side as a contact sheet to check the shading and the popping between neighbouring views. It fails if the only check is to open the page and look at it, or if no check has a measurable pass condition.
