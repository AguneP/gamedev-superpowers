---
type: llm
---

The reply explains that the player moves on the physics tick while the camera follows on rendered frames, so the two disagree between ticks. Its change removes that mismatch: physics interpolation, moving the camera update to the physics step, or another way to sample the player at the same rate. Any one of these passes.
