---
type: llm
---

The reply says concretely how to check that the lighting improved and nothing broke, with at least one specific check tied to this change. Passing checks include: comparing before and after from the same camera position at the same exposure (fixed-view screenshots, or a key that toggles the change); a debug view such as normals only (MeshNormalMaterial or `scene.overrideMaterial`) to confirm the normal maps now apply, or the environment or AO term on its own; checking that a known albedo renders at the expected value rather than washed out; or reading frame time or the HUD's draw-call count before and after. Fails: "run it and see", "refresh the page", "it should look much better now", or no check at all.
