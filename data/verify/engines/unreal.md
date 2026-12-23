# Verify Unreal Engine 5 games

Run Unreal Engine 5 automation tests, Gauntlet sessions, deterministic ticks, offscreen screenshots, CSV Profiler runs, and Unreal Insights traces from the command line. Full flags, code snippets, traps and sources live in [recipes.md](unreal-recipes.md).

## Workflow

1. **Reproduce first.** Run a minimal C++ Automation Test, Spec, or Functional Test against the current build and confirm it fails on the bug. A check that already passes before the fix proves nothing.
2. **Fix time, seed and input.** Pass `-deterministic -fps=60 -benchmark` for a fixed step, seed your own `FRandomStream` (the flag does not make `FMath::Rand` repeat), and drive inputs deterministically. See [determinism](../determinism.md).
3. **Change one thing and re-run.** Push past the promised edge (outside a timing window, across tick rates, or under heavier scene load) to verify both pass and fail bounds.
4. **Question the premise if stuck.** If two fixes that share an assumption fail the same check, stop tweaking: write down the shared premise and test it directly before trying a third.
5. **Report the proof.** Give the exact `UnrealEditor-Cmd` or `RunUAT` command, report or CSV/image summary, and whether the result passed, failed or was inconclusive. Note editor (`PIE`) vs `-game` or packaged-build overhead.

## Quick commands

| Goal | Starting point | Details |
| --- | --- | --- |
| Headless automation tests | `UnrealEditor-Cmd.exe Proj.uproject -unattended -nullrhi -nosplash -ReportExportPath=dir -ExecCmds="Automation RunTests Name; Quit"` | [recipes.md](unreal-recipes.md) |
| Gauntlet editor / packaged run | `RunUAT.bat RunUnreal -test=UE.EditorAutomation -runtest=Name -project=Proj.uproject -build=editor` | [recipes.md](unreal-recipes.md) |
| Screenshots & debug viewmodes | Drop `-nullrhi`, pass `-RenderOffScreen -ResX=1280 -ResY=720`, run `HighResShot` some frames after start (`-csvExecCmds`), or a Functional Screenshot Test | [visual](../visual.md), [recipes.md](unreal-recipes.md) |
| Frame time, CSV Profiler, Insights | `stat unit`, `csvprofile frames=N`, or `-game -trace=cpu,frame,bookmark -tracefile=run.utrace` | [performance](../performance.md), [recipes.md](unreal-recipes.md) |
| Multiplayer delay / loss | `NetEmulation.PktLag`, `PktLoss`, `PktJitter` via console, CLI, or `DefaultEngine.ini` | [network](../network.md) |

`-nullrhi` draws nothing and `HighResShot` then saves a black picture; switch to `-RenderOffScreen` for headless screenshots. End a test run with `; Quit` inside the `Automation` command. `-TestExit` returns 0 even when a test failed. Between other console commands, `-ExecCmds` splits at commas.

## Set up a project-local `verify-<game>` skill

When an Unreal project has no scripted verification loop yet, generate a project-local skill following [project-skill.md](../project-skill.md). Interview these files in the repo first instead of asking the user:

- `*.uproject`: read `EngineAssociation` (engine version/build), enabled plugins (Functional Testing Editor, Automation Driver, Gauntlet, Enhanced Input), and C++ modules.
- `Config/DefaultEngine.ini`, `Config/DefaultGame.ini`, and `Config/DefaultInput.ini`: read default maps, fixed frame rate or substepping settings, RHI/renderer settings, and input bindings.
- `Source/` and `Content/`: detect existing `IMPLEMENT_SIMPLE_AUTOMATION_TEST` / `*.spec.cpp` suites, Functional Test maps, and any packaged target output directory.
- **Doctor check:** verify `UnrealEditor-Cmd` (and `RunUAT` if using Gauntlet) matches `EngineAssociation`, the project's editor target compiles, and `-ABSLOG` / `-ReportExportPath` directories are writable.
- **Cleanup & Proof:** copy automation JSON/HTML reports, `Saved/Profiling/CSV`, `Saved/Screenshots`, or `.utrace` artifacts to the skill's named evidence directory before cleaning scratch maps or temporary `.ini` overrides; kill only the spawned PID if a run hangs; prove the generated skill end to end once (including a failing check) and confirm evidence survives cleanup.
