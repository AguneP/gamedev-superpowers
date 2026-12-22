# Procedural animation and foot placement

Also called: procedural walk, procedural locomotion, procedural legs, foot IK, foot placement, leg IK, pelvis offset, Full Body IK, FBIK, PBIK, Animation Rigging, Control Rig, IK Rig, look at, aim constraint, Multi-Aim Constraint, Two Bone IK, OnAnimatorIK, Stride Warping, Slope Warping, spring bones, critically damped spring, second-order dynamics.

Adapt a stride to uneven ground. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/procedural-animation/

## Symptoms

- feet float or sink on stairs and slopes
- character on uneven terrain with legs stretched straight
- i need legs that step to the ground for a creature with no walk clips
- feet jitter or twitch while standing on rough ground
- head or gun should aim at a target without snapping

## Use it when

Use procedural animation where the world, the player or a physics event decides the pose: legs on rough terrain, creatures with unusual bodies, hands that grab a ledge or a weapon grip, heads and guns that aim, and tails, ears and cloth bones that follow through. Add foot IK to any character that walks on stairs, slopes or props. Keep keyframes for acting: attacks, emotes and cutscenes need timing and appeal that code does not give you. Skip foot IK on flat ground, in top-down or side views where feet are tiny, and on characters far from the camera. Fully procedural locomotion is hard to make attractive, so it fits stylized or strange bodies; for ordinary humans, start from clips and let code correct them. If foot planting on a slope is the only issue, a slope or stride warp may be enough.

## Not when

Do not use procedural motion for acting beats like attacks, emotes and cutscenes; code gives you correct motion, not appealing motion. Skip foot IK on flat ground, in top-down or side views, and on distant characters; each foot costs a ray and a solve every frame, so limit it by distance and importance in crowds. Do not make a humanoid walk fully procedurally if you can afford clips: start with keyframes and correct them with IK. If feet floating on slopes is the only problem, a slope or stride warp is smaller than a full IK pass.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Gameplay body: acceleration and collision decide the motion; the pose follows and never changes it
- Phase: advance the cycle by distance moved, with stride length per speed
- Key poses: which extremes are authored, and the curve between them
- Transitions: a spring's stiffness and damping, or a timed blend
- Body response: tilt into acceleration, facing toward real velocity, bounce per step
- Contacts: IK targets for feet, hands and gaze, and when a foot is allowed to move
- Secondary motion: softness per bone and on attachments
- The clips underneath: poor key poses stay poor however they are blended

## Shipping bar

What a shipped version does that a first working version leaves out: Wolfire's Overgrowth builds locomotion from a handful of key poses (13 cover its moves) and lets code do the rest. Physics moves the character first and the pose follows: it faces its real velocity, tilts into acceleration and advances the walk by distance covered, blending walk and run with their stride lengths. Keys are joined by bicubic curves, so joints keep their speed through a key, poses change through a spring with stiffness and damping, a landing is a downward push on the crouch spring instead of a clip, and each bone has a softness for follow-through.

Signs of the first-try version, to look for in a render or a run:
- Feet slide because the cycle plays on a timer instead of distance moved
- A visible jerk at each key pose, where linear blending reverses a limb at once
- The character faces the stick while sliding along a wall, or runs on the spot into it
- The body stays upright while speeding up, braking and turning
- Crouch and stand, or landing, switch with no ease and no settle

From [Animation Bootcamp: An Indie Approach to Procedural Animation](https://gdcvault.com/play/1020049/Animation-Bootcamp-An-Indie-Approach).

## Targets and checks

Build a test course with flat ground, a 30 degree slope, 20 cm stairs and a 15 cm bump, and for each planted foot log ankle height above the ground (error under 2 cm), world speed (under 5 cm/s) and pelvis height change per frame (under 2 cm at 60 fps, so no pops). On the flat part the pelvis must match the plain clip within 0.5 cm. Assert the hip-to-ankle distance stays under 99% of leg length, so no knee locks straight. For stepping, assert at least one foot is planted on every frame up to your design speed and that steps per metre vary by under 10%. For springs, record the step response (a critically damped spring with half-life 0.15 s, in Holden's form, covers about 40% of the distance in 0.15 s, half in 0.18 s and 90% in 0.42 s, with no overshoot), and measure IK cost per character with 50 characters on screen. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Build a stepping leg rig and a foot-IK pass for a keyframed walk. Stepping: each foot has a planted world position; home is under the hip plus velocity * 0.15 s. When the planted foot is farther than 0.4 * leg length from home, and the opposite foot is planted, step: move along a curve from old to new target over 0.2 to 0.35 s with a 0.1 m lift. Foot IK: ray from foot + up * 0.5 down 1.0 m, offset = hit height - height of the floor under the character's root, target = animated foot + up * offset, align the foot to the normal, two-bone IK, pelvis offset = min(offsets, 0) damped with half-life 0.1 s, foot alignment off in the air. Do not measure the offset from the animated foot: the swinging foot would pull the pelvis down on every step. Add a half-life spring for a tail or head. Draw targets, rays and planted flags.

- **Unity:** Humanoid rigs: tick IK Pass on the Animator layer and use OnAnimatorIK with SetIKPositionWeight, SetIKPosition, SetIKRotation and SetLookAtPosition for feet, hands and head. For any rig, the Animation Rigging package (1.3.x): add a Rig Builder to the Animator object, a Rig with constraints such as Two Bone IK, Chain IK, Multi-Aim (look-at), Damped Transform (spring-like follow) and Override Transform. They run as C# Animation Jobs after the Animator, so they sit on top of the clip. There is no built-in stepping or full-body solver, so write the stepping logic yourself and drive IK targets.
- **Unreal:** Control Rig has a Full Body IK node (position-based, usually rooted at the pelvis, with per-bone limits and effectors for head, hands and feet). In the AnimGraph use Two Bone IK or Leg IK nodes (the Game Animation Sample Project uses a Leg IK node for uneven ground). The Animation Warping plugin adds Orientation Warping, Stride Warping and Slope Warping; the docs mark Slope Warping as still in development. IK Rig assets drive runtime IK and retargeting. For overlap use physics-driven nodes in your own AnimGraph, covered in the secondary-motion lesson.
- **Godot:** Godot 4.6 and later: SkeletonModifier3D nodes under a Skeleton3D, after the AnimationTree. TwoBoneIK3D (needs a pole target) for legs and arms; ChainIK3D types (IterateIK3D family with FABRIK3D, CCDIK3D and JacobianIK3D, plus SplineIK3D); LookAtModifier3D with angle limits and a duration and ease for smooth turns; SpringBoneSimulator3D for tails, hair and cloth bones. Each modifier has an influence property for blending. SkeletonIK3D is deprecated. Foot raycasts belong in _physics_process with a RayCast3D or the direct space state.

## Traps

Raycasting from the animated foot position, which can already be under the ground, instead of from above the ankle. Following every raycast hit while the foot is planted, so feet jitter on noisy collision; lock the target while planted, ray against simple ground collision, and damp the pelvis. Stepping both legs at once or ignoring speed, so the character hovers or trips; require the opposite foot to be planted and shorten the step time as speed rises. Applying IK at full weight for the whole clip, so a foot in the air gets pulled to the ground; drive the weight with the clip's contact data. Writing springs with stiffness and damping constants that blow up at a large time step, instead of the closed-form half-life form with a clamped dt. Running the procedural pass in the wrong place in the frame, before the animation evaluates or after the camera reads the pose, so it is overwritten or arrives one frame late.

## Variants

Ways to put feet on the ground, from the smallest fix to a full solver. The cheapest rows correct clips; the last rows replace them.

- **Raycast + two-bone foot IK** (2000s): Ray down from each foot, set an IK target on the hit, solve the leg, and offset the pelvis. Cost: Cheap: one ray and one two-bone solve per foot per frame.. Good: Simple, supported everywhere, fixes floating and sinking on stairs and slopes.. Watch out: Reactive: knees can pop, and it fights the clip when weights are wrong..
- **Procedural stepping** (2010s): Hold foot targets in the world and step to a new one when the body moves too far from it. Cost: Cheap: no clips, a few targets and curves per leg.. Good: Works for any number of legs and any terrain; very responsive.. Watch out: Hard to make appealing; the animator has little control..
- **Slope and stride warping** (2020s): Warp the animated pose, stretching the stride to the capsule speed and tilting the feet to the floor normal. Cost: Cheap: IK on the legs and a pelvis shift.. Good: Keeps the animator's pose and fills gaps in animation coverage.. Watch out: Limited range; Unreal's Slope Warping is documented as still in development..
- **Predictive foot IK** (2016): Predict where the foot will land from the animation and the terrain ahead, and shape the leg motion with a biomechanical model. Cost: Medium: look-ahead queries and a custom solver.. Good: Less snapping and sluggishness; keeps more of the clip's detail.. Watch out: Needs tuning per rig and more engineering than reactive IK..
- **Full-body IK** (2020s): Solve pelvis, spine, arms and legs together from effectors for the head, hands and feet. Cost: Highest: an iterative solve over the whole body.. Good: Natural whole-body response to targets, from a few effectors.. Watch out: Costly per character and harder to tune than limb IK..

## In VR

Full-body avatars are a full-body IK problem: head and hands are tracked effectors, hips and feet are estimated. Run stepping and foot placement on the avatar's body, but never let IK or springs move the local player's head or camera. The tracked head is the truth. Smooth remote avatars with half-life springs to hide network jitter.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Animation Bootcamp: An Indie Approach to Procedural Animation](https://gdcvault.com/play/1020049/Animation-Bootcamp-An-Indie-Approach) (David Rosen (Wolfire Games), 2014). How a small studio gets fluid, interactive animation from a handful of keyframes and simple procedural rules, with examples from Overgrowth, Receiver and Black Shades. Free on GDC Vault.
- [The Rain World Animation Process](https://www.youtube.com/watch?v=sVntwsrjNe4) (Joar Jakobsson, James Therrien, 2017). A whole bestiary animated by code: creatures built from points and segments, with legs that reach for terrain. A good look at what procedural animation costs the animator and what it buys.
- [Fitting the World: A Biomechanical Approach to Foot IK](https://gdcvault.com/play/1023009/Fitting-the-World-A-Biomechanical) (Clifford Roche, Carlos Torres-Cros (Ubisoft), 2016). Why reactive foot IK looks sluggish or snappy on Assassin's Creed terrain, and how a predictive, biomechanically modelled solution keeps more of the original animation. Free on GDC Vault.
- [IK Rig: Procedural Pose Animation](https://gdcvault.com/play/1022984/IK-Rig-Procedural-Pose) (Alexander Bereznyak (Ubisoft), 2016). A runtime IK system that reshapes base animations for uneven terrain, props, other characters and character state. Shows where procedural pose editing goes when it is a whole system.
- [Spring-It-On: The Game Developer's Spring-Roll-Call](https://www.theorangeduck.com/page/spring-roll-call) (Daniel Holden, 2021). Dampers and springs derived step by step, with exact (timestep-safe) code, half-life parameters and uses in animation and camera work. Copy the critically damped spring from here.
- [Giving Personality to Procedural Animations using Math](https://www.youtube.com/watch?v=KPoeNZZ6H4s) (t3ssel8r, 2022). A visual walk through a second-order system for secondary motion: frequency, damping and response, and how those three numbers turn a stiff follow into a character with personality.
- [Control Rig Full-Body IK in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/control-rig-full-body-ik-in-unreal-engine) (Epic Games, 2026). Setting up the position-based Full Body IK node: root, bone settings with limits and preferred angles, and effectors for head, hands and feet.
- [Animation Rigging](https://docs.unity3d.com/Packages/com.unity.animation.rigging@1.3/manual/index.html) (Unity, 2026). Constraints that add procedural motion on top of clips: Two Bone IK, Chain IK, Multi-Aim, Damped Transform and more, built on C# Animation Jobs.
- [Inverse Kinematics Returns to Godot 4.6](https://godotengine.org/article/inverse-kinematics-returns-to-godot-4-6/) (Silc Renew, 2025). The new IKModifier3D family (TwoBoneIK3D, FABRIK3D, CCDIK3D, JacobianIK3D, SplineIK3D) explained by its author, including what 'deterministic' means for IK.

Shipped games:

- **Overgrowth**: Rosen shows how a few authored poses and procedural rules work together. Watch which parts of a move keep their silhouette while the character responds to a change of direction. [Animation Bootcamp: An Indie Approach to Procedural Animation](https://gdcvault.com/play/1020049/Animation-Bootcamp-An-Indie-Approach)
