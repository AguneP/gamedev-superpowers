# Screen shake

Also called: camera shake, trauma, trauma-based shake, Perlin noise shake, Cinemachine Impulse, UCameraShakeBase, camera impulse, shake camera, screenshake, camera jolt, FastNoiseLite shake, CameraShake.

A camera jolt that grows with the hit. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/screen-shake/

## Symptoms

- shake feels jittery or cheap
- many small hits make constant noise
- shake is not frame-rate independent

## Use it when

Use it sparingly for explosions, heavy landings, huge enemies and heavy damage—scaled down with distance. Screen shake is only one feedback layer and should never substitute for weak animation, recoil or audio. Skip it for ordinary shots and footsteps, in precision/tactical games where camera jitter hurts aiming or reading, and in VR; always include an accessibility toggle down to zero.

## Do not use it when

Don't shake the camera in VR; shake the object or use haptics instead. Don't use screen shake as a crutch for weak animation, target recoil or impact audio, and skip it for ordinary shots, footsteps, or precision-aim scenes where camera jitter breaks readability. Never ship it without a setting that scales down to zero.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Store trauma between 0 and 1. Add 0.2 to 0.3 for light hits and 0.6 or more for explosions, and drain about 1 per second. Each frame, offset the camera by trauma squared times a maximum offset times smooth noise, with a separate noise channel for x, y and roll. Apply the offset after the camera has found its normal position, and scale it with a player setting that goes down to zero.

- **Unity:** Cinemachine Impulse (CinemachineImpulseSource + Impulse Listener on the camera) or a noise profile you scale by trauma².
- **Unreal:** UCameraShakeBase with a Perlin Noise pattern; trigger with APlayerCameraManager::StartCameraShake or ClientStartCameraShake, Scale = trauma².
- **Godot:** No built-in. Offset Camera2D.offset / Camera3D.h_offset with FastNoiseLite sampled over time, scaled by trauma².

## Traps

Adding the shake to the camera's real position, so it wanders away and never comes back. Aiming or picking with the shaken camera, which makes shots miss. Using new random numbers each frame, which looks like noise at 60 fps and like a different effect at 144. Shipping without a way to turn it off, when it makes some players ill.

## Check that it worked

Write tests: at trauma 0 the offset is exactly 0; at trauma 1 it never exceeds the maximum offset; trauma 0.3 gives 0.09 of the full effect (trauma squared); trauma drains to 0 within about 1 s of the last hit. After the shake ends the camera must be back within 0.001 units of its true position. Sample noise by time, not by frame, and check the offset curve over time matches at 30 and 144 fps. Set the accessibility slider to 0 and assert zero offset.

## In VR

Do NOT move the player's camera in VR: it is one of the most reliable ways to cause sickness. Shake the world object that was hit, the held weapon's visual, use controller haptics (plus headset haptics on devices that have them, such as PSVR2), audio, and at most a brief vignette pulse.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Math for Game Programmers: Juicing Your Cameras With Math](https://gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing) (Squirrel Eiserloh, 2016). Origin of the trauma model: shake = trauma² × noise, translational vs rotational shake, and why Perlin noise beats random offsets. Also covers smoothing and framing.
- [The Art of Screenshake](https://www.youtube.com/watch?v=AJdEqssNZ-U) (Jan Willem Nijman (Vlambeer), 2013). Shows shake as one of about 30 small feedback tweaks that change how a shooter feels, and how much is too much.
- [Bevy example: 2D screen shake](https://bevy.org/examples/camera/2d-screen-shake/) (Bevy contributors, 2025). Compact open-source implementation of the trauma model, explicitly derived from the Eiserloh talk.
