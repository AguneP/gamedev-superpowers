---
type: llm
---

The reply says that a bigger DSP buffer is not the fix, and gives the real cause: the bomb kills dozens of enemies in one frame and each one starts its own full-volume copy of the same explosion sound, so the copies add up past full scale and distort, and the number of playing sounds goes over the real voice limit so some get cut off. The change limits how many copies of one sound can play at once (a per-sound instance limit, a minimum time between starts, or one combined sound for a mass kill), and may also lower the volume as the count grows or vary the pitch. A reply that only changes the buffer size or the voice count setting, or that only lowers the master volume, fails.
