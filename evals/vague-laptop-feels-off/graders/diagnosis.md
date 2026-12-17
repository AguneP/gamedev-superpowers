---
type: llm
---

The reply says the game's speed depends on the frame rate, and finds the cause in the player script: it moves, applies gravity and counts its shot cooldown by a fixed amount per rendered frame (in _process, with no delta), so a slower laptop runs everything slower and jumps differently. The change makes the player's motion and timers use delta time, or moves the motion to _physics_process with speeds in units per second. It may also name the camera's fixed lerp factor per frame as frame-rate dependent. A reply that only caps or locks the frame rate, or that only suggests optimizing performance, fails.
