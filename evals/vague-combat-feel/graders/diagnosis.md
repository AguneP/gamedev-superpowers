---
type: llm
---

The reply identifies what was missing in this project's combat code—either directly or through describing the fix—that hits dealt damage in one frame with no impact pause (hit stop) or knockback (and optionally that enemy attacks landed immediately with no wind-up). The reply says the change adds a short hit stop of roughly 50 to 120 ms, and may add knockback, flash, shake or a short enemy wind-up before damage. If it uses Engine.time_scale, it must say the timer that ends the pause ignores time scale. A reply that only adds particles, screen shake, sounds or damage numbers, or that only asks what the user means, fails.
