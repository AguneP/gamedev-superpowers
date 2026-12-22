# Phase-functioned neural networks

Also called: PFNN, phase function, Catmull-Rom, neural locomotion, trajectory, ELU, foot contacts, MANN.

A network whose weights turn with the walk cycle. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/phase-functioned-nn/

## Symptoms

- neural network animation looks like the character is floating
- predicted walk fades into an average pose
- locomotion on rough terrain needs too many clips
- network inference for animation costs too much per character

## Use it when

Cyclic movement with many variations, such as walking, running and climbing over rough ground, where you have capture data, someone who can train models and patience for retraining. For a handful of clips on flat ground, blend trees or motion matching are easier to direct and to debug. It is a kinematic method: it does not react to forces.

## Not when

Do not use it for attacks, cut scenes or precise hand contact, which the authors say it handles poorly, or when animators must be able to fix a specific moment. Do not ship weights or capture data whose license forbids commercial use. Do not promise it runs at scale without measuring: 1 ms per character is 50 ms for fifty.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- training data coverage: what motions exist at all
- phase labeling quality: seams and foot sliding
- input scaling: responsiveness against pose fidelity
- trajectory blend bias: following the stick against natural motion
- weight precomputation: milliseconds against megabytes
- hidden layer width: quality against cost
- foot IK: contact accuracy
- update rate and level of detail: crowd cost

## Targets and checks

Compare the exported model's output with the training framework's on the same inputs before judging motion. Steer along straight, square and circular paths and log distance from the desired path. Check foot speed during contact frames with IK off. Walk terrain steeper and rougher than the training set and record where it breaks. Time one character and the worst-case crowd on the target device. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Before building, write down the motions needed, the capture data and its license, the per-character time budget and how many characters run at once; if motion matching or blend trees meet them, propose those. Otherwise: label phase from foot contacts (right 0, left pi, interpolate), check labels by hand; inputs are trajectory positions, directions, gait and three terrain heights at 12 samples around the current frame plus previous joint positions and velocities; outputs are next trajectory, joints, root velocities, phase delta and four foot contacts. Network: two hidden layers of 512 with ELU, weights = cyclic cubic Catmull-Rom of four control sets by phase; normalize with the training statistics and scale joint inputs by 0.1. At run time keep phase in [0, 2*pi), blend the predicted future path with the stick by u^tau, run two-joint IK on contacts. Precompute weights at 50 phases only if the spline cost matters and the memory is available.

- **Unity:** The Inference Engine package (com.unity.ai.inference) runs ONNX models; the weight blend has to be part of the exported graph or done in your own code.
- **Unreal:** Neural Network Engine (NNE) evaluates models through a common runtime API and is marked beta. Check the plugin's status for your version.
- **Godot:** No built-in neural inference. Run the few matrix multiplies in a native GDExtension, or bind ONNX Runtime there.

## Traps

Skipping the phase labels or their checks: the authors label foot contacts automatically and correct them by hand, with right foot at 0 and left at pi. Normalizing inputs differently in training and at run time. Feeding the network terrain or speeds it never saw, which it extrapolates badly. Trusting the released demo data in a product: the public follow-up repository is for research and education, and its motion capture is licensed for non-commercial use.

## Variants

Data-driven controllers for locomotion, from searching recorded frames to predicting them.

- **Motion matching** (2016 (Clavet, GDC)): Search the capture database for the frame that fits pose and path. Cost: database in memory and a search at run time. Good: Plays real frames; easy to direct by editing data.. Watch out: Memory grows with the data..
- **PFNN** (2017): Network weights are a cyclic spline of the walk phase. Cost: about 10 MB, 0.8 to 1.8 ms per character in the paper. Good: Small, smooth, adapts to terrain.. Watch out: Needs phase labels and cyclic motion..
- **Mode-adaptive networks (MANN)** (2018): A second network learns how to blend several sets of weights. Cost: two networks. Good: No phase or gait labels, shown on quadrupeds.. Watch out: Less explicit about what each set does..
- **Neural State Machine** (2019): Extends the approach to goals such as sitting and carrying. Cost: larger inputs, including scene geometry. Good: One model for locomotion and object interaction.. Watch out: Harder data collection and labeling..
- **Learned motion matching** (2020): Networks replace the search database of motion matching. Cost: fixed-size networks. Good: Keeps motion matching's behavior with less memory.. Watch out: Training, and errors with no frame to inspect..

## In VR

Full-body avatars driven only by head and hands are a different input problem: this controller expects a path and gait from a stick.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Phase-Functioned Neural Networks for Character Control](https://theorangeduck.com/media/uploads/other_stuff/phasefunction.pdf) (Daniel Holden, Taku Komura, Jun Saito, 2017). Data processing, the phase function, runtime and measured costs. Start here.
- [Phase-Functioned Neural Networks: project page](https://theorangeduck.com/page/phase-functioned-neural-networks-character-control) (Daniel Holden, 2017). Video, slides, demo and code links.
- [Character Control with Neural Networks and Machine Learning](https://www.youtube.com/watch?v=o-QLSjSSyVk) (Daniel Holden (Ubisoft), 2018). From state machines to motion matching to the phase function, with what you give up; the network starts near 34:50.
- [AI4Animation](https://github.com/sebastianstarke/AI4Animation) (Sebastian Starke, 2022). The follow-up research code: PFNN demo, mode-adaptive networks and Neural State Machine, with a non-commercial license.
- [Learned Motion Matching](https://theorangeduck.com/page/learned-motion-matching) (Daniel Holden, Oussama Kanoun, Maksym Perepichka, Tiberiu Popa, 2020). Where the same author went next, keeping motion matching's behavior.
- [Neural Network Engine in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/neural-network-engine-in-unreal-engine) (Epic Games, 2024). Running a trained model inside Unreal.
- [Unity Inference Engine](https://docs.unity3d.com/Packages/com.unity.ai.inference@2.2/manual/index.html) (Unity Technologies, 2025). Running an ONNX model inside Unity.
