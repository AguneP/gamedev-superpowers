# World scale and IPD

Also called: IPD, interpupillary distance, VR scale, giant feeling, miniature world effect, World to Meters, VR world scale, stereo separation, tracking origin, floor level origin, XR Origin, world_scale.

In VR the player judges size and distance with both eyes: the closer an object, the more the two eyes turn inward to look at it. The engine renders the two views from cameras that are one IPD (interpupillary distance, about 63 mm on average) apart. If the virtual eyes are further apart than the player's real ones, the world looks small, like a dollhouse; if they are closer together, the player feels tiny in a giant world. That is why 1 unit must equal 1 meter in the art, and why the camera rig must not be scaled. The headset's IPD and the tracked floor height come from the runtime, so never hard-code them.

**Read first** [The Perception of Egocentric Distances in Virtual Environments: A Review](https://doi.org/10.1145/2543581.2543590) by Rebekka S. Renner, Boris M. Velichkovsky, Jens R. Helmert. What makes distances look wrong in VR (camera separation, FOV, rendering quality) and how much each matters.

## When to use it

Always in VR. Deliberate exceptions, like playing as a giant or a mouse, change the world scale (or the camera separation) on purpose and keep it constant.

## When not to use it

Never scale the XR rig or camera to make the player taller or shorter, hard-code an IPD of 64 mm, or add a fixed eye height on top of a floor-level origin. For a giant or a mouse, change the world scale deliberately and keep it constant. If testers say the world looks like a dollhouse or that they feel tiny, the cause is camera separation or art scale, so fix those instead of compensating with the rig.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Author the world at 1 unit = 1 meter, never scale the XR rig or camera to make the player bigger or smaller (scale the world deliberately instead, and only as a design choice), use the runtime's eye poses for the IPD, use the floor-level tracking origin so the player's real height is used, and check doors (2 m), tables (0.75 m) and steps in the headset with a known reference object.

- **Unity:** Model at 1 unit = 1 m. XR Origin with Tracking Origin Mode = Floor; never scale the XR Origin's camera; eye poses (and IPD) come from the XR provider.
- **Unreal:** World to Meters (default 100, i.e. 1 uu = 1 cm) in World Settings; changing it scales the player's perceived size. Use Floor tracking origin (SetTrackingOrigin).
- **Godot:** 1 unit = 1 m; XROrigin3D.world_scale exists for deliberate scaling; use the floor reference space.

## Symptoms

- the world looks like a dollhouse
- player feels like a giant or a child
- objects look the wrong distance away
- seated and tall players see the floor at the wrong height

## Mistakes to avoid

Scaling the camera rig to fix 'the player is too short'. Importing art in centimetres or inches into a meters engine. Adding a fixed eye height on top of a floor-level origin, so seated or tall players see the world from the wrong height. Hard-coding 64 mm between the cameras.

## Check that it worked

Print at startup: rig scale (assert 1, 1, 1), world scale (Unreal World to Meters 100), tracking origin (floor), and the IPD read from the runtime in mm (assert it is between 50 and 75 and not a constant). Assert camera height equals the tracked head height within 2 cm for a standing and a seated session. Measure imported asset bounds: a door should be about 2 m and a table about 0.75 m within 5%. In the headset, stand next to a known 1.8 m reference object.

## In VR

Quest and PSVR2 have physical IPD adjustment and report the eye poses through the runtime; PC headsets vary. Test with a 2 m door and a 0.75 m table next to a real one.

## Shipped games

- **Half-Life: Alyx**: Valve iterated on teleport and continuous movement, using height changes and audio cues to make comfortable locomotion still feel like Half-Life. [How height, audio cues, and trust sculpted VR locomotion in Half-Life: Alyx](https://www.gamedeveloper.com/design/how-height-audio-cues-and-trust-sculpted-vr-locomotion-in-i-half-life-alyx-i-)

## Sources

- [The Perception of Egocentric Distances in Virtual Environments: A Review](https://doi.org/10.1145/2543581.2543590) (Rebekka S. Renner, Boris M. Velichkovsky, Jens R. Helmert, 2013). What makes distances look wrong in VR (camera separation, FOV, rendering quality) and how much each matters.
- [Variation and Extrema of Human Interpupillary Distance](https://doi.org/10.1117/12.529999) (Neil A. Dodgson, 2004). The measured range of adult IPD (roughly 50–75 mm, mean ~63 mm), and why one fixed value fits nobody.
- [XR Origin and tracking origin mode](https://docs.unity3d.com/Packages/com.unity.xr.core-utils@2.3/manual/xr-origin.html) (Unity, 2024). Floor vs device origin, camera offset, and why the rig should not be scaled.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/world-scale-ipd

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
