# Animation blending and IK

Also called: blend tree, blend space, inverse kinematics, foot IK, foot placement, two bone IK, FABRIK, Animation Rigging, Control Rig, AnimationTree, foot sliding.

Animation blending mixes two or more clips by weight, such as walk and run by the character's speed, so speed changes do not pop from one pose to another. A blend tree or blend space picks the weights from parameters every frame, and crossfades smooth the change between unrelated clips. Clips are authored on flat ground, so on stairs and slopes the feet float or sink. Inverse kinematics fixes that: it starts from where the foot must be, found by a raycast down to the ground, and solves the hip, knee and ankle angles to reach it, while the pelvis lowers to let the lower foot touch.

**Read first** [FABRIK: A fast, iterative solver for the Inverse Kinematics problem](https://doi.org/10.1016/j.gmod.2011.05.003) by Andreas Aristidou, Joan Lasenby. A simple, fast IK solver for chains, widely used for feet, hands and spines in games.

## When to use it

Blending for every locomotion set and for transitions between actions. Foot IK for any character that walks on uneven ground; hand IK for holding weapons with two hands and touching handles or walls.

## When not to use it

Do not add foot IK for flat ground, a side-view or top-down camera where feet are small or hidden, or characters far from the camera. Each foot costs a raycast and a solve every frame, so limit it by distance or significance for crowds rather than running it for 100 NPCs. Do not blend clips whose footfalls do not line up by lengthening the blend; fix the clips or sync them by normalized time. The signal that you need IK is feet floating or sinking on stairs and slopes.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Drive locomotion with a 1D or 2D blend space on speed (and direction), with clips that share foot timing (synchronized by normalized time); on top, run two-bone foot IK: raycast from above each foot to the ground, set the IK target to hit point + foot height and align to the hit normal, lower the pelvis by the larger foot offset, and fade IK weight out when the foot is in the air or the character is moving fast.

- **Unity:** Animator blend trees; Animator IK pass (OnAnimatorIK, SetIKPosition) or the Animation Rigging package (Two Bone IK constraint).
- **Unreal:** Blend Spaces and the AnimGraph; Control Rig or Leg IK / Two Bone IK nodes; IK Rig for retargeting.
- **Godot:** AnimationTree with BlendSpace1D/2D; IKModifier3D nodes since 4.6 (TwoBoneIK3D for legs and arms, plus ChainIK3D, FABRIK3D and others); SkeletonIK3D is deprecated.

## Symptoms

- feet float or sink on stairs and slopes
- character pops between walk and run
- feet slide while walking
- hands do not touch the weapon grip

## Mistakes to avoid

Blending clips with different stride timing (feet cross and slide). Raycasting from the animated foot, which is already under the ground. Forgetting to lower the pelvis, so one leg over-stretches. Running foot IK at full weight while jumping. No damping, so the feet jitter on noisy collision.

## Check that it worked

Walk a test course with stairs, a 30 degree slope and flat ground. Log the gap between each planted foot and the ground and assert it is under about 2 cm, the planted foot's world speed is under about 5 cm/s, and the pelvis height changes smoothly (no frame-to-frame jump above a small threshold). Sweep speed from walk to run and assert footfall phases of the blended clips differ by under about 0.05 of a cycle. Assert IK weight is zero while airborne. Measure IK cost per character at 50 characters.

## In VR

Full-body avatars are driven by IK from the head and hands (and estimated legs); use the same foot IK for remote avatars, and never let IK move the local player's camera.

## Shipped games

- **For Honor**: Searching a large mocap database every few frames for the best-matching pose replaced hand-built blend trees and stayed responsive to input. [Motion Matching and The Road to Next-Gen Animation](https://www.gdcvault.com/play/1022985/Motion-Matching-and-The-Road)
- **Half-Life (1998)**: Quake animated models by storing every vertex for every frame. Half-Life switched to skeletal models, so animations could be blended (e.g. aim while walking) and mouths could move with speech, using far less memory. [Half-Life SDK: StudioModelRenderer.cpp](https://github.com/ValveSoftware/halflife/blob/master/cl_dll/StudioModelRenderer.cpp)

## Sources

- [FABRIK: A fast, iterative solver for the Inverse Kinematics problem](https://doi.org/10.1016/j.gmod.2011.05.003) (Andreas Aristidou, Joan Lasenby, 2011). A simple, fast IK solver for chains, widely used for feet, hands and spines in games.
- [Motion Graphs](https://doi.org/10.1145/566654.566605) (Lucas Kovar, Michael Gleicher, Frédéric Pighin, 2002). Blending and transitioning between captured clips; the groundwork for blend trees and motion matching.
- [Motion Matching and The Road to Next-Gen Animation](https://gdcvault.com/play/1023280/Motion-Matching-and-The-Road) (Simon Clavet (Ubisoft), 2016). Where blend trees run out and how searching a pose database replaces them.
- [Blend Trees](https://docs.unity3d.com/Manual/class-BlendTree.html) (Unity, 2024). 1D and 2D blend trees, threshold setup and foot-timing considerations.
- [Half-Life SDK: StudioModelRenderer.cpp](https://github.com/ValveSoftware/halflife/blob/master/cl_dll/StudioModelRenderer.cpp) (Valve, 1999). Skeletal models: bones set up per frame, with StudioSlerpBones blending two animations by spherical interpolation of bone rotations.
- [Faceposer](https://developer.valvesoftware.com/wiki/Faceposer) (Valve, 2026). Valve's tool for authoring HL2's facial animation and choreographed scenes: phoneme-driven lip sync blended with FACS-style expressions.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/animation-blending-ik

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
