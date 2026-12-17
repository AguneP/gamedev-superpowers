# Tunneling

Also called: bullet through paper, CCD, continuous collision detection, ContinuousDynamic, speculative CCD, projectiles pass through walls, fast objects through walls, swept collision, sweep test, thin wall, continuous_cd, falling through the floor.

A bullet at 400 m/s covers almost 7 meters between two 60 Hz frames. A 20 cm wall fits easily inside that step, so the game checks before it, checks after it and never sees the contact. The dots in the demo are physics steps. The top lane only tests the dots. The bottom lane sweeps the line between them and finds the wall.

**Read first** [Continuous Collision](https://box2d.org/files/ErinCatto_ContinuousCollision_GDC2013.pdf) by Erin Catto (Box2D). The practical view from the Box2D author: time of impact (TOI), conservative advancement, sub-stepping, and the trade-offs each made in shipped games (Diablo 3).

## When to use it

Compare the distance per step with the thinnest thing the object can hit. If the distance is larger, you need a sweep. Bullets, thrown weapons, racing cars and falling characters often do. Use a ray for something tiny and a sphere or capsule for something with width.

## When not to use it

Don't turn on continuous detection for every body, and don't thicken walls and hope. First compute speed x step time for the fastest object (for example speed * Time.fixedDeltaTime) and compare it with the thinnest collider it can meet; if the step is under about half that thickness, normal detection is fine and CCD only costs time. Instant-hit weapons should use a raycast, not a fast rigidbody, and a game that moves things one tile or pixel at a time has nothing to tunnel through.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Sweep fast objects instead of testing positions: cast a ray or shape from the previous position to the next one and stop at the first hit. Where a sweep is not possible, sub-step until each move is shorter than half the size of the object. Enable continuous collision detection on fast rigidbodies.

- **Unity:** Rigidbody.collisionDetectionMode = ContinuousDynamic (sweep) or ContinuousSpeculative. For projectiles, Physics.Raycast/SphereCast from last to current position instead of a rigidbody.
- **Unreal:** BodyInstance > Use CCD (bUseCCD). For kinematic movement use SetActorLocation(..., bSweep=true) or a SweepSingleByChannel.
- **Godot:** RigidBody3D.continuous_cd = true; for bullets, use a RayCast3D or ShapeCast3D along the motion.

## Symptoms

- bullets or fast objects pass through walls
- thin colliders are ignored at high speed
- it only happens at low frame rates

## Mistakes to avoid

Turning on continuous detection for every object, when only a few are fast and it costs more. Making the walls thicker and hoping, which breaks again when someone raises the bullet speed. Sweeping with a ray for a wide object, so its edge clips through a corner. Moving an object by setting its position directly, which skips the physics engine's own sweep.

## Check that it worked

Write a test that fires a body at the thinnest wall in the scene at 2x and 10x the game's top speed, at fixed steps of 1/30, 1/60 and 1/144 s, 100 runs each, and assert that zero runs end on the far side. Log speed * dt next to the wall thickness for the fastest objects; the ratio should stay under 0.5 for bodies without CCD. Compare physics time in the profiler with CCD on and off for N fast bodies (try 50 and 500) to confirm you only enabled it where it was needed.

## In VR

Hand-held weapons reach 10+ m/s in a swing and move between frames by more than their own thickness. Enable CCD on held items and tracked hand colliders, and sweep blade edges between frames for slicing and stabbing.

## Shipped games

- **Celeste / TowerFall**: Splitting the world into Solids and Actors that move pixel by pixel keeps platformer collision tight and stops objects passing through walls. [Celeste & TowerFall Physics](https://maddymakesgames.com/articles/celeste_and_towerfall_physics)

## Sources

- [Continuous Collision](https://box2d.org/files/ErinCatto_ContinuousCollision_GDC2013.pdf) (Erin Catto (Box2D), 2013). The practical view from the Box2D author: time of impact (TOI), conservative advancement, sub-stepping, and the trade-offs each made in shipped games (Diablo 3).
- [Real-Time Collision Detection](https://realtimecollisiondetection.net/) (Christer Ericson, 2004, §5.5 Dynamic Intersection Tests (swept spheres, moving AABBs, interval halving)). The exact tests behind a sweep: what to compute when the object moves between frames.
- [Continuous collision detection (CCD)](https://docs.unity3d.com/Manual/ContinuousCollisionDetection.html) (Unity Manual, 2024). Explains the difference between sweep-based and speculative CCD in PhysX and which body types each covers.
- [Speculative Contacts — a continuous collision engine approach](https://www.wildbunny.co.uk/blog/2011/03/25/speculative-contacts-an-continuous-collision-engine-approach-part-1/) (Paul Firth, 2011). Clear explanation of speculative contacts, the cheap CCD most engines now offer, with its ghost-collision failure mode.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/tunneling

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
