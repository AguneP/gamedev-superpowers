---
name: game-animation
description: "Use when working on character animation: skeletal skinning, root motion and motion warping, motion matching, procedural legs and foot placement, ragdolls and physical animation, spring bones, cloth and hair, blend shapes and facial animation, retargeting. Also when feet slide, characters skate, poses pop or skinning collapses."
---

# Animation

How characters move: skinning, root motion, motion matching, procedural animation, ragdolls, secondary motion, faces and retargeting.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Skeletal animation and skinning](lessons/skeletal-skinning.md) (linear blend skinning, LBS, smooth skinning, skeletal subspace deformation, dual quaternion skinning, DQS) | character's forearm collapses like a candy wrapper when it twists; elbows and knees pinch or lose volume when bent; skinned mesh explodes or shrinks to the origin |
| [Root motion and motion warping](lessons/root-motion.md) (Apply Root Motion, Animator root motion, OnAnimatorMove, in-place animation, root bone motion, root motion extraction) | feet slide on the ground when the character walks; animation and collider drift apart; attack animation should move the character forward but it stays in place |
| [Motion matching](lessons/motion-matching.md) (Motion Matching in UE 5.4 / Pose Search, Pose Search, Pose Search Schema, Pose Search Database, Motion Matching node, Game Animation Sample Project) | state machine for locomotion has hundreds of transitions; character pops or slides when starting, stopping and turning; adding a new locomotion animation means rewiring transitions |
| [Procedural animation and foot placement](lessons/procedural-animation.md) (procedural walk, procedural locomotion, procedural legs, foot IK, foot placement, leg IK) | feet float or sink on stairs and slopes; character on uneven terrain with legs stretched straight; i need legs that step to the ground for a creature with no walk clips |
| [Ragdolls and physical animation](lessons/ragdolls.md) (ragdoll physics, active ragdoll, powered ragdoll, physics-based animation, physical animation, Physical Animation component) | ragdoll jitters or stretches at the joints; character pops to a different pose when it turns into a ragdoll; dead body twists into impossible poses |
| [Secondary motion: spring bones, cloth and hair](lessons/secondary-motion.md) (spring bone, jiggle bone, jiggle physics, Dynamic Bone, Magica Cloth, Magica Cloth 2) | hair and capes do not move when the character moves; hair or cape clips through the shoulders; cloth looks stiff at low frame rate and floppy at high frame rate |
| [Blend shapes and facial animation](lessons/facial-animation.md) (morph targets, blend shapes, blendshapes, shape keys, FACS, action units) | mouth does not match the voice lines; face looks dead or the eyes just stare; smile and jaw open together look broken |
| [Animation retargeting](lessons/retargeting.md) (retargeting, animation retargeting, motion retargeting, IK Retargeter, IK Rig, Humanoid avatar) | retargeted animation makes the arms cross the body; feet slide or skate after retargeting; character is in an A-pose but the animation expects a T-pose |
