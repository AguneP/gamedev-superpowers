# Throwing in VR

Also called: release velocity, throw velocity, throwing objects, XRGrabInteractable, throwSmoothingDuration, throwVelocityScale, velocity estimator, point of release, grab and throw, controller velocity, linear regression, ring buffer, XRToolsVelocityAverager.

Pick the speed the player meant, not the speed of the last frame. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/vr-throwing/

## Symptoms

- thrown objects drop at the player's feet in VR
- throwing in VR feels weak, as if underwater
- the same throw flies a different distance every time in VR
- throws go in the wrong direction after a snap turn
- a small flick of the wrist sends the object across the room
- object flies away when the player only wants to put it down
- throwing feels different on a 72 Hz and a 120 Hz headset

## Use it when

Use it whenever a player throws something by moving a tracked hand or controller and expects to hit what they aim at. A game where objects are only picked up and put down can keep the toolkit's default. If throwing is the main action, tune it with players and add a little aim help toward the target. A bow, a slingshot or a gun takes its speed from the string or the weapon, so none of this applies.

## Not when

Do not add a multiplier before checking which samples the average contains. Do not smooth the held object's visible motion to calm the throw, because that adds latency the player sees. Do not use the peak without the stop check. Do not add aim help until the release velocity is right, or it hides the error and fails at other distances. Do not judge throwing with a mouse or a simulator; the late finger is missing there.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- which samples are read: decides both the speed and the direction of the throw
- the point that is measured: controller or object, which differ by angular velocity times distance
- the trigger threshold for release: moves the release earlier or later
- the look-back time: how late a finger is forgiven, and how easily a put-down turns into a throw
- line fit or average: noise against lag
- velocity multiplier: changes the distance and leaves the direction and the spread alone
- aim help: bends a near miss toward a target
- gravity and drag of the object: change the arc after a correct release
- target size and distance: often the cheapest way to make throwing feel fair
- the space of the velocity: tracking space against world space after a turn or while moving

## Targets and checks

Record controller poses with timestamps for at least 20 real throws at one target, in a headset, from two or more people, and replay them through each estimator offline. Log the miss distance and its spread for each one: a constant miss means bias, a wide spread means noise or timing. Log the time between the fastest sample and the release event; the look-back must cover nearly all of them. Replay the same recording resampled to 72, 90 and 120 Hz and compare the speeds. Throw facing north, then after a 180 degree snap turn, and compare the direction with the hand's. Put an object down quickly 20 times and count how many fly off; the target is zero. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Record position, rotation and timestamp of the controller's grip pose every rendered frame while an object is held, in tracking space, in a ring buffer of about 0.3 s. Do not record the object's own transform. On release, compute the least-squares slope of position over time for every window of 5 consecutive samples that ends within the last 90 ms, and take the fastest. Compute the slope of the last 4 samples as well; if its length is under 35% of the fastest, use it instead, because the hand had stopped and the player is putting the object down. Skip samples that repeat the previous pose. Take angular velocity from the same window. Rotate both vectors by the rig's current rotation, add the rig's own velocity, make the body dynamic, then set linear and angular velocity in the same physics step. Ignore collisions between the object and the releasing hand until they no longer overlap. Trigger the release when the trigger falls a set amount below its highest value since the grab, not when it reaches zero. Expose the window length, the look-back time and the stop ratio as settings: 5 samples, 90 ms and 35% come from a simulated swing and have to be tuned with players.

- **Unity:** XRGrabInteractable averages velocity over throwSmoothingDuration (0.25 s by default, at most 20 frames), weighted by throwSmoothingCurve (flat by default), then multiplies by throwVelocityScale (1.5 by default). First try: a duration near 0.1 s, a curve that favors recent frames, and a scale of 1. For the peak and line method, turn throwOnDetach off and set Rigidbody.linearVelocity and angularVelocity yourself on selectExited after isKinematic is false. Raise Rigidbody.maxAngularVelocity, which is 7 rad/s by default; Valve's Throwable sets 50.
- **Unreal:** Sample the MotionControllerComponent's transform relative to the VR origin each tick into a ring buffer. On release call DetachFromComponent with KeepWorldTransform, SetSimulatePhysics(true), then SetPhysicsLinearVelocity (cm/s) and SetPhysicsAngularVelocityInRadians. Add the pawn's velocity.
- **Godot:** Godot XR Tools averages velocity_samples (5 by default) in function_pickup.gd and multiplies by impulse_factor (1.0). Replace XRToolsVelocityAverager with a buffer that keeps times and positions. On a RigidBody3D set freeze to false before linear_velocity and angular_velocity.

## Traps

Measuring the object instead of the controller: an object held 30 cm from the hand gains 3 m/s from a wrist turning at 10 radians per second. Setting the velocity while the body is still kinematic. Using the tracked velocity as a world velocity, so throws go the wrong way after a snap turn. Counting frames instead of milliseconds, so a throw feels different at 72 and 120 Hz. Hiding a weak average behind a multiplier. Leaving out the check for a stopped hand, so an object put down after a quick move flies off. Letting the object collide with the hand that lets it go.

## In VR

This lesson is VR-specific. Hand tracking has no trigger: the release comes from a pinch or grab opening, which has to be recognized from finger poses, and the hand can leave the cameras' view behind the head. Measure the delay there separately, look back further, and discard samples the runtime marks as not tracked. OpenXR gives velocity in the base space of the xrLocateSpace call, with flags that say whether it is valid.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Why Throwing in VR Sucks--and How to Make it Better](https://www.gamedeveloper.com/design/why-throwing-in-vr-sucks-and-how-to-make-it-better) (Charlie Deck, 2016). The maker of a game about throwing tries the average, then the peak, then a line through the last frames, and says what players felt each time. Also covers the controller's center of mass and the trigger threshold.
- [SteamVR Unity Plugin: Throwable.cs](https://github.com/ValveSoftware/steamvr_unity_plugin/blob/master/Assets/SteamVR/InteractionSystem/Core/Scripts/Throwable.cs) (Valve, 2019, GetReleaseVelocities). Three ways to pick the release velocity side by side, and a curve that scales slow releases.
- [SteamVR Unity Plugin: SteamVR_RingBuffer.cs](https://github.com/ValveSoftware/steamvr_unity_plugin/blob/master/Assets/SteamVR/Scripts/SteamVR_RingBuffer.cs) (Valve, 2019, GetTopVelocity and GetAverageVelocities). The look back for the fastest frame. SteamVR_Behaviour_Pose asks for the last 10 frames and averages two.
- [XRGrabInteractable](https://docs.unity3d.com/Packages/com.unity.xr.interaction.toolkit@3.0/api/UnityEngine.XR.Interaction.Toolkit.Interactables.XRGrabInteractable.html) (Unity, throwSmoothingDuration, throwSmoothingCurve, throwVelocityScale). What each throw setting in Unity does, including the limit of 20 frames.
- [XRGrabInteractable.cs](https://github.com/needle-mirror/com.unity.xr.interaction.toolkit/blob/master/Runtime/Interaction/Interactables/XRGrabInteractable.cs) (Unity (package mirror by Needle), k_DefaultThrowSmoothingDuration and GetSmoothedVelocityValue). The defaults, 0.25 s and a scale of 1.5, and the weighted average itself.
- [Godot XR Tools: velocity_averager.gd](https://github.com/GodotVR/godot-xr-tools/blob/master/addons/godot-xr-tools/misc/velocity_averager.gd) (Godot XR Tools contributors). A short, readable average: total distance over total time. function_pickup.gd uses 5 samples.
- [Object Interaction Part 3: Releasing Objects](https://developers.meta.com/vr/blog/object-interaction-part-3-releasing-objects/) (Eric Cosky (Oculus), 2017). Why a held object may have no useful velocity of its own, and how far to go with aim help.
- [FauxThrow: Exploring the Effects of Incorrect Point of Release in Throwing Motions](https://arxiv.org/abs/2208.02166) (Goksu Yamac, Carol O'Sullivan, 2022). People watched throws released up to 50 ms early or late. Errors of 20 ms and more were noticed. The related work covers accuracy of real throws in VR.
- [XrSpaceVelocity](https://registry.khronos.org/OpenXR/specs/1.1/man/html/XrSpaceVelocity.html) (Khronos Group, 2026). Which point the runtime's velocity belongs to, in which space it is expressed, and the flags that say it is valid.
