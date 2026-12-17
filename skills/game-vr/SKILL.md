---
name: game-vr
description: "MUST read before building or changing anything for VR (Quest, PSVR2, PC VR). Covers comfort and locomotion, reprojection, foveated rendering, stereo, physics hands, haptics and world scale. Use even for simple requests."
---

# VR

Quest, PSVR2 and PC VR: frame pacing, comfort, hands and stereo.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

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
