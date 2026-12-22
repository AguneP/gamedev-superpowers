# Physical hit reactions

Also called: partial ragdoll, flinch, hit reaction, impact point, physics blend weight, GTA VI, GTA 6, Grand Theft Auto VI.

Let a shoulder take a hit while the feet keep moving. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/physical-hit-reactions/

## Symptoms

- shoulder hit makes the whole character collapse
- legs stop walking during a hit reaction
- second hit snaps the arm back to its starting pose

## Use it when

Use a partial reaction when aiming, walking or sitting must survive a contact. Use a full fall when the impact should break that action.

## Not when

Use an additive animation for a cheap repeatable flinch. Switch to a full fall when the character loses support.

## Targets and checks

Compare the untouched walk with a shoulder hit at the same clip time. Check that pelvis and foot transforms match the walk, the shoulder yields and a second hit during the fade adds one impulse without resetting the limb. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Choose a branch from the contact and the action being performed. Keep the movement root and legs animated. Initialize newly dynamic bodies with the current poses and velocities. Apply one world-space impulse at the contact per hit. Raise the physics weight to 1 over about 0.04 s, hold it for about 0.12 s, then drive the branch back to its target while the weight fades to 0 over about 0.25 s, and stop simulation when it gets there. A new hit cancels the fade and restarts the hold from the current weight. Preserve existing velocities on repeat hits. Keep the damage event independent of the visual blend.

- **Unity:** Set the selected rigidbodies dynamic before calling AddForceAtPosition with ForceMode.Impulse and a world-space contact. Keep the animated targets separate from the simulated transforms.
- **Unreal:** Use Set All Bodies Below Simulate Physics on the chosen branch. Include the hit bone, apply the impulse at its contact and fade the physics blend weight back to zero before stopping simulation.
- **Godot:** Give PhysicalBoneSimulator3D an explicit list of the bones to simulate. Exclude the movement body with physical_bones_add_collision_exception and fade the modifier influence on return.

## Traps

A force applied every render frame makes a hit stronger at higher frame rates. Consume the event once. A contact far outside the collider creates an exaggerated twist. Pinning the parent in world space leaves the shoulders behind when the character walks.

## In VR

Apply reactions to remote avatars. Preserve tracked head and hand poses for the local player.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Ragdoll System (Godot manual)](https://docs.godotengine.org/en/stable/tutorials/physics/ragdoll_system.html) (Godot Engine contributors, 2026). Create Physical Skeleton, PhysicalBone3D joints and partial ragdolls with PhysicalBoneSimulator3D, including the default pin joint that 'crumples' until you set cone and hinge limits.
- [Rigidbody.AddForceAtPosition](https://docs.unity.com/en-us/engine/6000.0/script-reference/unityengine/rigidbody/addforceatposition) (Unity Technologies, 2026). Applying a force away from the center also creates torque. A point far outside the body can generate excessive spin.
- [Creating and applying a Physical Animation Profile](https://dev.epicgames.com/documentation/en-us/unreal-engine/creating-a-physical-animation-profile-in-unreal-engine) (Epic Games, 2026). Epic's own recipe for a powered ragdoll: assign bodies to a profile, start from 1000, 100, 1000, 100, 0, 0, then apply it below a bone together with Set All Bodies Below Simulate Physics.
- [Physics Driven Ragdolls and Animation at EA: From Sports to Star Wars](https://www.gdcvault.com/play/1025210/Physics-Driven-Ragdolls-and-Animation) (Jalpesh Sachania, 2018). Frostbite’s production tradeoffs for following animation, responding to collisions and sending feedback to the animation system.
- [How ‘Grand Theft Auto VI’ pushes the boundaries of video game physics](https://www.thestar.com.my/tech/tech-news/2026/11/21/how-grand-theft-auto-vi-pushes-the-boundaries-of-video-game-physics) (Niamh Ordner, 2026). Squirrel Eiserloh describes how a passenger reacts to a car impact. He is an outside observer. Use his example to study overlapping movements, without inferring which middleware Rockstar used.

Shipped games:

- **Grand Theft Auto VI**: In an independent analysis of GTA VI, Squirrel Eiserloh describes occupants reacting to vehicle motion. Watch the shoulders relative to the seat. That motion is a useful target for a layered reaction. The analysis does not identify Rockstar’s ragdoll middleware. [How ‘Grand Theft Auto VI’ pushes the boundaries of video game physics](https://www.thestar.com.my/tech/tech-news/2026/11/21/how-grand-theft-auto-vi-pushes-the-boundaries-of-video-game-physics)
