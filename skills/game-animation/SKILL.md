---
name: game-animation
description: "MUST read before fixing foot sliding, ice skating, floating feet, popping poses or broken skinning. Also for character animation, animators, blend trees, root motion, IK, ragdolls, hair and cloth springs, faces, retargeting and motion matching. Use even for simple requests."
---

# Animation

How characters move: skinning, root motion, motion matching, procedural animation, ragdolls, secondary motion, faces and retargeting.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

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
