# Balance and recovery

Also called: get-up animation, ragdoll recovery, pose snapshot, stumble, balance controller, SIMBICON, stance foot.

Catch a stumble or stand up from the pose where you landed. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/balance-and-recovery/

## Symptoms

- ragdoll stands up through a low ceiling
- get-up animation pops or faces the wrong way
- character stands up while still sliding

## Use it when

Use recovery when the player survives a knockdown. For a small push, test whether a step within reach can catch the body before committing to a fall.

## Not when

Skip recovery for permanent knockouts. Never use a timer alone to decide a sliding or airborne body can stand.

## Targets and checks

Test face-up, face-down and side landings, a moving platform, a low beam and another hit during recovery. Record the first-frame pelvis displacement and heading change. A blocked stand must leave the movement capsule disabled. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

While supported, feed center-of-mass offset and velocity relative to the stance foot into a bounded swing-foot correction. Start with step = offset + speed * sqrt(h / g), where h is the height of the center of mass (about 0.3 s for an adult), and clamp it to the reach of the leg. Switch to a fall when no reachable step can restore support. Require ground contact and 0.5 s below a speed threshold (start at 0.3 m/s) relative to the ground, including angular motion. Choose the get-up side from a calibrated chest axis. Validate the standing capsule and path. Save the world pose before disabling physics, align the root to the landing heading and rebase the saved pose under it. Blend into the matching get-up clip over about 0.3 s. Recheck clearance before enabling movement. Interrupt on a new hit.

- **Unity:** Sample Rigidbody poses before switching control. Use Physics.CheckCapsule with an environment mask at the proposed standing transform. Blend from cached local rotations with a Playable or an animation job.
- **Unreal:** Call Save Pose Snapshot before ending simulation. Align the capsule with the landing pose, then blend the Pose Snapshot node into the get-up montage. Capture and play back at compatible skeletal LODs.
- **Godot:** Cache the final Skeleton3D bone poses after physical modifiers run. Test the standing shape with a physics query excluding the character. Blend from the cached pose while restoring the animation tree.

## Traps

At the top of a jump the body can be momentarily slow. Require support as well as low speed. The movement capsule may still face the old direction. Choose the clip from the chest and keep the previous choice near a side landing. Moving the root without rebasing the mesh applies the correction twice.

## In VR

Keep the view under head tracking throughout recovery. Restore movement only after the standing space is clear.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Animation Pose Snapshot](https://dev.epicgames.com/documentation/unreal-engine/animation-pose-snapshot-in-unreal-engine) (Epic Games, 2026). Follow the Blueprint example from a simulated fall through a saved pose into a get-up montage. Check which bones the current level of detail captures.
- [SIMBICON: Simple Biped Locomotion Control](https://www.cs.ubc.ca/~van/papers/Simbicon.htm) (KangKang Yin, Kevin Loken, Michiel van de Panne, 2007). A small state machine of target poses, each joint tracking its target with a PD controller, plus balance feedback on the swing hip. The clearest account of how a pose-following body stays on its feet; gains kp = 300 and kd = 30 are given.
- [Physics.CheckCapsule](https://docs.unity.com/en-us/engine/6000.0/script-reference/unityengine/physics/checkcapsule) (Unity Technologies, 2026). Test the proposed standing capsule for overlaps and filter out the character’s own colliders.
- [Diablo 3 Ragdolls](https://media.gdcvault.com/gdc2012/slides/Programming%20Track/Catto_Erin_Diablo%203%20Ragdolls.pdf) (Erin Catto, 2012). Slides 35–40 show how Blizzard handled mismatched joint limits, sampled linear and angular velocities from animation and dealt with limbs caught in terrain.
- [Capture Point: A Step toward Humanoid Push Recovery](https://doi.org/10.1109/ICHR.2006.321385) (Jerry Pratt, John Carff, Sergey Drakunov, Ambarish Goswami, 2006). Where a pushed body has to put its foot to come to rest, worked out from a simple inverted pendulum. It gives you a first value for the step before you tune it.

Shipped games:

- **Grand Theft Auto IV**: NaturalMotion confirmed that GTA IV used Euphoria to synthesize character motion at runtime. Try shoving your own character first on a planted foot and then in mid-stride. Watch which foot can catch the fall. [Product: Grand Theft Auto IV Using NaturalMotion's Euphoria](https://www.gamedeveloper.com/game-platforms/product-i-grand-theft-auto-iv-i-using-naturalmotion-s-euphoria)
- **Diablo III**: Blizzard sampled two animation frames to recover each body’s linear and angular velocity. Spin a character through the switch and track a hand to spot any break in its arc. [Diablo 3 Ragdolls](https://media.gdcvault.com/gdc2012/slides/Programming%20Track/Catto_Erin_Diablo%203%20Ragdolls.pdf)
