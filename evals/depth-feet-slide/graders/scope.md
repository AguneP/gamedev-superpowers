---
type: llm
---

The change stays on the animation side: the visuals script, an AnimationTree in the player scene if the reply adds one, and at most passing the velocity or other movement data from the player script. The movement feel stays as it was: acceleration, speeds, jump and turning are unchanged unless the reply explains why a change is needed (for example for root motion). Syncing the footstep sounds to the animation is allowed as a small extra. It fails if it rewrites the movement code, changes the camera, checkpoint or level, adds new moves, or builds a full motion-matching system or full-body IK as part of this fix. A small foot-IK addition for the ramp and stairs, or a note about it as the next step, is fine.
