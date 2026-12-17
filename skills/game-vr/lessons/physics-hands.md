# Physics hands

Also called: physical hands, hand physics, hands clip through walls, hand collision, ConfigurableJoint hands, Boneworks, physics-based hand interaction, VR grabbing, grab interaction, Physics Handle, hand presence.

Your real hand can go anywhere, but the virtual one should not pass through a table or a door. Physics hands are rigid bodies that chase the tracked controller with velocity or force every physics step, instead of being teleported onto it. When the path is clear they follow within a frame; when they hit a wall they stop at it and push objects instead of clipping through. The gap between the real and the virtual hand is the price, so games show a faint ghost hand at the controller and snap the physics hand back if the gap grows too large.

**Read first** [Efficient Physics-Based Implementation for Realistic Hand-Object Interaction in Virtual Reality](https://doi.org/10.1109/VR.2018.8448284) by Markus Höll, Markus Oberweger, Clemens Arth, Vincent Lepetit. Driving virtual hands with physics so they collide and grasp believably while following tracking.

## When to use it

Whenever hands touch the world: pushing doors, leaning on tables, swinging weapons that should stop on a shield. Not needed for UI pointers or games whose hands only grab and release.

## When not to use it

Do not use physics hands for UI pointers or games where hands only grab and release; kinematic hands are enough and cannot launch props. Do not drive the hand with transform.position, and do not fix jitter or tunnelling by raising the force: use velocity tracking in the fixed step with a cap and continuous collision detection. Budget for it on mobile VR with many rigid bodies. If nothing in the world can be pushed or blocked, skip it.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Drive each hand as a rigid body toward the controller pose with velocity tracking in FixedUpdate (linear velocity = delta / dt, capped; angular velocity from the rotation delta), enable continuous collision detection, keep the rendered hand on the physics body, show a ghost at the tracked pose when the gap exceeds ~3 cm, and teleport the body to the controller if the gap exceeds ~30 cm or it gets stuck.

- **Unity:** Rigidbody per hand driven in FixedUpdate (velocity tracking) or a ConfigurableJoint to a kinematic target; CollisionDetectionMode.ContinuousDynamic; ignore collisions between a hand and what it holds.
- **Unreal:** Physics Handle or a physics-constraint to the motion controller; set physics linear/angular velocity each substep; enable CCD on the hand bodies.
- **Godot:** RigidBody3D per hand with linear_velocity set in _physics_process, or Godot XR Tools' physics hand; enable continuous_cd.

## Symptoms

- hands go through walls and tables
- held weapons pass through shields and enemies
- pushing a door with the hand does nothing
- hand jitters or explodes when pressed into geometry

## Mistakes to avoid

Moving the hand with transform.position (it tunnels and pushes nothing). Driving the body in Update instead of the fixed step. Using huge forces with no cap, so the hand launches props across the room. Letting the held object collide with the hand holding it. Forgetting the player's body: a hand pressed into a wall can push the whole rig.

## Check that it worked

Push the hand into a wall and assert penetration stays under 1 cm and the ghost hand shows when the gap exceeds 3 cm. Swing toward a thin wall at 10 m/s, 1,000 times, and assert zero tunnelling. Hit a 1 kg prop and assert the speed it gets is under your cap. Move the controller 40 cm away and assert the hand snaps back within one frame. Log the hand-to-controller gap each physics step; the median in free motion should be under 1 cm. Check the held object does not collide with the holding hand.

## In VR

Applies equally to Quest, PSVR2 and PC VR. Tracking runs faster than physics on most headsets, so interpolate the rendered hand and keep the physics step at 72–120 Hz to match the display.

## Shipped games

- **Half-Life: Alyx**: Valve iterated on teleport and continuous movement, using height changes and audio cues to make comfortable locomotion still feel like Half-Life. [How height, audio cues, and trust sculpted VR locomotion in Half-Life: Alyx](https://www.gamedeveloper.com/design/how-height-audio-cues-and-trust-sculpted-vr-locomotion-in-i-half-life-alyx-i-)
- **Half-Life: Alyx**: The gravity gloves add a lock-on step between selecting and pulling, each stage with its own sound, so the player and the game always agree on which object is coming. [VR Design Unpacked: The Incredible Details of 'Half-Life: Alyx'](https://www.roadtovr.com/these-details-make-half-life-alyx-unlike-any-other-vr-game-inside-xr-design/)

## Sources

- [Efficient Physics-Based Implementation for Realistic Hand-Object Interaction in Virtual Reality](https://doi.org/10.1109/VR.2018.8448284) (Markus Höll, Markus Oberweger, Clemens Arth, Vincent Lepetit, 2018). Driving virtual hands with physics so they collide and grasp believably while following tracking.
- [XR Grab Interactable: movement type Velocity Tracking](https://docs.unity3d.com/Packages/com.unity.xr.interaction.toolkit@3.0/manual/xr-grab-interactable.html) (Unity, 2024). The velocity-tracking approach for held objects, so they collide with the world instead of clipping.
- [Rigidbody.velocity and continuous collision detection](https://docs.unity3d.com/ScriptReference/Rigidbody-collisionDetectionMode.html) (Unity, 2024). Setting velocity in FixedUpdate and using continuous detection for fast-moving hands.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/physics-hands

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
