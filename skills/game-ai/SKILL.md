---
name: game-ai
description: "Game AI and navigation: enemies that chase, patrol or flee, pathfinding and A*, navmeshes, steering, crowds, flow fields and behavior trees. Use when adding or fixing NPC behavior, or when units get stuck, jitter, clump or make bad decisions. Use it for small changes too: the lessons list starting values and engine traps."
---

# AI & navigation

Choose an action, plan a route and steer individual agents or crowds.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". Runnable recipes: [performance](../game-verify/performance.md); per engine: [godot](../game-verify/godot.md), [unity](../game-verify/unity.md), [unreal](../game-verify/unreal.md), [web](../game-verify/web.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Behavior trees and utility AI](lessons/behavior-trees.md) (BT, utility AI, GOAP, HTN, goal oriented action planning, selector and sequence) | NPC flips between two actions every frame; AI logic is a huge if/else nobody can change; cannot tell why the NPC chose an action |
| [Steering behaviors](lessons/steering-behaviors.md) (Reynolds steering, boids, flocking, seek and flee, obstacle avoidance, RVO) | units overshoot and orbit their target; groups clump into one point; movement looks robotic on paths |
| [A* pathfinding](lessons/pathfinding.md) (A-star, A star, Dijkstra, NavMesh, navigation mesh, Recast and Detour) | paths are slow to compute; units take ugly zig-zag paths; search explores the whole map |
| [Flow fields](lessons/flow-fields.md) (vector field pathfinding, Dijkstra map, integration field, RTS crowd pathfinding, Supreme Commander flowfield, crowd navigation) | hundreds of units each running A* stall the frame; units in a big group bunch up and get stuck on each other; a crowd follows one line in single file |
