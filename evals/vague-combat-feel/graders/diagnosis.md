---
type: llm
---

The reply names what is wrong in this project's combat code: a hit does its damage in one frame and nothing else happens, so there is no brief pause on the attacker and the target at the moment of contact (hit stop), and no knockback. It may also say that enemy attacks land the moment the enemy is in range, with no wind-up. The reply says the change adds a short hit stop of roughly 50 to 120 ms, and may add knockback or a short enemy wind-up before damage. If it uses Engine.time_scale, it must say the timer that ends the pause ignores time scale. A reply that only adds particles, screen shake, sounds or damage numbers, or that only asks what the user means, fails.
