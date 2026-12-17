# Modular environment kits

Also called: modular level kit, snap grid, kitbashing, grid snapping, pivot placement, modular walls, modular assets, seams between meshes, gaps between walls, wall pieces, modular architecture kit, ProBuilder.

A grid places pivots. It does not guarantee the meshes meet. With matching left-edge pivots, the next wall begins one grid step away. Subtract the mesh width from that step to find a gap or overlap.

**Read first** [Architectural Modeling Guidelines](https://dev.epicgames.com/documentation/fortnite/architectural-modeling-guidelines-in-unreal-editor-for-fortnite) by Epic Games. See how a production kit defines consistent building dimensions.

## When to use it

Use repeatable walls, floor pieces and trims to build many rooms from a small kit.

## When not to use it

Don't build a modular kit for a one-off scene, a small game with a few unique rooms, or organic, irregular spaces: unique meshes are faster there. Kits suit walls, floors, corridors and trims, not hero props. If the pieces don't share a pivot corner and scale yet, fix that before making more of them. Start with five to ten pieces and a test room, then grow the kit.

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

## Check that it worked

Write a script that loads every kit mesh and prints its bounds in world units, flagging any size that is not a whole multiple of the grid unit (tolerance 0.001) or any pivot that is not at the agreed corner. Build a test room with a straight run of 20 pieces and every corner type, and assert the gap between neighbouring bounds is 0 ± 0.001. Put a bright unlit colour behind the walls and take a screenshot to expose gaps and light leaks. Import a 1 m reference piece and confirm it measures 1 m after export scale.

## In VR

Walk up to joints and inspect gaps at eye level.

## Shipped games

- **Skyrim**: Strict grid footprints, shared pivot conventions and a small team of level designers built over 150 distinct dungeons by snapping reusable kits and dressing seams with clutter. [Skyrim's Modular Approach to Level Design](http://blog.joelburgess.com/2013/04/skyrims-modular-level-design-gdc-2013.html)

## Sources

- [Architectural Modeling Guidelines](https://dev.epicgames.com/documentation/fortnite/architectural-modeling-guidelines-in-unreal-editor-for-fortnite) (Epic Games, Grid dimensions and pivots). See how a production kit defines consistent building dimensions.
- [Skyrim's Modular Approach to Level Design](http://blog.joelburgess.com/2013/04/skyrims-modular-level-design-gdc-2013.html) (Joel Burgess, 2013, Grid footprints, pivots & kit discipline). Bethesda's classic GDC breakdown of building hundreds of dungeons from disciplined modular kits.
- [Game Engine Architecture, 3rd ed.](https://www.gameenginebook.com/) (Jason Gregory (Naughty Dog), 2018, Section 15.4 The Game World Editor). Explains how engine world builders snap, instance and stream modular environment pieces.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/modular-kits

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
