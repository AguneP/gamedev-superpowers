# Profiling and instrumentation

Also called: profiler, Unreal Insights, Tracy, Unity Profiler, ProfilerMarker, performance profiling, SCOPE_CYCLE_COUNTER, Memory Profiler, Superluminal, CPU profiling, bottleneck, Profile Analyzer.

Measure first, then name what you measured. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/profiling-instrumentation/

## Symptoms

- frame drops but nobody can say which system causes them
- the profiler shows one large Tick or Update block with nothing named inside
- an optimization 'helped' in the editor but changed nothing on device
- numbers differ wildly between runs because vsync or editor overhead is still on
- memory grows over a session and there is no per-system breakdown

## Use it when

Always, before optimizing anything, and continuously in CI or nightly builds on target hardware. Especially when a hitch has no obvious cause, or when an 'optimization' needs proving.

## Not when

For a stated scale target, count work at that scale before settling on one bottleneck. Check simulation, animation and rendering independently. A grid can cut proximity tests while leaving a pose update and several draws per character. Read the draw calls lesson for animated crowds. Implement the changes the counts justify, even when you cannot run a capture. Mark estimates as estimates and give a way to test them. Do not spend hours building a custom marker and counter system before you have one real capture; start with a single capture and add scopes only where it shows an unexplained block. Do not put a marker inside a per-entity or per-pixel inner loop: the marker costs more than the code and distorts the result. Numbers taken in the editor, with vsync on, or in a build with verbose logging say nothing about the shipped game, so do not optimize from them. If frames already hold the target with no visible hitch, add top-level scopes per system and stop.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- markers and counters: what a slow frame can be traced to
- test route and locations: whether the worst places are measured
- how often it runs: how close to the change a regression is caught
- percentage of time on target against average: whether spikes show
- stored history: comparison with last week
- screenshots beside numbers: whether the build drew what it should

## Shipping bar

What a shipped version does that a first working version leaves out: Every check-in is built and run with a screenshot and stats tied to it, and each night the game is teleported to the known worst places in every level, stays a while, and records the share of time at target frame rate with CPU and GPU times, shown against the night before so a regression leads to its change.

Signs of the first-try version, to look for in a render or a run:
- Performance is measured by hand near the end
- Only an average frame rate is kept
- A slowdown cannot be traced to a change
- A build that renders nothing still reports good numbers

From [Automated Testing and Profiling for Call of Duty](https://www.youtube.com/watch?v=8d0wzyiikXM).

## Targets and checks

Capture a fixed 10 s path (flythrough or replay) in a release-like build with vsync off, log every frame time in ms, and print the median, the 99th percentile and the worst frame. Check that your named scopes together explain most of the game-thread time (aim for 80% or more); if one unnamed Tick block still dominates, add scopes. After an optimization, record the same path again and compare p99 and worst frame, not the average. For a single hitch compare the worst frame and the affected scope too. For memory growth, compare live allocations after repeated runs return to the same state. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Profile a packaged development build on the target device with vsync off and a repeatable capture path (a flythrough or a replay). First find the bound thread (game, render, GPU) with the frame-time overview, then add named scopes around every game system (AI, abilities, UI, spawning) and counters for the things that scale (active AI, projectiles, draw calls). Track the worst frames and the 99th percentile, not the average, and keep the captures so before/after comparisons are real.

- **Unity:** Profiler window (CPU, GPU, Memory modules) attached to a development build; ProfilerMarker.Auto() for your own scopes; Profile Analyzer to compare captures; Memory Profiler package for snapshots.
- **Unreal:** Unreal Insights with -trace=default,counters (or `trace.start` at runtime); `stat unit`, `stat gpu`, `stat game`; SCOPE_CYCLE_COUNTER / SCOPED_NAMED_EVENT / TRACE_COUNTER_SET for game code; `memreport -full` and `obj list class=` for memory.
- **Godot:** Debugger > Profiler and Visual Profiler (CPU/GPU per frame); Monitors tab for counts and memory; Performance.add_custom_monitor() for your own counters; For a timeline of threads, build Godot 4.6 or later with its Tracy, Perfetto or Instruments support, or use a Tracy GDExtension.

## Traps

Profiling in the editor, where editor overhead swamps game cost. Leaving vsync on, so every frame looks like 16.7 ms. Looking at the average frame time and missing the hitches. Optimizing the system you suspect instead of the one the capture shows. Instrumenting so finely that the markers themselves cost time.

## In VR

Profile on the headset and make sure reprojection is visible in the capture, because it hides missed frames. Check both CPU and GPU against the refresh-rate budget (11.1 ms at 90 Hz, 8.3 ms at 120 Hz) and use the platform's own GPU tools for per-eye cost.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Unreal Insights in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/unreal-insights-in-unreal-engine) (Epic Games, 2026). Official overview of the trace-based profiler: timing, counters, memory and networking views, and trace channels.
- [ProfilerMarker](https://docs.unity3d.com/ScriptReference/Unity.Profiling.ProfilerMarker.html) (Unity, 2026). Unity's low-overhead way to add named scopes to C# code so they appear in the Profiler timeline.
- [The Profiler](https://docs.godotengine.org/en/stable/tutorials/scripting/debug/the_profiler.html) (Godot Engine, 2026). Godot's built-in profiler: frame, physics and script function times, and how to read them.
- [Tracy: Frame profiler](https://github.com/wolfpld/tracy) (Bartosz Taudul, 2026). Engine-agnostic open-source frame profiler with CPU/GPU zones, locks and memory; the usual choice for custom engines, with community integrations for Godot and Unity.
- [Adding Counters & Traces to Unreal Insights & Stats System](https://tomlooman.com/unreal-engine-profiling-stat-commands/) (Tom Looman, 2026). Concrete macros for instrumenting game code in Unreal: SCOPE_CYCLE_COUNTER, TRACE_COUNTER_SET, SCOPED_NAMED_EVENT, and custom `stat` groups shown in the viewport.
- [Unreal Engine Game Optimization on a Budget](https://tomlooman.com/unreal-engine-optimization-talk/) (Tom Looman, 2022). Profiling checklist (packaged build, vsync off, lighting built), finding the bottleneck, Insights trace channels and bookmarks, `memreport -full` and `DumpTicks`.
- [Automated Testing and Profiling for Call of Duty](https://www.youtube.com/watch?v=8d0wzyiikXM) (Jan van Valburg (Activision), 2018, From 13:00 for the performance pages). Measurement as a routine: each night a build visits fixed spots on every map, records CPU and GPU time and marks what moved since the night before.
