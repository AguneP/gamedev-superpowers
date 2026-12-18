---
name: game-verify
description: "Runnable checks for game changes: headless runs and input probes for Godot, Unity, Unreal and browser games, trajectory and frame-time logs, screenshot diffs, network divergence and determinism. Use after changing gameplay, feel, rendering, performance or netcode, before saying the change works. Not for plain code edits with a plain result."
---

# Game verify

You can edit a game, but you cannot see it or feel it. A jump that "feels floaty", a camera that "jitters" or a hit that "has no weight" is invisible to you. A change can compile, pass every test and still make the game worse.

This is a toolbox, not a procedure. Open it when you want proof that a change worked. Skip it when the edit is plain code with a plain result.

## The loop

Turn the symptom into a number or an image, take it before the change, take it again after, and compare.

- **Number:** apex height, frame time, packets dropped, pixels changed. Write it to a CSV from inside the game, then summarise it with a few lines of Python.
- **Image:** a screenshot or a short sequence from a fixed camera. Compare it with the one from before.
- **Repeatable:** fix the random seed, the time step and the input, so two runs of the same build give the same result. If they do not, the comparison means nothing. See [determinism](determinism.md).

1. **Reproduce first.** Write the probe and run it on the current build. It should show the bug (the late jump is rejected, the frame spikes). A check that already passes before the fix proves nothing.
2. **Change one thing**, then run the same probe again.
3. **Try something that should fail.** Push past the edge the fix promises: a press just outside the coyote window, the next frame rate up, twice the objects. The fix should hold up to its limit and stop there.
4. **Show the output.** Put the numbers, or the before and after image, in the reply with the command that produced them.

Unit tests can all pass while the game is broken, so measure the running game, not just the functions.

Guessing is cheap and often right. Measuring is for when a wrong guess costs a round trip with the user, or when "better" has to be shown.

## What to measure

| Symptom | Measure | Recipe |
| --- | --- | --- |
| Jump feels floaty, heavy or short | Apex height, time to apex, air time, hang time | [feel](feel.md) |
| Controls feel late or mushy | Frames from input to first visible response | [feel](feel.md) |
| Jumps at ledges or just before landing are lost | Does a press N ms off the edge still jump, at 30, 60 and 144 fps? | [feel](feel.md) |
| Camera jitters or lags | Camera jerk, velocity sign flips, step spread | [feel](feel.md) |
| Hits feel weightless | Frames the world stands still at contact | [feel](feel.md) |
| It lags or is slow | Median and p99 frame time, CPU time against GPU time | [performance](performance.md) |
| Freezes or stutters now and then | Frames over 2× the median, GC bytes per frame, first run against second run | [performance](performance.md) |
| Slow only with many objects | Median frame time at 100, 200, 400, 800 objects | [performance](performance.md) |
| Flicker, shimmer, z-fighting | Pixels that change between frames of a still camera | [visual](visual.md) |
| Looks wrong after a rendering change | Before and after screenshot diff; overdraw, wireframe or normals view | [visual](visual.md) |
| Banding in a gradient | Longest flat run along a ramp | [visual](visual.md) |
| Rubber banding, snapping, desync online | Position difference between server and client; snaps per minute; KB/s | [network](network.md) |
| Different result every run, or at another frame rate | First frame where two state hashes differ | [determinism](determinism.md) |
| Browser game, any of the above | Same checks, with Playwright driving the page | [web](web.md) |

## Run the game

| Engine | Page | One-line start |
| --- | --- | --- |
| Godot 4 | [godot](godot.md) | `godot --headless --path . --scene res://tests/probe.tscn --fixed-fps 60 --quit-after 300` |
| Unity 6 | [unity](unity.md) | `Unity.exe -batchmode -nographics -projectPath P -executeMethod Ns.Class.Method -quit` |
| Unreal 5 | [unreal](unreal.md) | `UnrealEditor-Cmd.exe Proj.uproject -unattended -nullrhi -ExecCmds="Automation RunTests Name; Quit"` |
| Browser | [web](web.md) | a Playwright script that opens the page and reads `window.__game.state()` |

Headless means no pixels. If you need screenshots, run with a renderer (or a virtual display) and leave out the headless switch. Each page says which flags allow it.

## Habits that keep a check honest

- Same machine, same scene, same build type (editor numbers are not player numbers).
- Skip the first seconds. Shaders and caches settle.
- Report the numbers and what they mean in a line, not a wall of logs. Say what you could not check and why.
- Keep the probe small. A 30-line scene or script that logs a CSV beats a framework.
- A flag you are unsure of is not an error. Each page cites its sources. Run the command once before building on it.

If you do not yet know what the symptom is, start with [gamedev-translator](../gamedev-translator/SKILL.md), then come back here to measure it. For the fix itself, the lessons in the game-feel, game-loop, game-performance and game-networking skills have starting values and traps.
