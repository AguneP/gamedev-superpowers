# Comfort: vignette, snap turn, teleport

Also called: motion sickness, VR sickness, simulator sickness, cybersickness, snap turning, teleport locomotion, teleportation, tunneling vignette, comfort vignette, locomotion, smooth locomotion, vection.

Moving the virtual camera while the body sits still is what makes many players sick: the eyes report motion and the inner ear does not. The strongest trigger is motion in the edges of the view, and continuous turning is worse than moving forward. Comfort options remove that conflict: a vignette darkens the periphery while the player moves, snap turn rotates in instant steps of 30 or 45 degrees instead of a smooth spin, and teleport replaces travel with a short fade or blink. Acceleration matters as much as speed, so keep movement at constant speed and never take camera control away from the head.

**Read first** [A Discussion of Cybersickness in Virtual Environments](https://doi.org/10.1145/333329.333344) by Joseph J. LaViola Jr.. The sensory-conflict explanation of simulator sickness and the factors that make it worse.

## When to use it

In every VR title with artificial locomotion. Store comfort settings per player, expose them in the first menu, and test with people who are prone to motion sickness, not only with the team.

## When not to use it

Do not add vignette and snap-turn machinery to a game with no artificial locomotion and no camera movement, such as a seated game with fixed viewpoint or room-scale-only walking; there is nothing to soften. If you have smooth movement, smooth turning, vehicles or camera animation, add options and leave them on by default. Never ease the snap turn, never keep the vignette always on, and never move the camera without input (no head bob, no moving cutscenes). Do not make teleport the only choice if the game needs continuous movement.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Ship comfort options on by default and let players turn them off: snap turn (30° or 45° steps, no animation) with smooth turn as an option, a movement vignette that fades in with speed, teleport as a locomotion choice with a fade under 0.2 s, constant-speed movement with instant starts and stops, no camera bob, and never rotate, shake or move the camera without player input.

- **Unity:** XR Interaction Toolkit: Snap Turn Provider, Continuous Turn Provider, Teleportation Provider and the Tunneling Vignette controller.
- **Unreal:** VR Template: teleport and snap turn in the pawn Blueprint; add a post-process or stereo-layer vignette driven by velocity.
- **Godot:** Godot XR Tools: movement_turn (snap/smooth), function_teleport and a vignette scene.

## Symptoms

- players feel sick after a few minutes of moving
- turning with the stick makes people nauseous
- playtesters close their eyes during cutscenes

## Mistakes to avoid

Rotating the rig around its origin instead of the player's head, which also slides them sideways. Smoothly easing the snap turn, which turns it back into vection. A vignette that is always on or snaps on and off. Head bob, camera shake and cutscenes that move the camera. Turning comfort features off by default to make the trailer look smoother.

## Check that it worked

Unit test: one snap turn changes yaw by exactly the step (30 or 45 degrees) in a single frame, and the head's world position moves less than 1 cm (the rig rotates around the head). Assert vignette strength is 0 at rest, rises with speed with no frame-to-frame jump above a small limit, and returns to 0 within about 0.5 s after stopping. Assert the teleport fade is 0.2 s or less, movement speed is constant, and the rig only rotates or moves on player input. Playtest 15 minutes with people prone to motion sickness and record a 0-10 discomfort score every 5 minutes.

## In VR

Meta's VRC requirements and PlayStation's TRCs both expect comfort options. Comfort ratings on the Meta store depend on locomotion choices; PSVR2 titles show comfort information on the store page.

## Shipped games

- **Half-Life: Alyx**: Valve iterated on teleport and continuous movement, using height changes and audio cues to make comfortable locomotion still feel like Half-Life. [How height, audio cues, and trust sculpted VR locomotion in Half-Life: Alyx](https://www.gamedeveloper.com/design/how-height-audio-cues-and-trust-sculpted-vr-locomotion-in-i-half-life-alyx-i-)

## Sources

- [A Discussion of Cybersickness in Virtual Environments](https://doi.org/10.1145/333329.333344) (Joseph J. LaViola Jr., 2000). The sensory-conflict explanation of simulator sickness and the factors that make it worse.
- [Combating VR Sickness through Subtle Dynamic Field-of-View Modification](https://doi.org/10.1109/3DUI.2016.7460053) (Ajoy S. Fernandes, Steven K. Feiner, 2016). The study behind the movement vignette: restricting the FOV while moving reduced sickness without players noticing much.
- [Point & Teleport Locomotion Technique for Virtual Reality](https://doi.org/10.1145/2967934.2968105) (Evren Bozgeyikli, Andrew Raij, Srinivas Katkoori, Rajiv Dubey, 2016). Teleport compared with other locomotion methods for sickness and usability.
- [Tunneling Vignette Controller (XR Interaction Toolkit)](https://docs.unity3d.com/Packages/com.unity.xr.interaction.toolkit@3.4/manual/tunneling-vignette-controller.html) (Unity, 2024). A ready-made movement vignette driven by locomotion providers, with the parameters worth tuning.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/vr-comfort

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
