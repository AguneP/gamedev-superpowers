# Inertialization

Also called: inertial blending, inertialized transition, pose offset, velocity continuity, dead blending, animation pop, transition blending, half-life decay, Inertialization node, Dead Blending node.

Interrupt a gesture without snapping the wrist. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/inertialization/

## Symptoms

- character pops when an attack is cancelled into a dodge
- second transition pops when it interrupts the first
- transitions are expensive because two animations play at once
- arm swings too far just after a transition
- footsteps or events go missing after switching to inertial blending

## Use it when

Use it when a character changes its mind often: attacks that cancel, dodges, sudden stops, motion matching that jumps between frames ten times a second. It removes the second animation from the cost of every transition. Keep an ordinary crossfade when the old clip still has footsteps or events to fire, when two poses must stay in step, such as a walk turning into a run, or when a long, visible blend is what you want.

## Not when

Use an ordinary crossfade when the old clip must keep firing events, when two clips share footfalls, or for slow blends over about half a second. For two poses that are far apart use dead blending, which fades between two poses and so stays between them. Do not hide a wrong transition with a longer fade: choose a better entry frame.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Entry frame of the new clip: a closer pose needs less correction
- Half-life: longer hides more and floats more
- Source of x and v: the shown pose, not the clip, or the second transition pops
- Order in the frame: before foot IK, or the feet slide
- Pops that remain with this on: root motion, a level of detail change or an IK weight that switches in one frame

## Shipping bar

What a shipped version does that a first working version leaves out: The Coalition dropped crossfades for a post-process in Gears of War: only the new animation is evaluated, so a frame costs the same whether or not anyone is changing state, and the old pose's offset and speed decay on a fifth-order curve. A speed that points away from the target is set to zero, and the blend is shortened when the offset would otherwise overshoot. Offsets are taken from the poses last shown, so a transition can interrupt another. The same request also hides root snaps, such as turning the character at once when a sprint starts.

Signs of the first-try version, to look for in a render or a run:
- A one-frame pose pop on a transition, or on the second of two quick transitions
- The motion slows to a near stop and starts again at the change, a kink in the joint curve
- A hand or weapon dips well past the new pose before coming back
- A periodic motion bleeds through the next clip while the two are mixed
- Animation cost rises when many characters change state on the same frame

From [Inertialization: High-Performance Animation Transitions in 'Gears of War'](https://www.gdcvault.com/play/1025331/Inertialization-High-Performance-Animation).

## Targets and checks

Record every joint's shown angle for one frame before and two after a cut: at 60 fps the first step may exceed what the shown speed explains by at most 3% of the offset x (a hard cut gives 100%). With x = 50 degrees, v = 0 and a half-life of 0.1 s, 60% must remain at 0.1 s, 8% at 0.3 s and under 1% at 0.5 s. Cut again halfway through the fade and repeat the first test. Run at 30 and 144 fps: the shown angle at 0.2 s must agree within 1 degree. Log the largest overshoot. Assert that exactly one clip is evaluated during the transition, and that no gameplay event was lost. Runnable recipes: [visual](../../game-verify/visual.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Keep the last two poses that were shown. On a transition, switch to the new clip at once and store, per joint, the offset x = shown - new and the speed v = shownSpeed - newSpeed, with speeds from finite differences. Use the shortest rotation as an axis-angle vector for joints, and only the root and pelvis for positions. Every frame add x to the new pose and decay it with a critically damped spring: y = 2 ln2 / halfLife, j = v + x*y, x = exp(-y*dt) * (x + j*dt), v = exp(-y*dt) * (v - j*y*dt). Start with a half-life of 0.1 s; 8% remains after 0.3 s. If v points away from the new pose, set that part to 0. When a transition interrupts another, take x and v from the shown pose, which already holds the old correction. Move events the game depends on out of the old clip, because it stops playing. Run foot IK afterwards.

- **Unity:** Animator transitions only crossfade. Write the correction as an animation job: an AnimationScriptPlayable at the end of the PlayableGraph that reads and writes joints through TransformStreamHandle, with the offsets in a NativeArray.
- **Unreal:** Put one Inertialization or Dead Blending node after the state machines and before IK, then set the transitions or blend nodes to inertialization. Without that node the request logs an error. Notifies of the old animation stop when the blend begins. Epic's page says Dead Blending tends to do better between poses that are far apart and follows the transition's blend curve, which Inertialization ignores.
- **Godot:** There is no built-in node for it. Write a SkeletonModifier3D: it runs after the AnimationTree, reads the new pose and adds the offset in _process_modification_with_delta(). Keep it above the IK modifiers in the Skeleton3D's children.

## Traps

Reinterrupting from the raw clip loses the still-visible correction. Capture the current displayed pose and velocity. Large incoming speeds can also produce overshoot, so drop a speed that points away from the new pose, or shorten the fade. Reading the speed from the clip instead of from the last two poses on screen brings the pop back. Using it on two poses that are far apart makes the limbs float through strange places; shorten the fade or use a crossfade. Correct the feet with IK after it, not before.

## In VR

Never add an offset to a tracked head or hand. Use it for legs, body and fingers, and for remote avatars.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Inertialization: High-Performance Animation Transitions in 'Gears of War'](https://www.gdcvault.com/play/1025331/Inertialization-High-Performance-Animation) (David Bollo (Microsoft), 2018). The blending method motion matching depends on: a decaying offset from the old pose instead of evaluating two animations, with the maths for vectors and quaternions. Free on GDC Vault.
- [Animation Blueprint Blend Nodes in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-blueprint-blend-nodes-in-unreal-engine) (Epic Games). Check inertialization placement, duration and the handling of outgoing notifications.
- [Dead Blending](https://www.theorangeduck.com/page/dead-blending) (Daniel Holden, 2023). A simpler alternative to offset inertialization: extrapolate the old pose forward and cross-fade. Includes working code and honest notes on where it fails.
- [Spring-It-On: The Game Developer's Spring-Roll-Call](https://theorangeduck.com/page/spring-roll-call) (Daniel Holden, 2021). Go to the section called Inertialization: a few lines of code fade the offset with a spring, with an interactive plot. The version most people should start from.

Shipped games:

- **Gears of War 4**: The Coalition kept the immediate turn and smoothed the visible discontinuity. The old pose and its velocity supplied the starting offset, which decayed as the new animation played. [Inertialization: High-Performance Animation Transitions in Gears of War](https://media.gdcvault.com/gdc2018/presentations/bollo_david_inertialization_high_performance.pdf)
