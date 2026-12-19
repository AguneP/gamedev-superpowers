---
name: game-verify-unity
description: "Verify Unity 6 games from the command line: -batchmode and -executeMethod runners, PlayMode and EditMode Unity Test Framework, InputTestFixture, Time.captureDeltaTime, Physics.Simulate, ScreenCapture, ProfilerRecorder, Unity.PerformanceTesting, and generating a project-local verify skill. Use after changing Unity gameplay, feel, rendering or performance, or when setting up repeatable Unity verification. Not for Godot, Unreal or browser games, or plain code edits."
---

# Verify Unity 6 games

Run Unity 6 tests and probes from the command line, drive input with `InputTestFixture`, step time and physics deterministically, capture screenshots, and record frame time and GC allocations. Full flags, code snippets, traps and sources live in [recipes.md](recipes.md).

## Workflow

1. **Reproduce first.** Run a minimal PlayMode test or `-executeMethod` probe against the current build and confirm it fails on the bug. A check that already passes before the fix proves nothing.
2. **Fix time, seed and input.** Set `Time.captureDeltaTime` (and `Physics.simulationMode = SimulationMode.Script` when stepping physics by hand), seed `Unity.Mathematics.Random` or `System.Random`, and feed scripted input. See [determinism](../game-verify/determinism.md).
3. **Change one thing and re-run.** Push past the promised limit (outside a forgiveness window, across 30/60/144 fps, or at 2× object count) to confirm both pass and fail edges.
4. **Question the premise if stuck.** If two fixes that share an assumption fail the same check, stop tweaking: write down the shared premise and test it directly before trying a third.
5. **Report the proof.** Give the exact Unity command, NUnit XML or CSV/image summary, and whether the result passed, failed or was inconclusive. Say what you could not run (for example screenshots under `-nographics` or player builds vs editor).

## Quick commands

| Goal | Starting point | Details |
| --- | --- | --- |
| Headless editor method | `Unity.exe -batchmode -nographics -projectPath P -executeMethod Ns.Class.Method -quit -logFile verify.log` | [recipes.md](recipes.md) |
| PlayMode / EditMode tests | `Unity.exe -runTests -batchmode -projectPath P -testPlatform PlayMode -testResults results.xml` (omit `-quit`) | [recipes.md](recipes.md) |
| Jump arc, input, camera, hit stop | `InputTestFixture` + `TrajectoryLog` in `FixedUpdate` / `LateUpdate` | [feel](../game-verify/feel.md), [recipes.md](recipes.md) |
| Screenshots & URP debug views | Drop `-nographics`; `WaitForEndOfFrame` + `ScreenCapture` or `RenderTexture.ReadPixels` | [visual](../game-verify/visual.md), [recipes.md](recipes.md) |
| Frame time, GC, Performance Testing | `QualitySettings.vSyncCount = 0`, `ProfilerRecorder`, `FrameTimingManager`, `Measure.Frames()` | [performance](../game-verify/performance.md), [recipes.md](recipes.md) |
| Multiplayer delay / loss | `UnityTransport.SetDebugSimulatorParameters` (dev builds) + Multiplayer Play Mode | [network](../game-verify/network.md) |

`-nographics` skips the graphics device and cannot produce screenshots or GPU timings. Do not add `-quit` to `-runTests`, because Unity can exit before tests finish.

## Set up a project-local `verify-<game>` skill

When a Unity project has no scripted verification loop yet, generate a project-local skill following [project-skill.md](../game-verify/project-skill.md). Interview these files in the repo first instead of asking the user:

- `ProjectSettings/ProjectVersion.txt`: read the exact Unity editor version to locate the matching Unity Hub binary (`Editor/Unity` or `Unity.exe`).
- `Packages/manifest.json`: check for `com.unity.test-framework`, `com.unity.inputsystem` (vs legacy `Input.GetKey`, which `InputTestFixture` cannot drive), `com.unity.test-framework.performance`, URP/HDRP, and Netcode for GameObjects.
- `ProjectSettings/EditorBuildSettings.asset`, `Assets/**/*.inputactions`, and existing `Tests/` `.asmdef` files: find real scene paths, input action maps, and test assembly setup.
- **Doctor & Isolation check:** verify no open Unity Editor holds the project lock (`Temp/UnityLockfile`), confirm the matching Unity binary exits cleanly on a minimal check, and verify `-logFile` and `-testResults` paths are writable. Unity cannot open two editor instances on the same project folder at once — state this lock rule clearly in the generated skill.
- **Cleanup & Proof:** kill only the Unity PID started by the run if it hangs, preserve `results.xml`, `verify.log`, CSVs, and PNGs outside `Temp/`, run the generated skill end to end once (and confirm it fails on a broken case), and confirm the proof survives cleanup.
