---
name: game-animation
description: "Character animation: skinning, root motion, motion matching, foot IK and procedural animation, ragdolls, hair and cloth springs, faces and retargeting. Use when animating characters, or for foot sliding, ice skating, floating feet, popping poses or broken skinning. Use it for small changes too: the lessons list starting values and engine traps. Animator state blending and IK basics are in gameplay-systems."
---

# Animation

How characters move: skinning, root motion, motion matching, procedural animation, ragdolls, secondary motion, faces and retargeting.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [visual](../game-verify/visual.md); per engine: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson. Animator state blending and IK basics are in gameplay-systems.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [From keyframes to poses](lessons/keyframe-animation.md) (keyframes, pose blending, animation curves) | A hand needs to pass above a cup; An arm jumps between the two authored poses |
| [Skeletal animation and skinning](lessons/skeletal-skinning.md) (linear blend skinning, LBS, smooth skinning, skeletal subspace deformation, dual quaternion skinning, DQS) | character's forearm collapses like a candy wrapper when it twists; elbows and knees pinch or lose volume when bent; skinned mesh explodes or shrinks to the origin |
| [Root motion and motion warping](lessons/root-motion.md) (Apply Root Motion, Animator root motion, OnAnimatorMove, in-place animation, root bone motion, root motion extraction) | feet slide on the ground when the character walks; animation and collider drift apart; attack animation should move the character forward but it stays in place |
| [Animation retargeting](lessons/retargeting.md) (retargeting, animation retargeting, motion retargeting, IK Retargeter, IK Rig, Humanoid avatar) | retargeted animation makes the arms cross the body; feet slide or skate after retargeting; character is in an A-pose but the animation expects a T-pose |
| [Procedural animation and foot placement](lessons/procedural-animation.md) (procedural walk, procedural locomotion, procedural legs, foot IK, foot placement, leg IK) | feet float or sink on stairs and slopes; character on uneven terrain with legs stretched straight; i need legs that step to the ground for a creature with no walk clips |
| [Secondary motion: spring bones, cloth and hair](lessons/secondary-motion.md) (spring bone, jiggle bone, jiggle physics, Dynamic Bone, Magica Cloth, Magica Cloth 2) | hair and capes do not move when the character moves; hair or cape clips through the shoulders; cloth looks stiff at low frame rate and floppy at high frame rate |
| [Blend shapes and facial animation](lessons/facial-animation.md) (morph targets, blend shapes, blendshapes, shape keys, FACS, action units) | mouth does not match the voice lines; face looks dead or the eyes just stare; smile and jaw open together look broken |
| [Ragdolls and physical animation](lessons/ragdolls.md) (ragdoll physics, active ragdoll, powered ragdoll, physics-based animation, physical animation, Physical Animation component) | ragdoll jitters or stretches at the joints; character pops to a different pose when it turns into a ragdoll; dead body twists into impossible poses |
| [Active ragdolls](lessons/active-ragdolls.md) (active ragdoll, powered ragdoll, physical animation, joint motors, PD control, NaturalMotion) | active ragdoll vibrates while holding a pose; powered limbs lag behind the target pose; character collapses even with strong joint motors |
| [Physical hit reactions](lessons/physical-hit-reactions.md) (partial ragdoll, flinch, hit reaction, impact point, physics blend weight, GTA VI) | shoulder hit makes the whole character collapse; legs stop walking during a hit reaction; second hit snaps the arm back to its starting pose |
| [Balance and recovery](lessons/balance-and-recovery.md) (get-up animation, ragdoll recovery, pose snapshot, stumble, balance controller, SIMBICON) | ragdoll stands up through a low ceiling; get-up animation pops or faces the wrong way; character stands up while still sliding |
| [Reaching with FABRIK and CCD](lessons/chain-ik.md) (forward and backward reaching inverse kinematics, cyclic coordinate descent) | A 120 cm chain cannot reach a handle 145 cm away after 100 passes; A hand misses the target after one pass through the joints |
| [Dual quaternion skinning](lessons/dual-quaternion-skinning.md) (DQS, antipodal correction, dual quaternion blending) | Negating a joint quaternion moves the sleeve sideways after blending; A sleeve pinches shut under a half turn |
| [Animation compression](lessons/animation-compression.md) (ACL, quantization, object-space error) | A wrist track meets its local angle tolerance but a long tool visibly jitters; A sword tip shakes after reducing rotation bits |
| [Inertialization](lessons/inertialization.md) (pose offset, velocity continuity, dead blending) | The first interrupted transition is smooth but the second pops midway through the fade; Cutting from a run to idle snaps the shoulders |
| [Motion matching](lessons/motion-matching.md) (Motion Matching in UE 5.4 / Pose Search, Pose Search, Pose Search Schema, Pose Search Database, Motion Matching node, Game Animation Sample Project) | state machine for locomotion has hundreds of transitions; character pops or slides when starting, stopping and turning; adding a new locomotion animation means rewiring transitions |
| [Learned motion matching](lessons/learned-motion-matching.md) (learned projector, stepper, decompressor) | A learned controller looks accurate for one frame but slides after several seconds; Predicted feet drift on turns outside the training set |
