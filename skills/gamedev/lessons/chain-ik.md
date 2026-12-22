# Reaching with FABRIK and CCD

Also called: forward and backward reaching inverse kinematics, FABRIK, cyclic coordinate descent, CCD, CCDIK, chain IK, multi-bone IK, tentacle IK, Chain IK Constraint, FABRIK3D, CCDIK3D, JacobianIK3D.

Pull a chain toward a target one pass at a time. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/chain-ik/

## Symptoms

- tentacle, tail or crane arm does not reach the target
- ik chain jitters or flips when the target moves
- ik chain stays straight and will not bend toward the target
- arm snaps straight when the target goes out of reach
- ik only bends the last few joints

## Use it when

Use a chain solver when three or more links must reach a point: a tentacle, an elephant's trunk, a crane, a spine that leans toward a hand. An ordinary arm or leg has two links, and there a closed-form two-bone solve is exact, cheaper and lets you choose which way the elbow bends. FABRIK moves points and tends to give smooth, even bends. CCD turns one joint at a time, which makes hinge limits easy, but it bends the joints near the tip more than the rest.

## Not when

Use a closed-form two-bone solve for an ordinary arm or leg: it is exact and lets you set the bend side. Do not raise the pass count to reach a point farther away than the chain is long. If the chain must swing, sag or collide, use a spring-bone chain or physics joints, because a solver has no momentum.

## Targets and checks

Sweep 500 random targets from 10% to 95% of the reach: after 20 passes the tip must be within 0.5% of the chain length in at least 95% of them. Put the target on the line of a straight chain: the chain must bend and arrive. Put it at 120% of the reach: the error must equal distance - length, and the solver must stop at once. After every solve each link must keep its length within 0.01% and the base must not move. Solve the same target from two different previous frames: with a fixed starting pose both results must match. Log passes and time per chain. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Solve a chain of 3 or more links with FABRIK. Store link lengths once from the rest pose. If the target is farther than their sum, lay the chain along the line to it and stop. Otherwise repeat a backward pass from the tip and a forward pass from the base, up to 20 times or until the tip is within 0.1% of the chain length. When the joints and the target lie on one line, push the middle joints sideways by about 10% of the length first. Start every frame from the animated pose so that the result does not depend on the frames before. Turn the solved points back into rotations with the shortest rotation per bone, and keep the tip's own rotation separate. Use CCD instead when hinge limits decide the shape: clamp each joint right after turning it. Fade the solver in and out with a weight. Debug view: target, chain, tip error and number of passes.

- **Unity:** Animation Rigging package: the Chain IK Constraint runs FABRIK between a Root and a Tip. Set Target, Max Iterations and Tolerance, and use Chain Rotation Weight and Tip Rotation Weight to blend. For an ordinary arm or leg use the Two Bone IK Constraint.
- **Unreal:** AnimGraph has a FABRIK node (Tip Bone, Root Bone, Effector Transform, Precision in cm, Max Iterations, Alpha) and a CCDIK node, marked experimental in the docs, which adds Enable Rotation Limit and Rotation Limit Per Joints. Both work in component space. Use Two Bone IK for an arm or a leg.
- **Godot:** Godot 4.6 and later: FABRIK3D, CCDIK3D and JacobianIK3D under the Skeleton3D. They share max_iterations (4), min_distance (0.001) and angular_delta_limit (2 degrees per pass), so a fast target needs more of each. With deterministic off, a solve continues from the previous frame; turn it on for the same pose from the same target, and then raise max_iterations. The docs warn that joint limits can keep the tip from arriving. Use TwoBoneIK3D for an arm or a leg.

## Traps

Stopping only on distance can hang on an unreachable goal. Cap the passes and check the reach first. A straight chain cannot bend toward a target on its own line, because every point stays on that line, so nudge the middle joints sideways. Starting each frame from the last solution is smooth, but the pose then depends on how it got there; starting from the animated pose gives the same answer every time. A target that moves in and out of reach makes the chain snap straight, so ease it back to about 98% of the full length.

## In VR

Solve arms with a two-bone solver from the tracked hand and clamp the hand target to the avatar's reach first, so that the shoulder does not stretch. Chain solvers are for spines, tails and tools.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [FABRIK: A fast, iterative solver for the Inverse Kinematics problem](http://www.andreasaristidou.com/publications/papers/FABRIK.pdf) (Andreas Aristidou, Joan Lasenby, 2011). The method itself, with drawings of every step, joint limits, several targets at once and a comparison with CCD and Jacobian solvers.
- [CCDIKSolver](https://threejs.org/docs/pages/CCDIKSolver.html) (Three.js). Check link ordering, iteration limits and per-link rotation restrictions.
- [FABRIK Animation Blueprint in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/fabrik-animation-blueprint-in-unreal-engine) (Epic Games). Compare precision, chain roots and iteration caps.
- [Inverse Kinematics Returns to Godot 4.6](https://godotengine.org/article/inverse-kinematics-returns-to-godot-4-6/) (Silc Renew, 2025). The author of Godot's solvers explains when a solve should continue from the last frame and when it should start fresh, with the trade-off of each.

Shipped games:

- **GRAIL**: Upakai parented the foot targets to the board and solved each leg from hip to foot with a modified FABRIK solver. Extra targets pull the knees toward the intended side. [How the procedural animation of the skateboarder works!](https://upakai.itch.io/grail/devlog/734501/how-the-procedural-animation-of-the-skateboarder-works)
