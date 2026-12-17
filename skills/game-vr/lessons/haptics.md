# Haptics

Also called: vibration, rumble, force feedback, controller vibration, haptic feedback, Meta Haptics SDK, DualSense haptics, adaptive triggers, SendHapticImpulse, PlayHapticEffect, trigger_haptic_pulse, tactile feedback.

Haptics are the vibration motors in the controllers, and in VR they stand in for touch: they tell the player that the sword hit the shield, the button clicked or the bowstring is under tension. A good haptic is short and specific: a 10 to 30 ms click for UI, an impulse whose amplitude follows the impact speed for collisions, a continuous rumble scaled by the force for grinding or drawing a bow. One long buzz for everything teaches the player nothing and drains attention. Newer controllers (PSVR2 Sense, Quest Touch Pro, DualSense) play detailed waveforms, so design the effect, not only its length.

**Read first** [Vibrotactile Display: Perception, Technology, and Applications](https://doi.org/10.1109/JPROC.2012.2221071) by Seungmoon Choi, Katherine J. Kuchenbecker. How people perceive vibration (frequency, amplitude, duration) and how to design effects that read clearly.

## When to use it

For every physical contact the player causes, and for UI confirmation in VR where there is no real button. Keep it off for ambient events the player did not cause.

## When not to use it

Do not play haptics for ambient events the player did not cause, do not vibrate both hands for a one-handed action, and do not stack effects on one motor. Skip a custom waveform pipeline in a small project: a pulse with amplitude and a 20 to 60 ms length covers most needs. Hand tracking and some headsets have no motors, so check support and skip quietly. Always give an intensity setting, including off.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Route all haptics through one service: UI clicks are a single 15 ms pulse at 0.3 amplitude, impacts scale amplitude with impact speed (clamped 0.1–1.0) and last 20–60 ms, continuous contacts update amplitude every frame from force or velocity, only one effect per hand plays at a time with priority by strength, and every effect has an intensity setting (including off) in the options.

- **Unity:** XR: InputDevice.SendHapticImpulse / XRBaseController.SendHapticImpulse; Meta Haptics SDK for designed clips; PS5 controller haptics through the platform SDK.
- **Unreal:** Haptic Feedback Effect assets (curve, buffer, sound wave) played with PlayHapticEffect on the player controller; Force Feedback for gamepads.
- **Godot:** XRController3D.trigger_haptic_pulse(action, frequency, amplitude, duration, delay).

## Symptoms

- haptics feel like a cheap buzz
- players cannot tell a light tap from a heavy hit
- controller vibrates constantly and players turn it off

## Mistakes to avoid

One long, maximum buzz for every event. Effects that ignore how hard the hit was. Several effects stacking on the same motor until it saturates. Vibrating both hands for a one-handed action. No setting to lower or disable haptics, which some players need.

## Check that it worked

Unit test the haptic service with a fake device: a UI click sends one 15 ms pulse at 0.3 amplitude; impacts at speeds from 0.1 to 10 m/s give amplitude that rises with speed and stays within 0.1 to 1.0; only one effect per hand plays and the stronger wins; a one-handed action sends nothing to the other hand; intensity set to 0 sends zero calls. Log amplitude and duration over 5 minutes of play and assert no maximum-amplitude buzz lasts longer than about 100 ms. Then check feel on the device, since the editor does not vibrate.

## In VR

Quest Touch Plus/Pro and PSVR2 Sense controllers play detailed waveforms (and PSVR2 adds headset haptics and adaptive triggers); OpenXR's basic vibration is amplitude + frequency + duration. Always offer an intensity slider including off.

## Shipped games

- **Half-Life: Alyx**: The gravity gloves add a lock-on step between selecting and pulling, each stage with its own sound, so the player and the game always agree on which object is coming. [VR Design Unpacked: The Incredible Details of 'Half-Life: Alyx'](https://www.roadtovr.com/these-details-make-half-life-alyx-unlike-any-other-vr-game-inside-xr-design/)

## Sources

- [Vibrotactile Display: Perception, Technology, and Applications](https://doi.org/10.1109/JPROC.2012.2221071) (Seungmoon Choi, Katherine J. Kuchenbecker, 2013). How people perceive vibration (frequency, amplitude, duration) and how to design effects that read clearly.
- [Haptics SDK for Unity](https://developers.meta.com/horizon/documentation/unity/unity-haptics-sdk/) (Meta, 2024). Designed haptic clips (Haptics Studio) and amplitude/frequency control on Quest controllers.
- [InputDevice.SendHapticImpulse](https://docs.unity3d.com/ScriptReference/XR.InputDevice.SendHapticImpulse.html) (Unity, 2024). The cross-platform amplitude + duration impulse call, and its limits.
- [OpenXR specification: haptic output (XrHapticVibration)](https://registry.khronos.org/OpenXR/specs/1.1/html/xrspec.html) (Khronos Group, 2024). The standard vibration action: duration, frequency and amplitude, as exposed by every OpenXR runtime.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/haptics

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
