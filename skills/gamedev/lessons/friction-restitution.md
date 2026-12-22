# Friction and restitution

Also called: Coulomb friction, coefficient of restitution, contact impulse.

Separate sliding from bouncing. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/friction-restitution/

## Symptoms

- everything slides around as if on ice
- my ball does not bounce even with bounciness at 1
- A block with restitution 0.5 rebounds a quarter of its drop height
- A resting ball keeps bouncing a few millimeters off the floor
- changing the floor's friction does nothing

## Not when

Friction cannot stop a ball that rolls without slipping. Use rolling resistance or angular damping for that. For a character's own acceleration and stopping, move it with code and leave friction at 0.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Combine mode: it decides whether the floor, the object or both set the result
- Bounce threshold: raise it to stop chatter, lower it when small drops should bounce
- Damping: it steals speed in the air too, so check it before blaming friction
- Contact shape: a box on many small colliders catches on their edges and looks like high friction
- Mass: it does not change how far a sliding object goes, because friction grows with it

## Targets and checks

Turn damping off. Drop a nonrotating block from 1 m at restitution 0.5 and measure a rebound of roughly 0.25 m (0.23 to 0.27 is normal, because the step rarely lands on the exact contact). Slide a block at 5 m/s on friction 0.4: it must stop after about 3.2 m, which is v * v / (2 * friction * g), and twice the friction must halve that. Leave a ball alone for 10 s: it must end at rest. Repeat with a different material on the floor to check the combine rule. Runnable recipes: [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Give each material a friction and a restitution, and write down how a pair combines: Box2D takes the square root of the product for friction and the larger value for restitution. For each contact, read the closing speed vn before solving. Aim for a normal speed of restitution * |vn| when |vn| is above a threshold (start at 1 m/s), and 0 below it, so resting objects stop bouncing. Accumulate the normal impulse and keep it at 0 or above. Then find the impulse that would stop the sliding, add it to the accumulated friction impulse and clamp that total to plus or minus friction * normal impulse. Start everything at friction 0.6 and restitution 0, then change only what should feel different, such as ice and rubber. Log both impulses.

- **Unity:** A Physics Material asset (PhysicsMaterial in code) has Dynamic and Static Friction (0.6 by default), Bounciness (0) and the modes Friction Combine and Bounce Combine (Average). Set the same mode on both materials, because when they differ Unity picks one of the two. Below Project Settings > Physics > Bounce Threshold (2 m/s by default) nothing bounces.
- **Unreal:** A Physical Material has Friction, Restitution and an override for each combine mode (Average by default). The project-wide values are in Project Settings > Engine > Physics: Friction Combine Mode, Restitution Combine Mode and Bounce Threshold Velocity, which is in cm/s.
- **Godot:** Put a PhysicsMaterial in physics_material_override on both bodies and set friction (1 by default) and bounce (0). The lower friction wins, unless a body is marked rough. Bounces add up, unless one is marked absorbent. With Jolt, nothing bounces below physics/jolt_physics_3d/simulation/bounce_velocity_threshold (1 m/s).

## Traps

Clamping each friction correction independently can spend the friction budget several times. Clamp the total tangent impulse against the total normal impulse. Tuning only one of the two materials surprises people: a bouncy ball on a floor with no bounce can lose half its rebound or keep all of it, depending on how the engine combines the pair.

## In VR

Test thrown props against grab release speeds.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Box2D documentation: Simulation](https://box2d.org/documentation/md_simulation.html) (Erin Catto, 2024). The sections on friction and restitution are a few paragraphs each: what each number means, how two materials combine and why slow hits do not bounce.
- [Fast and Simple Physics using Sequential Impulses](https://box2d.org/files/ErinCatto_SequentialImpulses_GDC2006.pdf) (Erin Catto (Crystal Dynamics), 2006). The talk that defined the Box2D solver: apply one impulse per constraint, repeat, clamp the accumulated impulse, warm start. Short, and the reasoning for each choice is on the slides.
- [Rigid Body Collision](https://docs.nvidia.com/gameworks/content/gameworkslibrary/physx/guide/Manual/RigidBodyCollision.html) (NVIDIA PhysX). Compare broad phases and inspect the material rules for friction and bounce.
