# Animation blending and IK

Animation blending mixes two or more clips by weight, such as walk and run by the character's speed, so speed changes do not pop from one pose to another. A blend tree or blend space picks the weights from parameters every frame, and crossfades smooth the change between unrelated clips. Clips are authored on flat ground, so on stairs and slopes the feet float or sink. Inverse kinematics fixes that: it starts from where the foot must be, found by a raycast down to the ground, and solves the hip, knee and ankle angles to reach it, while the pelvis lowers to let the lower foot touch.

## When to use it

Blending for every locomotion set and for transitions between actions. Foot IK for any character that walks on uneven ground; hand IK for holding weapons with two hands and touching handles or walls.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Drive locomotion with a 1D or 2D blend space on speed (and direction), with clips that share foot timing (synchronized by normalized time); on top, run two-bone foot IK: raycast from above each foot to the ground, set the IK target to hit point + foot height and align to the hit normal, lower the pelvis by the larger foot offset, and fade IK weight out when the foot is in the air or the character is moving fast.

- **Unity:** Animator blend trees; Animator IK pass (OnAnimatorIK, SetIKPosition) or the Animation Rigging package (Two Bone IK constraint).
- **Unreal:** Blend Spaces and the AnimGraph; Control Rig or Leg IK / Two Bone IK nodes; IK Rig for retargeting.
- **Godot:** AnimationTree with BlendSpace1D/2D; SkeletonIK3D or the newer IK modifiers (TwoBoneIK3D).

## Symptoms

- feet float or sink on stairs and slopes
- character pops between walk and run
- feet slide while walking
- hands do not touch the weapon grip

## Mistakes to avoid

Blending clips with different stride timing (feet cross and slide). Raycasting from the animated foot, which is already under the ground. Forgetting to lower the pelvis, so one leg over-stretches. Running foot IK at full weight while jumping. No damping, so the feet jitter on noisy collision.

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

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/animation-blending-ik
