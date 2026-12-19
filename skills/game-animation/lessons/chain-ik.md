# Reaching with FABRIK and CCD

Also called: forward and backward reaching inverse kinematics, cyclic coordinate descent.

Pull a chain toward a target one pass at a time. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/chain-ik/

## Symptoms

- A 120 cm chain cannot reach a handle 145 cm away after 100 passes
- A hand misses the target after one pass through the joints

## Do not use it when

Use a closed-form two-bone solve for an ordinary elbow with a specified bend side.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Implement FABRIK and CCD on identical planar chains with a fixed base, a distance tolerance and an iteration cap. Draw residual distance.

- **Unity:** Compare Chain IK Constraint against the reference.
- **Unreal:** Set FABRIK precision and maximum iterations explicitly.
- **Godot:** Inspect CCDIK3D link and target configuration.

## Traps

Stopping only on distance can hang on an unreachable goal. Cap passes and watch for stalled improvement near a straight configuration.

## Check that it worked

Sweep reachable, straight and unreachable targets. Assert unchanged segment lengths, a fixed root and bounded pass counts.

## In VR

Clamp hand reach before solving the avatar shoulder.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [FABRIK: A fast, iterative solver for the Inverse Kinematics problem](https://doi.org/10.1016/j.gmod.2011.05.003) (Andreas Aristidou, Joan Lasenby, 2011). A simple, fast IK solver for chains, widely used for feet, hands and spines in games.
- [CCDIKSolver](https://threejs.org/docs/pages/CCDIKSolver.html) (Three.js). Check link ordering, iteration limits and per-link rotation restrictions.
- [FABRIK Animation Blueprint in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/fabrik-animation-blueprint-in-unreal-engine) (Epic Games). Compare precision, chain roots and iteration caps.
- [SkeletonModification2DFABRIK](https://docs.godotengine.org/en/stable/classes/class_skeletonmodification2dfabrik.html) (Godot Engine). Inspect the chain, per-joint configuration, target and stopping controls in a planar engine solver.

Shipped games:

- **GRAIL**: Upakai parented the foot targets to the board and solved each leg from hip to foot with a modified FABRIK solver. Extra targets pull the knees toward the intended side. [How the procedural animation of the skateboarder works!](https://upakai.itch.io/grail/devlog/734501/how-the-procedural-animation-of-the-skateboarder-works)
