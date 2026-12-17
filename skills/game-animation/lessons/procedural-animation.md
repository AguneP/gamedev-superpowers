# Procedural animation and foot placement

Also called: procedural walk, procedural locomotion, procedural legs, foot IK, foot placement, leg IK, pelvis offset, Full Body IK, FBIK, PBIK, Animation Rigging, Control Rig, IK Rig, look at, aim constraint, Multi-Aim Constraint, Two Bone IK, OnAnimatorIK, Stride Warping, Slope Warping, spring bones, critically damped spring, second-order dynamics.

Not every motion has to be drawn. A procedural leg has no clip: it holds a foot target on the ground, and when the body drifts far enough from it the foot lifts, arcs to a new target ahead and plants again. Rain World animates its whole cast this way, and Overgrowth mixes a few keyframes with procedural rules. The same thinking fixes keyframed characters on uneven ground. Cast a ray down at each foot, put the foot on the hit point (plus its ankle height, turned to the surface normal), solve the leg with two-bone IK, and lower the pelvis by the larger of the two foot offsets so neither leg over-stretches. Smooth the pelvis, and fade the IK weight with the foot's contact in the clip. Look-at and aim follow one pattern: compute a desired rotation, clamp it to limits, ease toward it. Springs give overlap, the lag and overshoot of tails, ears and heads: a critically damped spring follows its goal, and you set it by half-life (time to cover half the distance) instead of by stiffness and damping numbers. Full-body IK solves hips, spine, arms and legs together from a few effectors. Use code where the world or the player decides the pose, and keep keyframes where performance and appeal matter.

**Read first** [Animation Bootcamp: An Indie Approach to Procedural Animation](https://gdcvault.com/play/1020049/Animation-Bootcamp-An-Indie-Approach) by David Rosen (Wolfire Games). How a small studio gets fluid, interactive animation from a handful of keyframes and simple procedural rules, with examples from Overgrowth, Receiver and Black Shades. Free on GDC Vault.

## When to use it

Use procedural animation where the world, the player or a physics event decides the pose: legs on rough terrain, creatures with unusual bodies, hands that grab a ledge or a weapon grip, heads and guns that aim, and tails, ears and cloth bones that follow through. Add foot IK to any character that walks on stairs, slopes or props. Keep keyframes for acting: attacks, emotes and cutscenes need timing and appeal that code does not give you. Skip foot IK on flat ground, in top-down or side views where feet are tiny, and on characters far from the camera. Fully procedural locomotion is hard to make attractive, so it fits stylized or strange bodies; for ordinary humans, start from clips and let code correct them. If foot planting on a slope is the only issue, a slope or stride warp may be enough.

## When not to use it

Do not use procedural motion for acting beats like attacks, emotes and cutscenes; code gives you correct motion, not appealing motion. Skip foot IK on flat ground, in top-down or side views, and on distant characters; each foot costs a ray and a solve every frame, so limit it by distance and importance in crowds. Do not make a humanoid walk fully procedurally if you can afford clips: start with keyframes and correct them with IK. If feet floating on slopes is the only problem, a slope or stride warp is smaller than a full IK pass.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Build a stepping leg rig and a foot-IK pass for a keyframed walk. Stepping: each foot has a planted world position; home is under the hip plus velocity * 0.15 s. When the planted foot is farther than 0.4 * leg length from home, and the opposite foot is planted, step: move along a curve from old to new target over 0.2 to 0.35 s with a 0.1 m lift. Foot IK: ray from foot + up * 0.5 down 1.0 m, target = hit point + normal * ankle height, align the foot to the normal, two-bone IK, pelvis offset = min(offsets, 0) damped with half-life 0.1 s, IK weight 0 in the air. Add a half-life spring for a tail or head. Draw targets, rays and planted flags.

- **Unity:** Humanoid rigs: tick IK Pass on the Animator layer and use OnAnimatorIK with SetIKPositionWeight, SetIKPosition, SetIKRotation and SetLookAtPosition for feet, hands and head. For any rig, the Animation Rigging package (1.3.x): add a Rig Builder to the Animator object, a Rig with constraints such as Two Bone IK, Chain IK, Multi-Aim (look-at), Damped Transform (spring-like follow) and Override Transform. They run as C# Animation Jobs after the Animator, so they sit on top of the clip. There is no built-in stepping or full-body solver, so write the stepping logic yourself and drive IK targets.
- **Unreal:** Control Rig has a Full Body IK node (position-based, usually rooted at the pelvis, with per-bone limits and effectors for head, hands and feet). In the AnimGraph use Two Bone IK or Leg IK nodes (the Game Animation Sample Project uses a Leg IK node for uneven ground). The Animation Warping plugin adds Orientation Warping, Stride Warping and Slope Warping; the docs mark Slope Warping as still in development. IK Rig assets drive runtime IK and retargeting. For overlap use physics-driven nodes in your own AnimGraph, covered in the secondary-motion lesson.
- **Godot:** Godot 4.6 and later: SkeletonModifier3D nodes under a Skeleton3D, after the AnimationTree. TwoBoneIK3D (needs a pole target) for legs and arms; ChainIK3D types (IterateIK3D family with FABRIK3D, CCDIK3D and JacobianIK3D, plus SplineIK3D); LookAtModifier3D with angle limits and a duration and ease for smooth turns; SpringBoneSimulator3D for tails, hair and cloth bones. Each modifier has an influence property for blending. SkeletonIK3D is deprecated. Foot raycasts belong in _physics_process with a RayCast3D or the direct space state.

## Symptoms

- feet float or sink on stairs and slopes
- character on uneven terrain with legs stretched straight
- i need legs that step to the ground for a creature with no walk clips
- tail, ears or head follow too stiffly or with no overshoot
- head or gun should aim at a target without snapping

## Mistakes to avoid

Raycasting from the animated foot position, which can already be under the ground, instead of from above the ankle. Following every raycast hit while the foot is planted, so feet jitter on noisy collision; lock the target while planted, ray against simple ground collision, and damp the pelvis. Stepping both legs at once or ignoring speed, so the character hovers or trips; require the opposite foot to be planted and shorten the step time as speed rises. Applying IK at full weight for the whole clip, so a foot in the air gets pulled to the ground; drive the weight with the clip's contact data. Writing springs with stiffness and damping constants that blow up at a large time step, instead of the closed-form half-life form with a clamped dt. Running the procedural pass in the wrong place in the frame, before the animation evaluates or after the camera reads the pose, so it is overwritten or arrives one frame late.

## Check that it worked

Build a test course with flat ground, a 30 degree slope, 20 cm stairs and a 15 cm bump, and for each planted foot log ankle height above the ground (error under 2 cm), world speed (under 5 cm/s) and pelvis height change per frame (under 2 cm at 60 fps, so no pops). Assert the hip-to-ankle distance stays under 99% of leg length, so no knee locks straight. For stepping, assert at least one foot is planted on every frame up to your design speed and that steps per metre vary by under 10%. For springs, record the step response (a critically damped spring with half-life 0.15 s covers half the distance in 0.15 s with no overshoot), and measure IK cost per character with 50 characters on screen.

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

- [Animation Bootcamp: An Indie Approach to Procedural Animation](https://gdcvault.com/play/1020049/Animation-Bootcamp-An-Indie-Approach) (David Rosen (Wolfire Games), 2014). How a small studio gets fluid, interactive animation from a handful of keyframes and simple procedural rules, with examples from Overgrowth, Receiver and Black Shades. Free on GDC Vault.
- [The Rain World Animation Process](https://www.youtube.com/watch?v=sVntwsrjNe4) (Joar Jakobsson, James Therrien, 2017). A whole bestiary animated by code: creatures built from points and segments, with legs that reach for terrain. A good look at what procedural animation costs the animator and what it buys.
- [Fitting the World: A Biomechanical Approach to Foot IK](https://gdcvault.com/play/1023009/Fitting-the-World-A-Biomechanical) (Clifford Roche, Carlos Torres-Cros (Ubisoft), 2016). Why reactive foot IK looks sluggish or snappy on Assassin's Creed terrain, and how a predictive, biomechanically modelled solution keeps more of the original animation. Free on GDC Vault.
- [IK Rig: Procedural Pose Animation](https://gdcvault.com/play/1022984/IK-Rig-Procedural-Pose) (Alexander Bereznyak (Ubisoft), 2016). A runtime IK system that reshapes base animations for uneven terrain, props, other characters and character state. Shows where procedural pose editing goes when it is a whole system.
- [Spring-It-On: The Game Developer's Spring-Roll-Call](https://www.theorangeduck.com/page/spring-roll-call) (Daniel Holden, 2021). Dampers and springs derived step by step, with exact (timestep-safe) code, half-life parameters and uses in animation and camera work. Copy the critically damped spring from here.
- [Giving Personality to Procedural Animations using Math](https://www.youtube.com/watch?v=KPoeNZZ6H4s) (t3ssel8r, 2022). A visual walk through a second-order system for secondary motion: frequency, damping and response, and how those three numbers turn a stiff follow into a character with personality.
- [Control Rig Full-Body IK in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/control-rig-full-body-ik-in-unreal-engine) (Epic Games, 2026). Setting up the position-based Full Body IK node: root, bone settings with limits and preferred angles, and effectors for head, hands and feet.
- [Animation Rigging](https://docs.unity3d.com/Packages/com.unity.animation.rigging@1.3/manual/index.html) (Unity, 2026). Constraints that add procedural motion on top of clips: Two Bone IK, Chain IK, Multi-Aim, Damped Transform and more, built on C# Animation Jobs.
- [Inverse Kinematics Returns to Godot 4.6](https://godotengine.org/article/inverse-kinematics-returns-to-godot-4-6/) (Silc Renew, 2025). The new IKModifier3D family (TwoBoneIK3D, FABRIK3D, CCDIK3D, JacobianIK3D, SplineIK3D) explained by its author, including what 'deterministic' means for IK.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/procedural-animation

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
