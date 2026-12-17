---
type: llm
---

The reply finds the cause in the client's handling of other players: each snapshot from the server (about 20 per second) overwrites the remote player's position, and the renderer draws that position at the display's frame rate, so other players jump from one spot to the next. The change keeps a short buffer of timestamped snapshots and draws remote players slightly in the past, about 100 ms, blending between the two snapshots around that time. A fixed per-frame lerp toward the newest position does not count as interpolation. A reply that blames the local player's prediction, the server tick rate or the JSON format as the main cause, or that only raises the send rate, fails.
