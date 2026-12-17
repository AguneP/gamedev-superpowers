# Motion matching

Also called: Motion Matching in UE 5.4 / Pose Search, Pose Search, Pose Search Schema, Pose Search Database, Motion Matching node, Game Animation Sample Project, Learned Motion Matching, LMM, Kinematica, MxM, Motion Matching for Unity, inertialization, inertial blending, pose database, dance cards, feature vector animation, PCAKDTree.

Instead of wiring clips into a graph of states and transitions, motion matching keeps long, messy motion-capture takes in a database and asks one question again and again: which frame, anywhere in the data, looks most like what this character is doing now and where the player wants it to go? Every database frame is described by a small feature vector in the character's own frame: foot positions and velocities, hip velocity, and the future path (where the root will be a third, two thirds and one second from now, and which way it faces). At runtime the game builds the same vector from the current pose and the stick input and finds the frame with the smallest weighted distance. If the winner is not the frame already playing, the pose jumps there with a short blend of about 0.1 to 0.3 seconds. Simon Clavet's talk on For Honor (GDC 2016) brought the idea to games. It trades authored logic for data: quality comes from how well the database covers turns, starts and stops (studios script mocap sessions with route plans called dance cards), the weights set responsiveness against smoothness, and the cost grows with database size until you speed up the search.

**Read first** [Motion Matching and The Road to Next-Gen Animation](https://www.gdcvault.com/play/1023280/Motion-Matching-and-The-Road) by Simon Clavet (Ubisoft Montreal). The talk that introduced motion matching to games: the For Honor team's declarative approach, capturing 5 to 10 minutes of running and finding the frame that matches the current pose and the future plan. Free to watch on GDC Vault.

## When to use it

Use it for third-person locomotion with many starts, stops, turns and strafes, where a state machine would need hundreds of hand-made transitions, and when you have (or can capture) 5 to 10 minutes of structured mocap to start with. The more varied the data, the better it looks, and adding clips means adding data, not logic. Do not use it for a small move set, 2D or stylized characters, tight frame-data combat where each attack must run an exact timeline, or any game that cannot afford the memory of a raw pose database. Use a blend space plus stride warping for plain locomotion, a state machine for actions, and Learned Motion Matching only when the database outgrows memory. Motion matching also picks no gameplay events for you, so keep attacks, hitboxes and notifies in authored clips.

## When not to use it

Do not start here for a small move set, a 2D or stylized game, or frame-data combat: a blend space with a state machine is simpler, cheaper and exactly timed. Do not adopt it without mocap or another source of clean, varied locomotion data, because sparse data pops. Do not expect it to replace gameplay logic (attacks, hitboxes and notifies still belong in authored clips and a state machine), and if the only complaint is foot sliding, try stride warping first. The database is raw pose data, so a console or mobile memory budget may call for Learned Motion Matching or a smaller database.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Implement motion matching on a mocap database sampled at 30 to 60 fps. Per frame store a feature vector in character space: left and right foot position, foot velocity, hip velocity, and future root position and facing (2D) at +0.33, +0.67 and +1.0 s. Normalize each feature group by its standard deviation, then scale by a weight (start: foot position 0.75, foot velocity 1, hip velocity 1, trajectory position 1, trajectory direction 1.5). Every 0.1 s build the query from the current pose and a predicted trajectory (spring-smoothed stick input), find the nearest frame (brute force first, bounding boxes or a KD-tree after profiling), skip it if within 0.2 s of the playing frame, else transition with inertialization (half-life 0.1 s). Draw the query trajectory and the matched one.

- **Unity:** Unity 6 has no built-in motion matching. Kinematica, Unity's own experimental package, only has preview releases (0.8.0-preview in its docs), and I could not confirm an official replacement. Third-party options exist, such as the open-source JLPM22/MotionMatching. To build your own: store features in NativeArrays, search with Burst jobs, and feed poses through the Playables API or Animation Jobs; IK from Animation Rigging runs on top. Animator transitions cannot do inertialization, so add it in the job.
- **Unreal:** Enable the Pose Search plugin. Create a Pose Search Schema (it starts with a Trajectory channel and a Pose channel on the foot bones; more channels, such as Heading and Group, add cost and memory; set Sample Rate and the Data Preprocessor, where Normalize divides each feature by its deviation), then a Pose Search Database of animation assets with a Pose Search Mode: Brute Force, PCAKDTree (the optimized mode, set Number of Principal Components) or VPTree (experimental). In the AnimGraph use the Motion Matching node with a Pose History node. Tune Blend Time, Search Throttle Time, Pose Reselect History and Use Inertial Blend. Motion Trajectory comes from the character's movement. The Game Animation Sample Project is the reference setup.
- **Godot:** No built-in motion matching in Godot 4. A community GDExtension, GuilhermeGSousa/godot-motion-matching, is listed in the Asset Library, and you can write your own: keep features in a PackedFloat32Array, search in C# or GDExtension, and write bone poses to Skeleton3D from a SkeletonModifier3D or an AnimationTree custom node. Inertialization is not built in.

## Symptoms

- state machine for locomotion has hundreds of transitions
- character pops or slides when starting, stopping and turning
- adding a new locomotion animation means rewiring transitions
- mocap locomotion looks great in the clip but stiff in game
- character cannot turn sharply or stop on a dime without a canned animation

## Mistakes to avoid

Matching the pose only and not the future trajectory, so the character picks a frame that looks right but heads somewhere else; the trajectory is what gives control. Not normalizing the feature groups, so meters swamp velocities and the weights mean nothing. Searching every frame with no preference for the frame already playing, which makes it flip between near-equal frames. Cross-fading long enough to hide the jump, which causes foot sliding; inertialization or a very short blend keeps the feet honest. Feeding raw stick input as the trajectory, which asks for turns and stops the data never contains; predict it with a spring tuned to the same speed and acceleration as the mocap. A database full of idle and straight walking, so the first sharp turn finds nothing close and pops: plan the capture so that it covers starts, stops, turns, strafes and backward steps.

## Check that it worked

Log search cost in microseconds at database sizes of 10, 30 and 60 minutes (brute force over 100,000 frames of 27 floats is about 2.7 million multiply-adds per search, so budget 0.1 to 0.2 ms per character at 10 Hz and accelerate beyond that). During a steady straight walk assert at most 1 transition per second, a mean predicted-trajectory error under 0.25 m one second ahead, and planted-foot speed under 5 cm/s. Assert the time from stick press to 90% of target speed fits your design number (for example 0.25 s). Flag every search whose best cost exceeds the 95th percentile of the database's own match costs: those are coverage holes to capture.

## Variants

Ways to choose the next pose from captured motion, from the offline graph to the learned versions. Each row keeps the idea of reusing mocap and changes where the decision is made.

- **Motion graphs** (2002): Build a graph of allowed transitions between mocap clips offline, then walk it to follow a path. Cost: Offline graph building; cheap at runtime.. Good: Realistic motion from real data with few authored transitions.. Watch out: Transitions fixed in advance; slow to react to sudden input..
- **Motion fields** (2010): Treat the database as a field of reachable poses with a precomputed value function, so the character can react to any control in real time. Cost: Heavy precomputation and memory.. Good: Reactive control straight from raw capture, an early step toward matching.. Watch out: Complex to build and tune..
- **Motion matching** (2016): Search the database every few frames for the frame whose pose and future path best fit the query, then blend there. Cost: A nearest-neighbor search per character every 0.1 s; memory grows with the database.. Good: No transition logic, very responsive, quality grows with data.. Watch out: Needs lots of well-covered data; hard to art-direct a single frame..
- **Phase-functioned neural network** (2017): A neural network whose weights change with the gait phase predicts the next pose from the controls. Cost: Small runtime and memory, long training.. Good: Compact and smooth on rough terrain.. Watch out: A black box that is hard to edit, and new data means new training..
- **Learned motion matching** (2020): Keep the matching behavior but replace the database search and storage with three small networks. Cost: Network training offline; flat runtime memory.. Good: Scales to huge databases with the flexibility of motion matching.. Watch out: A training pipeline, and a little less exact than the database..

## In VR

In full-body VR the head and hands come from the headset and controllers, so there is no desired future trajectory to match and no pose should override tracking. Use motion matching on remote avatars' legs, driven by predicted head velocity, and never on the local camera.

## Sources

- [Motion Matching and The Road to Next-Gen Animation](https://www.gdcvault.com/play/1023280/Motion-Matching-and-The-Road) (Simon Clavet (Ubisoft Montreal), 2016). The talk that introduced motion matching to games: the For Honor team's declarative approach, capturing 5 to 10 minutes of running and finding the frame that matches the current pose and the future plan. Free to watch on GDC Vault.
- [Animation Bootcamp: Motion Matching: The Future of Games Animation...Today](https://www.gdcvault.com/play/1023478/Animation-Bootcamp-Motion-Matching-The) (Kristjan Zadziuk (Ubisoft Toronto), 2016). The animator's side: how a team plans a capture so the database covers a character's moves, and what changes in the animator's job. His team is credited with the dance-card idea.
- [Learned motion matching](https://theorangeduck.com/page/learned-motion-matching) (Daniel Holden, Oussama Kanoun, Maksym Perepichka, Tiberiu Popa, 2020). Breaks motion matching into its steps (projector, stepper, decompressor) and replaces each with a small neural network, so memory stays flat as data grows. A clear step-by-step description of the plain algorithm too.
- [Motion-Matching (Learned Motion Matching example)](https://github.com/orangeduck/Motion-Matching) (Daniel Holden, 2021). A small C++ and raylib implementation you can read in an afternoon: the 27-value feature vector, feature weights, bounding-box search acceleration, 0.1 s search timer and inertialization are all in controller.cpp and database.h.
- [Code vs Data Driven Displacement](https://theorangeduck.com/page/code-vs-data-driven-displacement) (Daniel Holden, 2021). Shows how a motion-matched character and its simulation capsule stay together, and why the trajectory you feed the search must come from a simulation with the same acceleration as the data.
- [Inertialization: High-Performance Animation Transitions in 'Gears of War'](https://www.gdcvault.com/play/1025331/Inertialization-High-Performance-Animation) (David Bollo (Microsoft), 2018). The blending method motion matching depends on: a decaying offset from the old pose instead of evaluating two animations, with the maths for vectors and quaternions. Free on GDC Vault.
- [Dead Blending](https://www.theorangeduck.com/page/dead-blending) (Daniel Holden, 2023). A simpler alternative to offset inertialization: extrapolate the old pose forward and cross-fade. Includes working code and honest notes on where it fails.
- [Motion graphs](https://doi.org/10.1145/566654.566605) (Lucas Kovar, Michael Gleicher, Frederic Pighin, 2002). The offline ancestor: build a graph of allowed transitions between mocap clips and walk it. Read it to see what motion matching replaced with a runtime search.
- [Motion Matching in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/motion-matching-in-unreal-engine) (Epic Games, 2026). A full reference for the Pose Search plugin: schema channels, database search modes, blend and search-throttle settings, and the advice to use as few channels and samples as possible.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/motion-matching

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
