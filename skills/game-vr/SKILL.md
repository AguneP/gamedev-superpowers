---
name: game-vr
description: "Use when building for Quest, PSVR2 or PC VR: comfort, reprojection, foveated rendering, stereo, hands, haptics and world scale."
---

# VR

Quest, PSVR2 and PC VR: frame pacing, comfort, hands and stereo.

Find the closest match below and read that lesson. Each one says when the technique fits and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Comfort: vignette, snap turn, teleport](lessons/vr-comfort.md) | players feel sick after a few minutes of moving; turning with the stick makes people nauseous; playtesters close their eyes during cutscenes |
| [World scale and IPD](lessons/world-scale-ipd.md) | the world looks like a dollhouse; player feels like a giant or a child; objects look the wrong distance away |
| [Physics hands](lessons/physics-hands.md) | hands go through walls and tables; held weapons pass through shields and enemies; pushing a door with the hand does nothing |
| [Haptics](lessons/haptics.md) | haptics feel like a cheap buzz; players cannot tell a light tap from a heavy hit; controller vibrates constantly and players turn it off |
| [Single-pass stereo](lessons/single-pass-stereo.md) | CPU render thread doubles in VR; a custom shader only shows in one eye; post effect is offset or missing in the right eye |
| [Foveated rendering](lessons/foveated-rendering.md) | GPU-bound in VR even though the scene is simple; blocky or shimmering pixels at the edge of the headset view; standalone headset too hot or dropping frames on fill-rate heavy scenes |
| [Reprojection and missed frames](lessons/reprojection.md) | the world judders when I turn my head; moving objects stutter in the headset but the PC fps counter looks fine; black or smeared edges at the side of the view during fast turns |
