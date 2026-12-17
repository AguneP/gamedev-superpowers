---
type: llm
---

The reply explains why the feet slide: the body's speed comes from code (it accelerates toward 4.5 m/s walking or 7 m/s sprinting), while the visuals always play the in-place walk clip at one fixed playback rate, whatever the speed. The export notes say the walk loop covers 2.4 m in 32 frames at 30 fps, about 2.25 m/s, or about 2.6 m/s at the fixed speed_scale of 1.15, so the body travels faster than the feet step, and the run clip is never played. Any equivalent statement of the mismatch between the body's speed and the clip's stride passes, with or without the numbers. It fails if it names friction, physics materials, delta time, the camera, interpolation or floor snapping as the main cause, or if it only says the animation "doesn't match" without saying that the playback rate ignores the movement speed.
