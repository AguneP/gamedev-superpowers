# Modular environment kits

A grid places pivots. It does not guarantee the meshes meet. With matching left-edge pivots, the next wall begins one grid step away. Subtract the mesh width from that step to find a gap or overlap.

## When to use it

Use repeatable walls, floor pieces and trims to build many rooms from a small kit.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Pick a grid unit and a consistent pivot corner. Make structural widths whole multiples of the unit. Test a straight run and a corner after import.

- **Unity:** Use grid snapping and inspect imported mesh bounds in world units.
- **Unreal:** Use translation snapping and check the imported pivot against the kit grid.
- **Godot:** Enable 3D transform snapping and align MeshInstance3D origins to a shared corner.

## Symptoms

- Seams between wall pieces
- Modular tiles overlap

## Mistakes to avoid

Snapping the origins while ignoring export scale or decorative trim that extends beyond the joint.

## In VR

Walk up to joints and inspect gaps at eye level.

## Shipped games

- **Skyrim**: Strict grid footprints, shared pivot conventions and a small team of level designers built over 150 distinct dungeons by snapping reusable kits and dressing seams with clutter. [Skyrim's Modular Approach to Level Design](http://blog.joelburgess.com/2013/04/skyrims-modular-level-design-gdc-2013.html)

## Sources

- [Architectural Modeling Guidelines](https://dev.epicgames.com/documentation/fortnite/architectural-modeling-guidelines-in-unreal-editor-for-fortnite) (Epic Games, Grid dimensions and pivots). See how a production kit defines consistent building dimensions.
- [Skyrim's Modular Approach to Level Design](http://blog.joelburgess.com/2013/04/skyrims-modular-level-design-gdc-2013.html) (Joel Burgess, 2013, Grid footprints, pivots & kit discipline). Bethesda's classic GDC breakdown of building hundreds of dungeons from disciplined modular kits.
- [Game Engine Architecture, 3rd ed.](https://www.gameenginebook.com/) (Jason Gregory (Naughty Dog), 2018, Chapter 16, World Editor & Level Assembly). Explains how engine world builders snap, instance and stream modular environment pieces.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/modular-kits
