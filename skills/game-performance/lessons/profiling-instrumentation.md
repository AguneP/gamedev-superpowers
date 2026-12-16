# Profiling and instrumentation

Profiling means measuring where frame time and memory actually go before changing anything. Instrumentation is adding named timing scopes and counters to your own code so it shows up in the profiler next to the engine's work. Without it, game code appears as one big 'Tick' block and you end up optimizing by guessing. Profile a release-like build on target hardware with vsync off, find which thread is the bottleneck, then go deeper.

## When to use it

Always, before optimizing anything, and continuously in CI or nightly builds on target hardware. Especially when a hitch has no obvious cause, or when an 'optimization' needs proving.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Profile a packaged development build on the target device with vsync off and a repeatable capture path (a flythrough or a replay). First find the bound thread (game, render, GPU) with the frame-time overview, then add named scopes around every game system (AI, abilities, UI, spawning) and counters for the things that scale (active AI, projectiles, draw calls). Track the worst frames and the 99th percentile, not the average, and keep the captures so before/after comparisons are real.

- **Unity:** Profiler window (CPU, GPU, Memory modules) attached to a development build; ProfilerMarker.Auto() for your own scopes; Profile Analyzer to compare captures; Memory Profiler package for snapshots.
- **Unreal:** Unreal Insights with -trace=default,counters (or `trace.start` at runtime); `stat unit`, `stat gpu`, `stat game`; SCOPE_CYCLE_COUNTER / SCOPED_NAMED_EVENT / TRACE_COUNTER_SET for game code; `memreport -full` and `obj list class=` for memory.
- **Godot:** Debugger > Profiler and Visual Profiler (CPU/GPU per frame); Monitors tab for counts and memory; Performance.add_custom_monitor() for your own counters; Tracy via GDExtension for deeper captures.

## Symptoms

- frame drops but nobody can say which system causes them
- the profiler shows one large Tick or Update block with nothing named inside
- an optimization 'helped' in the editor but changed nothing on device
- numbers differ wildly between runs because vsync or editor overhead is still on
- memory grows over a session and there is no per-system breakdown

## Mistakes to avoid

Profiling in the editor, where editor overhead swamps game cost. Leaving vsync on, so every frame looks like 16.7 ms. Looking at the average frame time and missing the hitches. Optimizing the system you suspect instead of the one the capture shows. Instrumenting so finely that the markers themselves cost time.

## In VR

Profile on the headset and make sure reprojection is visible in the capture, because it hides missed frames. Check both CPU and GPU against the refresh-rate budget (11.1 ms at 90 Hz, 8.3 ms at 120 Hz) and use the platform's own GPU tools for per-eye cost.

## Sources

- [Unreal Insights in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/unreal-insights-in-unreal-engine) (Epic Games, 2026). Official overview of the trace-based profiler: timing, counters, memory and networking views, and trace channels.
- [ProfilerMarker](https://docs.unity3d.com/ScriptReference/Unity.Profiling.ProfilerMarker.html) (Unity, 2026). Unity's low-overhead way to add named scopes to C# code so they appear in the Profiler timeline.
- [The Profiler](https://docs.godotengine.org/en/stable/tutorials/scripting/debug/the_profiler.html) (Godot Engine, 2026). Godot's built-in profiler: frame, physics and script function times, and how to read them.
- [Tracy: Frame profiler](https://github.com/wolfpld/tracy) (Bartosz Taudul, 2026). Engine-agnostic open-source frame profiler with CPU/GPU zones, locks and memory; the usual choice for custom engines, with community integrations for Godot and Unity.
- [Adding Counters & Traces to Unreal Insights & Stats System](https://tomlooman.com/unreal-engine-profiling-stat-commands/) (Tom Looman, 2026). Concrete macros for instrumenting game code in Unreal: SCOPE_CYCLE_COUNTER, TRACE_COUNTER_SET, SCOPED_NAMED_EVENT, and custom `stat` groups shown in the viewport.
- [Unreal Engine Game Optimization on a Budget](https://tomlooman.com/unreal-engine-optimization-talk/) (Tom Looman, 2022). Profiling checklist (packaged build, vsync off, lighting built), finding the bottleneck, Insights trace channels and bookmarks, `memreport -full` and `DumpTicks`.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/profiling-instrumentation
