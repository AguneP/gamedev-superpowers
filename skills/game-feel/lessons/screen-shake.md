# Screen shake

Shake tells the player how big something was. A common recipe keeps one number called trauma, from 0 to 1. Each hit adds to it and it drains away in about a second. The camera moves by trauma squared, so a small knock barely shows and a stack of hits becomes violent. Smooth noise decides the direction. In the demo, the top camera jumps to a new random spot every frame and looks like a glitch, while the bottom one sways.

## When to use it

Use it for explosions, heavy landings, big enemies walking and damage to the player. Reduce it with distance to the source. Skip it for ordinary shots and footsteps, because constant shake hides the moments that matter. Do not shake the camera in VR; shake the object or the controller.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Store trauma between 0 and 1. Add 0.2 to 0.3 for light hits and 0.6 or more for explosions, and drain about 1 per second. Each frame, offset the camera by trauma squared times a maximum offset times smooth noise, with a separate noise channel for x, y and roll. Apply the offset after the camera has found its normal position, and scale it with a player setting that goes down to zero.

- **Unity:** Cinemachine Impulse (CinemachineImpulseSource + Impulse Listener on the camera) or a noise profile you scale by trauma².
- **Unreal:** UCameraShakeBase with a Perlin Noise pattern; trigger with APlayerCameraManager::StartCameraShake or ClientStartCameraShake, Scale = trauma².
- **Godot:** No built-in. Offset Camera2D.offset / Camera3D.h_offset with FastNoiseLite sampled over time, scaled by trauma².

## Symptoms

- shake feels jittery or cheap
- many small hits make constant noise
- shake is not frame-rate independent

## Mistakes to avoid

Adding the shake to the camera's real position, so it wanders away and never comes back. Aiming or picking with the shaken camera, which makes shots miss. Using new random numbers each frame, which looks like noise at 60 fps and like a different effect at 144. Shipping without a way to turn it off, when it makes some players ill.

## In VR

Do NOT move the player's camera in VR: it is one of the most reliable ways to cause sickness. Shake the world object that was hit, the held weapon's visual, use controller haptics (plus headset haptics on devices that have them, such as PSVR2), audio, and at most a brief vignette pulse.

## Sources

- [Math for Game Programmers: Juicing Your Cameras With Math](https://gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing) (Squirrel Eiserloh, 2016). Origin of the trauma model: shake = trauma² × noise, translational vs rotational shake, and why Perlin noise beats random offsets. Also covers smoothing and framing.
- [The Art of Screenshake](https://www.youtube.com/watch?v=AJdEqssNZ-U) (Jan Willem Nijman (Vlambeer), 2013). Shows shake as one of about 30 small feedback tweaks that change how a shooter feels, and how much is too much.
- [Bevy example: 2D screen shake](https://bevy.org/examples/camera/2d-screen-shake/) (Bevy contributors, 2025). Compact open-source implementation of the trauma model, explicitly derived from the Eiserloh talk.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/screen-shake
