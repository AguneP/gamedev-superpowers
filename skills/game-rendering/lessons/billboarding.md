# Billboarding

Also called: billboard, billboard sprites, camera-facing, face camera, look at camera, Y-axis billboard, axial billboard, Sprite3D, Label3D, MaterialBillboardComponent, health bar above head, cylindrical billboard.

A health bar is a flat rectangle. Walk around it and it shrinks to a line, then shows its back with the name reversed. A billboard fixes this by turning the rectangle toward the camera every frame. There are two common versions. Text and effects copy the camera's rotation, so they stay flat to the screen. Trees and characters turn only around the vertical axis, so they do not lean back when you look down on them.

**Read first** [Octahedral Impostors](https://shaderbits.com/blog/octahedral-impostors) by Ryan Brucks. The modern step beyond billboards for distant props: capture many views into an atlas and blend between them.

## When to use it

Use it for names, health bars, damage numbers, smoke, sparks and distant trees. Use a real mesh when the player can walk right around the object or look straight down on it, because the turning becomes obvious.

## When not to use it

Don't billboard anything the player can walk around, look straight down on or inspect up close: props, characters in a 3D game, thick foliage. A real mesh, or a sprite with several viewing angles, reads better. Don't build a billboard system for a handful of labels, because the engine already has one (Godot `billboard_mode`, Unity particle render mode, Unreal's widget component in screen space). For hundreds of health bars, use one batched or instanced draw or a screen-space UI layer instead of a script on every label.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

For labels, copy the camera's world rotation to the quad after the camera has moved this frame. For trees and character sprites, take the direction to the camera, remove its vertical part and turn around the up axis only. In VR, turn toward the head position and ignore head roll.

- **Unity:** Simplest: `transform.rotation = cam.transform.rotation` in LateUpdate. Axial: rotate only around Y. Particles: Renderer > Render Mode = Billboard / Vertical Billboard.
- **Unreal:** MaterialBillboardComponent, or camera-facing via World Position Offset in the material. Niagara sprites have Facing Mode and Alignment options.
- **Godot:** BaseMaterial3D `billboard_mode` (Enabled / Y-Billboard / Particle). Label3D and Sprite3D have a `billboard` property.

## Symptoms

- health bars or name tags unreadable from some angles
- trees made of quads look flat or turn edge-on
- sprites roll strangely

## Mistakes to avoid

Updating billboards before the camera, which leaves every label one frame behind. Writing a world rotation into the local rotation of a child, so the label inherits the character's turn a second time. Letting a label keep shrinking with distance until nobody can read it. Copying head roll in VR, where tilting your head makes every name tag tilt too.

## Check that it worked

Orbit the camera 360° around a label and look straight down on it, taking a screenshot every 45°: the text must never mirror, and an upright (axial) billboard must stay vertical when the camera looks down. Each frame, after the camera update, log the angle between the billboard's forward and the camera's forward; it should be under 0.01°, and a value that grows with camera speed means the billboard runs one frame late. In VR, roll your head 30° and confirm name tags stay level. Stress test with 500 labels and compare frame time with and without them.

## In VR

Face the camera POSITION (look-at), not the camera rotation, or labels roll when the player tilts their head. Stereo shows that billboards are flat within a few meters, so use real meshes or impostors for anything near.

## Shipped games

- **DOOM (1993)**: To hit 35 Hz on a 386, DOOM uses 16.16 fixed-point integers and lookup tables (finesine, tantoangle) in place of floating point and trig calls. It fakes lighting by picking a darker palette row (COLORMAP) with distance, and draws monsters as one of 8 sprite angles. [DOOM Open Source Release](https://github.com/id-Software/DOOM)

## Sources

- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) (Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018, §13.6 Billboarding (screen-aligned, world-oriented, axial), §13.6.2 Impostors). Defines each billboard type and when to use which; the axial case covers trees and the world-oriented case covers text.
- [Octahedral Impostors](https://shaderbits.com/blog/octahedral-impostors) (Ryan Brucks, 2018). The modern step beyond billboards for distant props: capture many views into an atlas and blend between them.
- [Billboard Renderer component](https://docs.unity3d.com/Manual/class-BillboardRenderer.html) (Unity, 2024). Engine-side billboarding used for SpeedTree-style distant trees.
- [DOOM source: r_things.c — sprite rotations](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/r_things.c) (id Software, 1997). Picks one of 8 sprite rotations from the angle between viewer and monster, faking 3D characters with 2D images.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/billboarding

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
