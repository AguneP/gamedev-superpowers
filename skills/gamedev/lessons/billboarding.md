# Billboarding

Also called: billboard, billboard sprites, camera-facing, face camera, look at camera, Y-axis billboard, axial billboard, Sprite3D, Label3D, MaterialBillboardComponent, health bar above head, cylindrical billboard.

A flat picture that always turns to face you. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/billboarding/

## Symptoms

- health bars or name tags unreadable from some angles
- trees made of quads look flat or turn edge-on
- sprites roll strangely
- labels lag or wobble when the camera turns

## Use it when

Use it for names, health bars, damage numbers, smoke, sparks and distant trees. Use a real mesh when the player can walk right around the object or look straight down on it, because the turning becomes obvious.

## Not when

Don't billboard anything the player can walk around, look straight down on or inspect up close: props, characters in a 3D game, thick foliage. A real mesh, or a sprite with several viewing angles, reads better. Don't build a billboard system for a handful of labels, because the engine already has one (Godot `billboard_mode`, Unity particle render mode, Unreal's widget component in screen space). For hundreds of health bars, use one batched or instanced draw or a screen-space UI layer instead of a script on every label.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Update order: turning before the camera moves leaves every card one frame behind.
- Axes allowed to turn: all of them for a label, only the vertical one for a tree.
- Position or rotation: aiming at the camera position fans cards out, copying its rotation keeps them parallel.
- Screen size: a minimum size in pixels keeps distant names readable.
- Shading: a card lit by its own flat normal changes brightness as it turns.
- Shadows: a card facing the camera can be edge-on to the sun and lose its shadow.
- Sorting: transparent cards sort by center and pop where they overlap.

## Targets and checks

Orbit the camera 360° around a label and look straight down on it, taking a screenshot every 45°: the text must never mirror, and an upright (axial) billboard must stay vertical when the camera looks down. Each frame, after the camera update, log the angle between the billboard's forward and the camera's forward; it should be under 0.01°, and a value that grows with camera speed means the billboard runs one frame late. In VR, roll your head 30° and confirm name tags stay level. Stress test with 500 labels and compare frame time with and without them. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

For labels, copy the camera's world rotation to the quad after the camera has moved this frame. For trees and character sprites, take the direction to the camera, remove its vertical part and turn around the up axis only. Check which side of your card is visible, +Z or -Z, before you compute the yaw. When the camera is almost straight above, keep the last yaw. In VR, turn toward the head position and ignore head roll.

- **Unity:** Simplest: `transform.rotation = cam.transform.rotation` in LateUpdate. Axial: rotate only around Y. Particles: Renderer > Render Mode = Billboard / Vertical Billboard.
- **Unreal:** MaterialBillboardComponent, or camera-facing via World Position Offset in the material. Niagara sprites have Facing Mode and Alignment options.
- **Godot:** BaseMaterial3D `billboard_mode` (Enabled / Y-Billboard / Particle). Turn on `billboard_keep_scale`, or the scale of the node is lost. Label3D and Sprite3D have a `billboard` property.

## Traps

Updating billboards before the camera, which leaves every label one frame behind. Writing a world rotation into the local rotation of a child, so the label inherits the character's turn a second time. Letting a label keep shrinking with distance until nobody can read it. Copying head roll in VR, where tilting your head makes every name tag tilt too.

## In VR

Face the camera POSITION (look-at), not the camera rotation, or labels roll when the player tilts their head. Stereo shows that billboards are flat within a few meters, so use real meshes or impostors for anything near.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Billboards](http://www.opengl-tutorial.org/intermediate-tutorials/billboards-particles/billboards/) (opengl-tutorial.org). Four ways to do it with code, including one that turns only around the vertical axis for trees and lamps.
- [DOOM source: r_things.c — sprite rotations](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/r_things.c) (id Software, 1997). Picks one of 8 sprite rotations from the angle between viewer and monster, faking 3D characters with 2D images.
- [Octahedral Impostors](https://shaderbits.com/blog/octahedral-impostors) (Ryan Brucks, 2018). The modern step beyond billboards for distant props: capture many views into an atlas and blend between them.
- [Billboard Renderer component reference](https://docs.unity3d.com/Manual/class-BillboardRenderer.html) (Unity Technologies). Engine-side billboarding used for SpeedTree-style distant trees.
- [Spherical Billboards and their Application to Rendering Explosions](https://graphicsinterface.org/proceedings/gi2006/gi2006-8) (Tamás Umenhoffer, László Szirmay-Kalos, Gábor Szijártó, 2006). Treats each particle card as a sphere in the pixel shader, against the hard cut where a billboard meets geometry and the pop when the camera flies into smoke.

Shipped games:

- **DOOM (1993)**: To hit 35 Hz on a 386, DOOM uses 16.16 fixed-point integers and lookup tables (finesine, tantoangle) in place of floating point and trig calls. It fakes lighting by picking a darker palette row (COLORMAP) with distance, and draws monsters as one of 8 sprite angles. [DOOM Open Source Release](https://github.com/id-Software/DOOM)
