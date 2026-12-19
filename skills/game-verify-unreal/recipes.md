# Verify in Unreal Engine 5

**Contents:** Flags worth knowing · Automation tests · Fix the frame step · Screenshots · Frame time · Common traps · Sources

Run tests without a window, fix the frame rate, take screenshots, record frame time. Checked against the Epic docs (the pages say UE 5.9). Where a command is not on an official page, the text says so. Nothing was run on a local Unreal install, so run each command once before you trust it.

## Flags worth knowing

All of these are on Epic's command-line reference:

| Flag | What it does |
| --- | --- |
| `-unattended` | Run with no prompts or dialogs |
| `-nullrhi` | Null rendering hardware interface, runs headless. Nothing is drawn, so no screenshots |
| `-RenderOffScreen` | Render without showing a window. Use this when you need pixels but have no screen |
| `-ResX=1280 -ResY=720` (or `-Res=1280x720`), `-ForceRes`, `-windowed` | Set the window size and mode |
| `-ExecCmds="cmd1; cmd2"` | Run console commands at startup |
| `-benchmark`, `-fps=60` | Benchmark mode, and a fixed tick rate in frames per second |
| `-deterministic` | Shortcut for `-UseFixedTimeStep -FixedSeed` |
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

Run from the command line. The `-ExecCmds="Automation RunTests ..."` form is not on the docs pages I could read. It appears in Epic staff answers on the forum, which also say `-TestExit` is outdated and to put `Quit` in `-ExecCmds` instead:

```
UnrealEditor-Cmd.exe MyGame.uproject -unattended -nullrhi -nosplash -ReportExportPath=C:\reports ^
  -ExecCmds="Automation RunTests MyGame.Movement; Quit"
```

You can also open **Window > Test Automation** in the editor (Session Frontend) and run the same tests there.

### Gauntlet

Gauntlet runs sessions of the game and checks the result. The documented commands are:

```
RunUAT.bat RunUnreal -test=UE.EditorAutomation -runtest=MyGame.Movement -project=C:\path\MyGame.uproject -build=editor
RunUAT.bat RunUnreal -test=UE.TargetAutomation  -runtest=MyGame.Movement -project=C:\path\MyGame.uproject -build=C:\path\PackagedGame
```

`-ResumeOnCriticalFailure` lets the run continue after a crash.

## Fix the frame step

- `-deterministic` gives a fixed time step and fixed random seed. `-fps=60` sets the fixed tick rate. `-benchmark` turns on benchmark mode. Use them together for a repeatable run, and read [determinism.md](../game-verify/determinism.md).
- A fixed step makes every frame the same game time, so a log row means the same thing on a slow and a fast machine.

## Screenshots

Needs a renderer, so not `-nullrhi`. Use `-RenderOffScreen` or a real window.

- Console: `HighResShot 2` (twice the screen resolution), `HighResShot 3840x2160`, or `Shot` (the F9 key). Full form: `HighResShot filename=PATH (XxY or multiplier) CaptureX CaptureY CaptureW CaptureH ...`.
- Files go to `Saved/Screenshots/Windows` unless you give a path.
- Run it at startup: `-ExecCmds="HighResShot 1920x1080"`. Give the world a frame or two to finish loading first, in a test with a latent command.
- View modes for debug pictures: `viewmode wireframe`, `viewmode unlit`, `viewmode lightingonly`, `viewmode shadercomplexity`, `viewmode lightcomplexity`. See [visual.md](../game-verify/visual.md).

## Frame time

On screen, as text you can read from a screenshot or the log:

- `stat unit` shows Frame, Game, Draw, GPU, RHIT and DynRes thread times in ms. The biggest one is the bottleneck.
- `stat fps` shows frames per second. Prefer ms from `stat unit`. See [performance.md](../game-verify/performance.md).
- `stat GPU` shows GPU cost per pass. `stat SceneRendering` shows general rendering counts.
- `stat startfile` and `stat stopfile` record stats over time into `Saved/Profiling/UnrealStats` as a `.uestats` file for the editor's Session Frontend.

### CSV Profiler

A light profiler that writes one row per frame. The 4.27 docs give: console `csvprofile start`, `csvprofile stop`, `csvprofile frames=N` for a fixed number of frames, output in `Saved/Profiling/CSV`. The current docs page was empty when I fetched it, so check these names in your build with the console's autocomplete. The command-line reference lists related flags: `csvCaptureFrames`, `csvCategories`, `csvMetadata`, `csvGpuStats` and `ExitAfterCsvProfiling`.

Read the CSV with Python (one column per stat, such as `FrameTime`, `GameThreadTime`, `RenderThreadTime`, `GPUTime`; the names depend on the categories you enabled) and use the code in [performance.md](../game-verify/performance.md).

### Unreal Insights

Record a trace, then open it in Unreal Insights (`Engine/Binaries/<Platform>/UnrealInsights`).

```
UnrealEditor.exe MyGame.uproject -game -trace=cpu,frame,bookmark -tracefile=C:\traces\run1.utrace
```

- `-trace=` picks channels. `cpu,frame,bookmark` gives CPU events, frame markers and bookmarks. Add `log` for log messages.
- `-statnamedevents` adds stat names to the trace.
- At runtime: `Trace.Start`, `Trace.Stop`, `Trace.File <path>`.
- `UnrealInsights -OpenTraceFile=run1.utrace` opens a file.

## Common traps

- `-nullrhi` plus screenshot commands gives no image. Switch to `-RenderOffScreen`.
- The editor in PIE has editor overhead. Time a `-game` run or a packaged build.
- First frames are slow while shaders compile. Skip them or measure twice ([performance.md](../game-verify/performance.md)).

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
