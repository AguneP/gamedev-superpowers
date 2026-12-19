---
name: game-tools
description: "Game tools: asset pipelines, hot reload and debug visualization. Use when building editor tools, debug drawing, in-game consoles, live tuning or import pipelines, or when iteration is slow or a bug is hard to see."
---

# Tools & pipeline

Start with a console and debug drawing. Explore hot reload, asset pipelines, heatmaps and playtest bots, then use a replay to track down a missing shot.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [In-game console and cheats](lessons/in-game-console.md) (developer console, cvar, console variable, cheat codes, debug commands, noclip) | tuning a value needs a rebuild every time; testing a late level takes too long to reach; i need to reproduce a bug in a specific situation |
| [Debug drawing and in-game tools](lessons/debug-visualization.md) (debug draw, gizmos, Debug.DrawLine, DrawDebugLine, Gameplay Debugger, Visual Logger) | i cannot tell why the attack did not hit; the enemy takes a strange route and nobody knows why; the jump feels wrong but i cannot see the arc |
| [Hot reload and live tuning](lessons/hot-reload.md) (Live Coding, hot reloading, domain reload, Enter Play Mode Settings, iteration time, live tuning) | i restart the game for every small tweak; each test needs a long build and a walk back to the same spot; tuning feels like guessing because every try takes a minute |
| [Asset pipelines and baking](lessons/asset-pipeline.md) (asset cooking, cook, asset import, texture compression, Derived Data Cache, DDC) | every small art change triggers a long rebuild; build time keeps growing as assets are added; the same commit builds to different files on two machines |
| [Telemetry and heatmaps](lessons/telemetry-heatmaps.md) (telemetry, game analytics, heatmap, gameplay metrics, death map, player tracking) | i do not know where players die or quit; playtest feedback is vague; dot plots of events are unreadable |
| [Automated playtest bots](lessons/automated-playtest-bots.md) (automated testing, playtest bots, gameplay tests, functional tests, continuous integration, test automation) | a change broke old levels and nobody noticed; testers keep finding the same regressions; we cannot replay every level after every change |
| [Replay systems](lessons/replay-systems.md) (replay system, input recording, kill cam, ghost, deterministic replay, snapshot replay) | i cannot reproduce a bug a tester saw; replay diverges after a few seconds; players want kill cams or ghosts |
