---
type: llm
---

The reply states what the water costs and keeps it bounded, with reasoning specific to this project. Passing examples: it reuses the color and depth target the project already renders, so the water adds one transparent draw and a full-screen read instead of a second scene render; or it says a planar reflection or a refraction camera renders the scene again (roughly doubling the draw calls shown in the HUD, and the terrain is 256 by 256 segments with shadows) and limits it, for example a half-resolution target, reflecting only the sky color or an environment map, or skipping shadows in that pass; or it gives a measured or estimated frame-time, draw-call or memory figure for the change. Fails: adding a mirror reflection, a refraction render, a high-resolution render target or a heavily subdivided water mesh with no word on cost; or only saying it "should be fine" or "is lightweight".
