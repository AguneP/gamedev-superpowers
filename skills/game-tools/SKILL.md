---
name: game-tools
description: "MUST read before building game editor tools, debug drawing, in-game consoles, hot reload, live tuning or asset pipelines. Also when iteration is slow or a game bug is hard to see. Use even for simple requests."
---

# Tools & pipeline

Asset baking, hot reload and debug drawing: the tools that make iteration fast and hidden bugs visible.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Asset pipelines and baking](lessons/asset-pipeline.md) (asset cooking, cook, asset import, texture compression, Derived Data Cache, DDC) | every small art change triggers a long rebuild; build time keeps growing as assets are added; the same commit builds to different files on two machines |
| [Hot reload and live tuning](lessons/hot-reload.md) (Live Coding, hot reloading, domain reload, Enter Play Mode Settings, iteration time, live tuning) | i restart the game for every small tweak; each test needs a long build and a walk back to the same spot; tuning feels like guessing because every try takes a minute |
| [Debug drawing and in-game tools](lessons/debug-visualization.md) (debug draw, gizmos, Debug.DrawLine, DrawDebugLine, Gameplay Debugger, Visual Logger) | i cannot tell why the attack did not hit; the enemy takes a strange route and nobody knows why; the jump feels wrong but i cannot see the arc |
