# Kinematic character movement

Also called: collide and slide, kinematic controller, skin width.

Keep moving along a wall when a step is blocked. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/kinematic-controller/

## Symptoms

- A character speeds up parallel to walls after a late collision
- The player sticks to a flat wall while moving diagonally

## Do not use it when

Use a dynamic body when free tumbling and impulse exchange are essential.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Sweep a capsule along the desired displacement. Advance to contact minus skin, clip the remainder against blocking normals and bound retries. Resolve initial overlap separately.

- **Unity:** Pass a displacement to CharacterController.Move.
- **Unreal:** Compare SafeMoveUpdatedComponent and SlideAlongSurface.
- **Godot:** Inspect slide collisions after move_and_slide.

## Traps

A tiny stand-off helps avoid repeated zero-distance hits. It cannot rescue a character spawned inside solid geometry.

## Check that it worked

Drive diagonally into a wall and then a corner. Assert no penetration, preserved tangential distance and finite iterations.

## In VR

Resolve the locomotion base without forcibly snapping tracked head rotation.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Quake III Arena bg_slidemove.c](https://raw.githubusercontent.com/id-Software/Quake-III-Arena/master/code/game/bg_slidemove.c) (id Software). Trace plane clipping, crease handling and the step alternative.
- [Character Controllers](https://docs.nvidia.com/gameworks/content/gameworkslibrary/physx/guide/Manual/CharacterControllers.html) (NVIDIA PhysX). Check sliding, contact offset, slopes and step handling.
- [Using CharacterBody2D/3D](https://docs.godotengine.org/en/stable/tutorials/physics/using_character_body_2d.html) (Godot Engine). Compare individual motion queries with the built-in sliding loop.

Shipped games:

- **Quake III Arena**: The movement code clips velocity against contact planes. When two planes block the player it tries their crease, preserving motion along the corner. [Quake III Arena bg_slidemove.c](https://raw.githubusercontent.com/id-Software/Quake-III-Arena/master/code/game/bg_slidemove.c)
