# Verify in Unreal Engine 5

**Contents:** Flags worth knowing · Automation tests · Fix the frame step · Screenshots · Frame time · Common traps · Sources

Run tests without a window, fix the frame rate, take screenshots, record frame time. The commands come from the Epic docs. Those marked **ran** were run on an installed UE 5.8.1 on Windows with a small C++ project, and the text says what happened. The rest are from the docs only, so run each of those once before you trust it.

## Flags worth knowing

All of these are on Epic's command-line reference:

| Flag | What it does |
| --- | --- |
| `-unattended` | Run with no prompts or dialogs |
| `-nullrhi` | Null rendering hardware interface, runs headless. Nothing is drawn, so screenshots come out black |
| `-RenderOffScreen` | Render without showing a window. Use this when you need pixels but have no screen |
| `-ResX=1280 -ResY=720` (or `-Res=1280x720`), `-ForceRes`, `-windowed` | Set the window size and mode |
| `-ExecCmds="cmd1, cmd2"` | Run console commands at startup, split at **commas** (ran). `"r.VSync; Quit"` is sent as one command: it neither prints the variable nor quits. Only `Automation` splits its own text at `;`. Put single quotes around a value that contains commas |
| `-benchmark`, `-fps=60` | Benchmark mode, and a fixed tick rate in frames per second |
| `-deterministic` | Shortcut for `-UseFixedTimeStep -FixedSeed`. It does not make `FMath::Rand` repeat, see [below](#fix-the-frame-step) |
| `-nosplash`, `-log`, `-stdout` | No splash screen, open a log window, send the log to stdout |
| `-ABSLOG=path` | Absolute log file path |
| `-ReportExportPath=dir` | Where the automation report goes |

## Automation tests

Write a test in C++ (from Epic's "Write C++ Tests"):

```cpp
#include "Misc/AutomationTest.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FJumpTest, "MyGame.Movement.Jump",
    EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)

bool FJumpTest::RunTest(const FString& Parameters)
{
    float JumpSpeed = 600.f, Gravity = 1200.f;
    float Apex = (JumpSpeed * JumpSpeed) / (2.f * Gravity);   // 150
    TestEqual(TEXT("apex height"), Apex, 150.f);
    return true;                                              // true = pass
}
```

- Use `IMPLEMENT_COMPLEX_AUTOMATION_TEST` for one test over many inputs. Use `DEFINE_LATENT_AUTOMATION_COMMAND` with `ADD_LATENT_AUTOMATION_COMMAND` to wait across frames: a latent command's `Update` returns `true` when finished and `false` to be called again next frame.
- Spec style (`BEGIN_DEFINE_SPEC` / `DEFINE_SPEC`, in `*.spec.cpp` files) gives `Describe` and `It` blocks and `TestTrue` / `TestEqual`.
- Functional Tests: drop an `AFunctionalTest` actor in a test level. It has `PrepareTest`, `IsReady`, `OnTestStart` and `OnTestFinished`. Call `FinishTest` when done. Screenshot comparison uses the Functional Screenshot Test actor. Captures land in `Saved/Automation/Comparisons`.
- Automation Driver (`IAutomationDriverModule::Get().Enable()`, `CreateDriver()`) simulates user input for UI tests.

Run from the command line (ran, about 30 s for a small project):

```
UnrealEditor-Cmd.exe MyGame.uproject -unattended -nullrhi -nosplash -ReportExportPath=C:\reports ^
  -ExecCmds="Automation RunTests MyGame.Movement; Quit"
```

Read the result from the exit code, then from `index.json` in the report folder:

| Case (ran) | Exit code |
| --- | --- |
| Every test passed | 0 |
| A test failed | 255 in a Windows shell (the log says -1) |
| No test matched the name | 255, with `No automation tests matched` in the log |
| A test failed, and the run was ended by `-TestExit="Automation Test Queue Empty"` | **0**. A failed test looks like a pass, so end with `; Quit` |

- Write `; Quit`, not `, Quit`. After a comma it is a separate console command, which does not close the editor, and the process stays open until something kills it. To close the editor without running tests, use `QUIT_EDITOR`. In a `-game` run, `Quit` works.
- `index.json` starts with a byte order mark. In Python, open it with `encoding="utf-8-sig"`, because `json.load` rejects it as plain UTF-8. The counts are `succeeded`, `succeededWithWarnings`, `failed` and `notRun`.

You can also open **Window > Test Automation** in the editor (Session Frontend) and run the same tests there.

### Gauntlet

Gauntlet runs sessions of the game and checks the result. The first command ran on 5.8.1 and returned 0 when the test passed and 152 when it failed. The second needs a packaged build and was not run.

```
RunUAT.bat RunUnreal -test=UE.EditorAutomation -runtest=MyGame.Movement -project=C:\path\MyGame.uproject -build=editor
RunUAT.bat RunUnreal -test=UE.TargetAutomation  -runtest=MyGame.Movement -project=C:\path\MyGame.uproject -build=C:\path\PackagedGame
```

`-ResumeOnCriticalFailure` lets the run continue after a crash. On Windows the editor run opens a console window. A click inside it selects text and freezes the run until you press Esc.

## Fix the frame step

- `-deterministic -fps=60` makes every frame exactly 1/60 s (ran). `-benchmark` turns on benchmark mode, which also makes `-BENCHMARKSECONDS=4` end the run after that much game time. Read [determinism.md](../determinism.md).
- **Seed the random numbers yourself.** With `-deterministic`, `FMath::Rand` gave different values in every one of seven `-game` runs, already on the first frame. `FMath::GetRandSeed` (the seed behind `FMath::SRand`) was 0 in the four runs that logged it. After calling `FMath::RandInit(1234)` in game code, three runs matched value for value. Better still, give each system its own `FRandomStream` with a seed you log, because engine code can also draw from the shared `FMath::Rand`.
- A fixed step makes every frame the same game time, so a log row means the same thing on a slow and a fast machine.

## Screenshots

Needs a renderer, so not `-nullrhi`. Use `-RenderOffScreen` or a real window.

- Console: `HighResShot 2` (twice the screen resolution), `HighResShot 3840x2160`, or `Shot` (the F9 key). Full form: `HighResShot filename=PATH (XxY or multiplier) CaptureX CaptureY CaptureW CaptureH ...`.
- Files go to `Saved/Screenshots/WindowsEditor` when you run the editor binary with `-game` (ran). The folder is named after the platform, so a packaged Windows game uses `Windows`.
- Do not take the picture from `-ExecCmds`. It fires on the first frame, before the sky and materials are ready: the picture had engine warning text across the sky (ran). Wait for a later frame, either in a test with a latent command, or with no code by letting the CSV Profiler run a command on a frame you choose (ran):

```
UnrealEditor-Cmd.exe MyGame.uproject -game -unattended -nosplash -RenderOffScreen -ResX=1280 -ResY=720 -ForceRes -windowed ^
  -deterministic -fps=60 -benchmark -ExecCmds="csvprofile frames=120" -csvExecCmds="60:HighResShot 1920x1080" -ExitAfterCsvProfiling
```

- `-csvExecCmds` takes `frame:command` pairs split at commas, so one run can switch view mode and take a picture several times: `"60:viewmode unlit,90:HighResShot filename=unlit 1,120:viewmode shadercomplexity,150:HighResShot filename=complexity 1"` (ran).
- `HighResShot` leaves out `stat` text. Use `shot showui` when the picture must show `stat` output (ran).
- View modes for debug pictures: `viewmode wireframe`, `viewmode unlit`, `viewmode lightingonly`, `viewmode shadercomplexity`, `viewmode lightcomplexity`. See [visual.md](../visual.md).

## Frame time

On screen, as text you can read from a screenshot or the log:

- `stat unit` shows Frame, Game, Draw, RHIT and GPU times in ms, then memory, render resolution, draw calls and primitives (ran). The biggest of Game, Draw, RHIT and GPU is the bottleneck.
- `stat fps` shows frames per second. Prefer ms from `stat unit`. See [performance.md](../performance.md).
- `stat GPU` shows GPU cost per pass. It needs no other setting (ran). `stat SceneRendering` shows general rendering counts.
- `stat startfile` and `stat stopfile` are gone in 5.8: they are compiled out by default and write nothing (ran). Before 5.8 they wrote a `.uestats` file to `Saved/Profiling/UnrealStats`. Use a trace or the CSV Profiler.

### CSV Profiler

A light profiler that writes one row per frame. Capture a fixed number of frames and exit (ran):

```
UnrealEditor-Cmd.exe MyGame.uproject -game -unattended -RenderOffScreen -ExecCmds="csvprofile frames=600" -ExitAfterCsvProfiling
```

The file goes to `Saved/Profiling/CSV/Profile(<date>_<time>).csv`. `csvprofile start` and `csvprofile stop` do the same by hand. Related flags are `-csvCategories`, `-csvMetadata` and `-csvGpuStats`.

`-csvCaptureFrames=N` also captures, but from engine start, so loading is in the numbers. It has two traps (ran):

- From the editor binary the file landed in `%LOCALAPPDATA%\UnrealEngine\5.8\Saved\Profiling\CSV`, not in the project. The log line `Writing CSV to file` has the path.
- All projects share that folder, and the default name is only a time in seconds. When two runs start in the same second, the second logs `Failed to create CSV file ... Capture will not start`, and because no capture ever ends, `-ExitAfterCsvProfiling` never closes it.

`csvprofile` can hit the same clash inside one project. For runs side by side, name each file first: `-ExecCmds="csvprofile startfile=run_a.csv, csvprofile frames=600"` (ran). Always put a time limit on the process.

The columns include `FrameTime`, `GameThreadTime`, `RenderThreadTime` and `GPUTime`, in ms. The file ends with the header again and then a row of metadata, so drop the last two rows:

```python
import csv
with open(path, encoding="utf-8-sig", newline="") as f:
    rows = list(csv.reader(f))
head, frames = rows[0], rows[1:-2]
frame_ms = [float(r[head.index("FrameTime")]) for r in frames]
```

Then use the code in [performance.md](../performance.md).

### Unreal Insights

Record a trace, then open it in Unreal Insights (`Engine/Binaries/<Platform>/UnrealInsights`).

```
UnrealEditor.exe MyGame.uproject -game -trace=cpu,frame,bookmark -tracefile=C:\traces\run1.utrace
```

- `-trace=` picks channels. `cpu,frame,bookmark` gives CPU events, frame markers and bookmarks. Add `log` for log messages.
- `-statnamedevents` adds stat names to the trace.
- At runtime: `Trace.File <path> <channels>` starts and `Trace.Stop` ends it. `Trace.Start` still works in 5.8 but logs that it is being replaced by `Trace.File` (ran).
- `UnrealInsights -OpenTraceFile=run1.utrace` opens a file.

## Common traps

- `-nullrhi` plus `HighResShot` writes a PNG of the right size that is solid black (ran), so a check that only looks for the file passes. Switch to `-RenderOffScreen`, and check that the picture has more than one color.
- The editor in PIE has editor overhead. Time a `-game` run or a packaged build.
- First frames are slow while shaders compile. Skip them or measure twice ([performance.md](../performance.md)).

## Sources

- https://dev.epicgames.com/documentation/en-us/unreal-engine/unreal-engine-command-line-arguments-reference
- https://dev.epicgames.com/documentation/en-us/unreal-engine/write-cplusplus-tests-in-unreal-engine
- https://dev.epicgames.com/documentation/en-us/unreal-engine/automation-spec-in-unreal-engine
- https://dev.epicgames.com/documentation/en-us/unreal-engine/automation-driver-in-unreal-engine
- https://dev.epicgames.com/documentation/en-us/unreal-engine/automation-test-framework-in-unreal-engine
- https://dev.epicgames.com/documentation/en-us/unreal-engine/functional-testing-in-unreal-engine
- https://dev.epicgames.com/documentation/en-us/unreal-engine/screenshot-comparison-tool-in-unreal-engine
- https://dev.epicgames.com/documentation/unreal-engine/gauntlet-automation-framework-in-unreal-engine
- https://dev.epicgames.com/documentation/unreal-engine/running-gauntlet-tests-in-unreal-engine
- https://dev.epicgames.com/documentation/en-us/unreal-engine/taking-screenshots-in-unreal-engine
- https://dev.epicgames.com/documentation/unreal-engine/stat-commands-in-unreal-engine
- https://dev.epicgames.com/documentation/unreal-engine/unreal-insights-in-unreal-engine
- https://dev.epicgames.com/documentation/en-us/unreal-engine/unreal-insights-reference-in-unreal-engine-5
- https://dev.epicgames.com/documentation/en-us/unreal-engine/viewport-modes-in-unreal-engine
- https://docs.unrealengine.com/4.27/TestingAndOptimization/PerformanceAndProfiling/CSVProfiler (4.27, from a search result summary; the page itself refused a fetch)
- https://forums.unrealengine.com/t/running-the-compile-blueprints-test-via-commandlet-does-not-work-correctly-when-using-the-setfilter-option/2655309 (Epic staff: put Quit in -ExecCmds, `-TestExit` is outdated)
- Engine source, UE 5.8.1, under `Engine/Source/Runtime` (installed with the engine; on GitHub for accounts linked to Epic): `Engine/Private/ParseExecCommands.cpp` (commas in `-ExecCmds`), `Core/Private/ProfilingDebugging/CsvProfiler.cpp` (`csvprofile`, `-csvExecCmds`, file names), `Core/Public/Stats/StatsFile.h` (stat files off in 5.8), `Core/Private/ProfilingDebugging/TraceAuxiliary.cpp` (`Trace.Start`)
