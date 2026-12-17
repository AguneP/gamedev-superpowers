---
type: llm
---

The reply handles animation at this scale with a technique that keeps the per-zombie CPU cost small and works with the shared draw: baked vertex animation textures (vertex positions, or bone matrices, for each frame of walk and attack stored in a texture and read in the vertex shader with a per-instance clip, time offset and speed); GPU skinning of instances from a shared bone-matrix texture indexed by a per-instance frame; animation LOD (far zombies update their pose less often, at a lower frame rate, or share a small set of pre-sampled poses instead of one mixer each); or impostors or billboards for distant zombies. Keeping the attack as a separate clip or state passes; dropping it does not. Fails: keeping one AnimationMixer per zombie updated every frame for all 5000; freezing the animation or replacing it with a static pose; only changing the mixers' timeScale.
