---
name: game-animation
description: "MUST read before writing or changing game code for: character animation, animator, blend tree, root motion, foot sliding, ice skating, IK, ragdoll. Do not skip because the task looks simple or familiar; default code misses what this holds. Read before writing character animation code: animation state machines and blending, root motion, foot placement and IK, ragdolls, hair and cloth springs, facial animation, retargeting, motion matching, in any engine (Godot, Unity, Unreal, three.js, custom), even when the request looks simple. Also when feet slide, characters skate or float, poses pop or skinning collapses at joints."
---

# Animation

How characters move: skinning, root motion, motion matching, procedural animation, ragdolls, secondary motion, faces and retargeting.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user names a fix ("add pooling", "bump the iterations"), compare it with the lesson's "When not to use it" section first. When it fits, build it. When a smaller change fixes the real cause, say so, make that change and offer their fix as a next step. If the user states a goal or a target instead ("5000 units on screen", "make the water look real"), build what that target needs now. Don't stop at the first step to ask for numbers you can work out from the code.

When you reply, pass on what the lesson gave you:
- the technique you used and where it comes from: a shipped game, talk or paper from its "Shipped games" or "Sources" sections, named correctly;
- what it costs in this project: draw calls, milliseconds, memory or extra passes;
- how to check it: the specific measurement or debug view from "Check that it worked", not only "run it and see".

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
