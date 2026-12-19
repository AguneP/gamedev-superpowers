---
name: game-verify
description: "Measurement recipes and verification loops for game changes: jump arcs, input latency, frame-time vetting, screenshot diffs, network divergence, determinism, and generating a project-local verify skill. Use when choosing what to measure or checking before and after numbers. For engine-specific CLI runners, probes or project verify setup, use game-verify-godot, game-verify-unity, game-verify-unreal or game-verify-web. Not for plain code edits with a plain result."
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
2. **Change one thing**, then run the same probe again. If two fixes that share an assumption fail the same probe, stop tweaking: write down that premise and test it directly before trying a third.
3. **Try something that should fail.** Push past the edge the fix promises: a press just outside the coyote window, the next frame rate up, twice the objects. The fix should hold up to its limit and stop there.
4. **Show the output.** Put the numbers, or the before and after image, in the reply with the command that produced them and a clear verdict (pass, fail, or inconclusive).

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
| It lags or is slow | Median and p99 frame time, CPU time against GPU time, vetted across alternating runs | [performance](performance.md) |
| Freezes or stutters now and then | Frames over 2× the median, GC bytes per frame, first run against second run | [performance](performance.md) |
| Slow only with many objects | Median frame time at 100, 200, 400, 800 objects | [performance](performance.md) |
| Flicker, shimmer, z-fighting | Pixels that change between frames of a still camera | [visual](visual.md) |
| Looks wrong after a rendering change | Before and after screenshot diff; overdraw, wireframe or normals view | [visual](visual.md) |
| Banding in a gradient | Longest flat run along a ramp | [visual](visual.md) |
| Rubber banding, snapping, desync online | Position difference between server and client; snaps per minute; KB/s | [network](network.md) |
| Different result every run, or at another frame rate | First frame where two state hashes differ | [determinism](determinism.md) |

## Run the game (per-engine skills)

Open the skill for the project's engine to run probes, capture screenshots, or generate a reusable project-local verify skill:

| Engine | Skill | One-line start |
| --- | --- | --- |
| Godot 4 | [game-verify-godot](../game-verify-godot/SKILL.md) | `godot --headless --path . --scene res://tests/probe.tscn --fixed-fps 60 --quit-after 300` |
| Unity 6 | [game-verify-unity](../game-verify-unity/SKILL.md) | `Unity.exe -batchmode -nographics -projectPath P -executeMethod Ns.Class.Method -quit` |
| Unreal 5 | [game-verify-unreal](../game-verify-unreal/SKILL.md) | `UnrealEditor-Cmd.exe Proj.uproject -unattended -nullrhi -ExecCmds="Automation RunTests Name; Quit"` |
| Browser | [game-verify-web](../game-verify-web/SKILL.md) | Playwright script opening the page and reading `window.__game.state()` |

Headless means no pixels. If you need screenshots or GPU frame times, run with a renderer (or a virtual display) and leave out the headless switch.

## Generate a project-local verify skill

When a project has no scripted way to boot, drive inputs and prove behavior, open [project-skill.md](project-skill.md) together with the engine skill above to interview the repo and generate a committed `verify-<game>` skill (Launch, Doctor, Drive, Evidence, Cleanup, and a scenario map), proved end to end once before handing it off.

## Habits that keep a check honest

- Same machine, same scene, same build type (editor numbers are not player numbers).
- Skip the first seconds so shaders and caches settle, and alternate before/after runs (`A, B, A, B`) when reporting a speedup.
- Confirm the work actually ran without errors (nothing culled off-screen, no failed shader or skipped tick).
- Report the numbers, run count, spread and verdict in a line — say `inconclusive` when noise exceeds the delta or you cannot name the limiter, and say what you could not check and why.
- Keep the probe small. A 30-line scene or script that logs a CSV beats a framework.
- A flag you are unsure of is not an error. Each engine page cites its sources. Run the command once before building on it.

If you do not yet know what the symptom is, start with [gamedev-translator](../gamedev-translator/SKILL.md), then come back here to measure it. For the fix itself, the lessons in the game-feel, game-loop, game-performance and game-networking skills have starting values and traps.
