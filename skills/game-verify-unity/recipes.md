# Verify in Unity 6

**Contents:** Run from the command line · Unity Test Framework · Press buttons: the Input System test fixture · Step time by hand · Log a trajectory · Screenshots · Frame time and allocations · Performance Testing package · Sources

Run code without the editor window, press buttons from a test, step time by hand, grab a frame and read the profiler. Checked against the Unity 6 manual and script reference. Nothing was run on a local Unity install, so run each recipe once before you trust it.

## Run from the command line

```
Unity.exe -batchmode -nographics -projectPath C:\path\to\project -executeMethod MyCompany.Verify.Run -logFile verify.log
```

- `-batchmode` runs without dialogs or windows. `-quit` quits after the other commands finish.
- `-nographics`: in batch mode, Unity does not start the graphics device. Good for logic and physics. It cannot give you screenshots. For those, drop `-nographics` and run on a machine with a GPU or a virtual display.
- `-executeMethod Namespace.Class.Method` calls a **static** method. The script must sit in an `Editor` folder. Add `-quit` so the editor exits when the method returns.
- `-projectPath` points at the project folder. `-logFile` sets where the editor log goes.
- Do not add `-quit` to a `-runTests` command. The docs warn the editor can quit before the tests finish.

## Unity Test Framework

Run tests from the command line (documented form):

```
Unity.exe -runTests -batchmode -projectPath C:\path\to\project -testPlatform PlayMode -testResults C:\temp\results.xml
```

- `-testPlatform` is `EditMode`, `PlayMode`, or a build target. If you leave it out, Edit Mode runs.
- `-testResults` writes an NUnit XML file. `-testFilter` and `-testCategory` take semicolon-separated lists in quotes, and `!` negates.
- Edit Mode tests run in the editor loop. Play Mode tests run the game, and a `[UnityTest]` is a coroutine you can wait in. The manual says to prefer `[Test]` unless you need to yield.

```csharp
using System.Collections;
using NUnit.Framework;
using UnityEngine;
using UnityEngine.TestTools;

public class JumpTests
{
    [UnityTest]
    public IEnumerator JumpPeaksNearTarget()
    {
        var go = new GameObject("player");
        var rb = go.AddComponent<Rigidbody2D>();
        float startY = go.transform.position.y, peak = startY;
        rb.AddForce(new Vector2(0, 8f), ForceMode2D.Impulse);   // mass 1, so speed 8 up
        for (int i = 0; i < 60; i++)
        {
            yield return new WaitForFixedUpdate();       // one physics step
            peak = Mathf.Max(peak, go.transform.position.y);
        }
        // expected peak: 8^2 / (2 * 9.81) = 3.26
        Assert.That(peak - startY, Is.InRange(3.0f, 3.5f));
    }
}
```

`yield return null` skips one frame. `yield return new WaitForFixedUpdate()` waits for the next physics step.

## Press buttons: the Input System test fixture

Input System tests derive from `InputTestFixture`. It gives you a clean input state for each test.

```csharp
using System.Collections;
using NUnit.Framework;
using UnityEngine.InputSystem;
using UnityEngine.TestTools;

public class InputTests : InputTestFixture
{
    [UnityTest]
    public IEnumerator SpaceMakesPlayerJump()
    {
        var keyboard = InputSystem.AddDevice<Keyboard>();
        // ... load the scene or spawn the player here ...
        Press(keyboard.spaceKey);
        yield return null;                      // let the game read it this frame
        Release(keyboard.spaceKey);
        yield return null;
        // Assert on the player's state here
    }
}
```

Helpers: `Press(button)`, `Release(button)`, `PressAndRelease(button)`, `Set(control, value)` for sticks and axes. If you override `Setup()`, call `base.Setup()` and do not also add a `[SetUp]` attribute. `InputSystem.Update()` processes queued input by hand. Old `Input.GetKey` code does not see any of this. It needs the Input System package.

## Step time by hand

- `Time.captureDeltaTime = 1f / 60f` makes game time advance by that much each frame, no matter how long the frame took. `Time.captureFramerate` is its reciprocal. Set it in the first lines of your test. The docs say `Time.time` advances by that interval and `Time.unscaledTime` is not affected.
- To control physics yourself: `Physics.simulationMode = SimulationMode.Script;` then call `Physics.Simulate(Time.fixedDeltaTime)` where you want a step. For 2D: `Physics2D.simulationMode` and `Physics2D.Simulate(deltaTime)`.
- Also available: `Time.timeScale`, `Time.fixedDeltaTime`, `Application.targetFrameRate` and `QualitySettings.vSyncCount = 0` (turn vsync off when you measure speed).

## Log a trajectory

```csharp
using System.IO;
using UnityEngine;

public class TrajectoryLog : MonoBehaviour
{
    StreamWriter w; int frame;
    void OnEnable()  { w = new StreamWriter("trajectory.csv"); w.WriteLine("frame,t,x,y"); }
    void FixedUpdate(){ var p = transform.position; w.WriteLine($"{frame++},{Time.time:F4},{p.x:F3},{p.y:F3}"); }
    void OnDisable() { w.Close(); }
}
```

Log in `FixedUpdate` for physics objects and in `LateUpdate` for cameras. Analysis is in [feel.md](../game-verify/feel.md).

## Screenshots

Needs a graphics device, so no `-nographics`. Wait until the frame is done:

```csharp
using System.Collections;
using UnityEngine;

IEnumerator Shot(string path)
{
    yield return new WaitForEndOfFrame();
    ScreenCapture.CaptureScreenshot(path);           // optional second arg: superSize
}
```

`ScreenCapture.CaptureScreenshot(filename)` saves the final frame shown to the player, not one camera. To get the pixels in memory, use `ScreenCapture.CaptureScreenshotIntoRenderTexture(rt)` after the end of the frame, then `AsyncGPUReadback.Request(rt, 0, TextureFormat.RGBA32, callback)`. Or render a camera into a `RenderTexture`, call `Texture2D.ReadPixels(new Rect(0,0,w,h), 0, 0)` with that texture active, and `ImageConversion.EncodeToPNG(tex)` (the texture must be readable). Compare images in [visual.md](../game-verify/visual.md). In URP, the Rendering Debugger (Ctrl+Backspace in a development build) switches to overdraw and wireframe views.

## Frame time and allocations

```csharp
using Unity.Profiling;
using UnityEngine;

public class FrameStats : MonoBehaviour
{
    ProfilerRecorder gc, main;
    readonly System.Collections.Generic.List<double> ms = new();
    void OnEnable()
    {
        gc   = ProfilerRecorder.StartNew(ProfilerCategory.Memory,   "GC Allocated In Frame");
        main = ProfilerRecorder.StartNew(ProfilerCategory.Internal, "Main Thread", 15);
    }
    void OnDisable() { gc.Dispose(); main.Dispose(); }
    void Update()
    {
        if (gc.Valid && gc.LastValue > 0)
            Debug.Log($"GC alloc this frame: {gc.LastValue} bytes");
        ms.Add(Time.unscaledDeltaTime * 1000.0);
    }
}
```

- `ProfilerRecorder` holds unmanaged resources. Always `Dispose()` it. The counter names `GC Allocated In Frame` and `GC Allocation In Frame Count` come from the profiler counters reference. They are not available in release players, so test in the editor or a development build.
- For a CPU versus GPU split, call `FrameTimingManager.CaptureFrameTimings()` every frame, then `FrameTimingManager.GetLatestTimings(count, array)`. Each `FrameTiming` has `cpuFrameTime` and `gpuFrameTime` in ms. Results lag by a few frames.
- To save a profiler capture from code: set `Profiler.logFile = "capture"`, then `Profiler.enableBinaryLog = true` and `Profiler.enabled = true`. Open the file in the Profiler window later.

## Performance Testing package

Package `com.unity.test-framework.performance`, namespace `Unity.PerformanceTesting`. It runs warm-up, measures frames and writes median and percentiles into the test results.

```csharp
using System.Collections;
using Unity.PerformanceTesting;
using UnityEngine.TestTools;

public class PerfTests
{
    [UnityTest, Performance]
    public IEnumerator SceneFrames()
    {
        // load your scene first
        yield return Measure.Frames().WarmupCount(5).MeasurementCount(300).Run();
    }
}
```

Without `MeasurementCount` it captures about 500 ms of frames. `Measure.Method(() => ...)` times a plain method. Other helpers: `Measure.Scope`, `Measure.ProfilerMarkers`, `Measure.Custom(name, value)`.

## Sources

- https://docs.unity.com/en-us/engine/6000.0/manual/unity-editor/command-line-arguments/editor
- https://docs.unity3d.com/Packages/com.unity.test-framework@1.4/manual/reference-command-line.html
- https://docs.unity3d.com/Packages/com.unity.test-framework@1.4/manual/reference-attribute-unitytest.html
- https://docs.unity3d.com/Packages/com.unity.test-framework@1.4/manual/edit-mode-vs-play-mode-tests.html
- https://docs.unity3d.com/Packages/com.unity.inputsystem@1.14/manual/Testing.html
- https://docs.unity.com/en-us/engine/current/script-reference/unityengine/time/capturedeltatime
- https://docs.unity.com/en-us/engine/current/script-reference/unityengine/time/captureframerate
- https://docs.unity.com/en-us/engine/current/script-reference/unityengine/physics/simulate
- https://docs.unity.com/en-us/engine/current/script-reference/unityengine/physics2d/simulate
- https://docs.unity.com/en-us/engine/current/script-reference/unityengine/screencapture/capturescreenshot
- https://docs.unity.com/en-us/engine/current/script-reference/unityengine/screencapture/capturescreenshotintorendertexture
- https://docs.unity.com/en-us/engine/current/script-reference/unityengine/texture2d/readpixels
- https://docs.unity.com/en-us/engine/current/script-reference/unityengine/imageconversion/encodetopng
- https://docs.unity.com/en-us/engine/current/script-reference/unity/profiling/profilerrecorder
- https://docs.unity.com/en-us/engine/current/manual/analysis/profiler/counters-reference
- https://docs.unity.com/en-us/engine/current/script-reference/unityengine/frametimingmanager
- https://docs.unity.com/en-us/engine/6000.5/script-reference/unityengine/frametiming
- https://docs.unity.com/en-us/engine/current/script-reference/unityengine/profiling/profiler
- https://docs.unity3d.com/Packages/com.unity.test-framework.performance@3.0/manual/measure-frames.html
- https://docs.unity3d.com/Packages/com.unity.test-framework.performance@3.0/api/Unity.PerformanceTesting.Measure.html
- https://docs.unity3d.com/Packages/com.unity.render-pipelines.universal@17.0/manual/features/rendering-debugger.html
