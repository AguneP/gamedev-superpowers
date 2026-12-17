---
name: game-vr
description: "Read before building or changing anything for VR (Quest, PSVR2, PC VR), in any engine (Godot, Unity, Unreal, three.js, custom), even when the request looks simple. Covers comfort and locomotion, reprojection, foveated rendering, stereo, physics hands, haptics and world scale."
---

# VR

Quest, PSVR2 and PC VR: frame pacing, comfort, hands and stereo.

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
| [Comfort: vignette, snap turn, teleport](lessons/vr-comfort.md) (motion sickness, VR sickness, simulator sickness, cybersickness, snap turning, teleport locomotion) | players feel sick after a few minutes of moving; turning with the stick makes people nauseous; playtesters close their eyes during cutscenes |
| [World scale and IPD](lessons/world-scale-ipd.md) (IPD, interpupillary distance, VR scale, giant feeling, miniature world effect, World to Meters) | the world looks like a dollhouse; player feels like a giant or a child; objects look the wrong distance away |
| [Physics hands](lessons/physics-hands.md) (physical hands, hand physics, hands clip through walls, hand collision, ConfigurableJoint hands, Boneworks) | hands go through walls and tables; held weapons pass through shields and enemies; pushing a door with the hand does nothing |
| [Haptics](lessons/haptics.md) (vibration, rumble, force feedback, controller vibration, haptic feedback, Meta Haptics SDK) | haptics feel like a cheap buzz; players cannot tell a light tap from a heavy hit; controller vibrates constantly and players turn it off |
| [Single-pass stereo](lessons/single-pass-stereo.md) (single pass instanced, multiview, instanced stereo, OVR_multiview, mobile multiview, stereo instancing) | CPU render thread doubles in VR; a custom shader only shows in one eye; post effect is offset or missing in the right eye |
| [Foveated rendering](lessons/foveated-rendering.md) (FFR, fixed foveated rendering, eye-tracked foveation, ETFR, dynamic foveation, VRS) | GPU-bound in VR even though the scene is simple; blocky or shimmering pixels at the edge of the headset view; standalone headset too hot or dropping frames on fill-rate heavy scenes |
| [Reprojection and missed frames](lessons/reprojection.md) (timewarp, asynchronous timewarp, ATW, asynchronous spacewarp, ASW, Application SpaceWarp) | the world judders when I turn my head; moving objects stutter in the headset but the PC fps counter looks fine; black or smeared edges at the side of the view during fast turns |
