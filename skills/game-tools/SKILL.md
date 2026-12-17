---
name: game-tools
description: "Use when building asset pipelines and bake steps, hot reload or live tuning, debug drawing, in-game consoles or editor tools. Also when iteration is slow, builds take too long or a bug is hard to see."
---

# Tools & pipeline

Asset baking, hot reload and debug drawing: the tools that make iteration fast and hidden bugs visible.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Asset pipelines and baking](lessons/asset-pipeline.md) (asset cooking, cook, asset import, texture compression, Derived Data Cache, DDC) | every small art change triggers a long rebuild; build time keeps growing as assets are added; the same commit builds to different files on two machines |
| [Hot reload and live tuning](lessons/hot-reload.md) (Live Coding, hot reloading, domain reload, Enter Play Mode Settings, iteration time, live tuning) | i restart the game for every small tweak; each test needs a long build and a walk back to the same spot; tuning feels like guessing because every try takes a minute |
| [Debug drawing and in-game tools](lessons/debug-visualization.md) (debug draw, gizmos, Debug.DrawLine, DrawDebugLine, Gameplay Debugger, Visual Logger) | i cannot tell why the attack did not hit; the enemy takes a strange route and nobody knows why; the jump feels wrong but i cannot see the arc |
