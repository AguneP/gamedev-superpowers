---
name: game-vr
description: "VR (Quest, PSVR2, PC VR): comfort and locomotion, world scale and IPD, physics hands, haptics, single-pass stereo, foveated rendering and reprojection. Use when building or changing anything for a headset, including small changes: comfort and frame-rate rules differ from flat games."
---

# VR

Latency, comfort, scale, hands, UI and the frame budget that every VR frame must fit.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [performance](../game-verify/performance.md); per engine: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Motion-to-photon latency](lessons/motion-to-photon.md) (motion-to-photon latency, head tracking latency, pose prediction, late latching, predicted display time, swimming) | world swims when turning the head; VR feels laggy; nausea during head turns |
| [Comfort: vignette, snap turn, teleport](lessons/vr-comfort.md) (motion sickness, VR sickness, simulator sickness, cybersickness, snap turning, teleport locomotion) | players feel sick after a few minutes of moving; turning with the stick makes people nauseous; playtesters close their eyes during cutscenes |
| [World scale and IPD](lessons/world-scale-ipd.md) (IPD, interpupillary distance, VR scale, giant feeling, miniature world effect, World to Meters) | the world looks like a dollhouse; player feels like a giant or a child; objects look the wrong distance away |
| [Haptics](lessons/haptics.md) (vibration, rumble, force feedback, controller vibration, haptic feedback, Meta Haptics SDK) | haptics feel like a cheap buzz; players cannot tell a light tap from a heavy hit; controller vibrates constantly and players turn it off |
| [Physics hands](lessons/physics-hands.md) (physical hands, hand physics, hands clip through walls, hand collision, ConfigurableJoint hands, Boneworks) | hands go through walls and tables; held weapons pass through shields and enemies; pushing a door with the hand does nothing |
| [UI in VR](lessons/vr-ui.md) (VR UI, world-space UI, angular size, pixels per degree, PPD, head-locked) | VR text is blurry or hard to read; menu follows the head uncomfortably; players struggle to press UI buttons |
| [Single-pass stereo](lessons/single-pass-stereo.md) (single pass instanced, multiview, instanced stereo, OVR_multiview, mobile multiview, stereo instancing) | CPU render thread doubles in VR; a custom shader only shows in one eye; post effect is offset or missing in the right eye |
| [Foveated rendering](lessons/foveated-rendering.md) (FFR, fixed foveated rendering, eye-tracked foveation, ETFR, dynamic foveation, VRS) | GPU-bound in VR even though the scene is simple; blocky or shimmering pixels at the edge of the headset view; standalone headset too hot or dropping frames on fill-rate heavy scenes |
| [Reprojection and missed frames](lessons/reprojection.md) (timewarp, asynchronous timewarp, ATW, asynchronous spacewarp, ASW, Application SpaceWarp) | the world judders when I turn my head; moving objects stutter in the headset but the PC fps counter looks fine; black or smeared edges at the side of the view during fast turns |
| [VR frame budgets](lessons/vr-frame-budget.md) (VR frame budget, render scale, adaptive resolution, stale frames, GPU bound, OVR Metrics Tool) | VR frame rate drops; judder in VR; stale or reprojected frames |
