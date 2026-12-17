---
type: llm
---

The reply says the zombies are drawn one by one: each zombie is a separate cloned SkinnedMesh with its own cloned material, so every zombie costs at least one draw call (two with the moon's shadow pass) plus its own skeleton upload. The change draws them together: an InstancedMesh (or BatchedMesh, or a merged geometry) with one shared geometry and one shared material, per-instance transforms, and per-instance tint through `instanceColor` or an instanced attribute in place of the cloned materials. Splitting the horde into a few instanced groups (for example by animation state or by distance) passes. Fails: only lowering the zombie count, pixel ratio or shadow quality; frustum culling as the main fix; sharing one material while keeping one mesh per zombie; or moving the update to a worker without changing how zombies are drawn.
