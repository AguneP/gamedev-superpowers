---
name: game-ai
description: "Game AI and navigation: enemies that chase, patrol or flee, pathfinding and A*, navmeshes, steering, crowds, flow fields and behavior trees. Use when adding or fixing NPC behavior, or when units get stuck, jitter, clump or make bad decisions. Use it for small changes too: the lessons list starting values and engine traps."
---

# AI & navigation

Sense, think, act: state machines, behavior trees, utility scores and planners to decide; perception for stealth; navmeshes, flow fields and ORCA to move; a director to pace it all.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [performance](../game-verify/performance.md); per engine: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Sense, think, act](lessons/sense-think-act.md) (sense think act, perception, AI memory, think rate, blackboard, AI architecture) | enemies see me through walls; the guard reacts instantly and feels unfair; the ai flickers between two actions |
| [Steering behaviors](lessons/steering-behaviors.md) (Reynolds steering, boids, flocking, seek and flee, obstacle avoidance, RVO) | units overshoot and orbit their target; groups clump into one point; movement looks robotic on paths |
| [A* pathfinding](lessons/pathfinding.md) (A-star, A star, Dijkstra, NavMesh, navigation mesh, Recast and Detour) | paths are slow to compute; units take ugly zig-zag paths; search explores the whole map |
| [Hierarchical state machines](lessons/hierarchical-state-machines.md) (HFSM, hierarchical finite state machine, statecharts, nested states, sub-state machine, State Tree) | my state machine has too many transitions; after being stunned the enemy forgets what it was doing; adding a state means editing every other state |
| [Behavior trees and utility AI](lessons/behavior-trees.md) (BT, utility AI, GOAP, HTN, goal oriented action planning, selector and sequence) | NPC flips between two actions every frame; AI logic is a huge if/else nobody can change; cannot tell why the NPC chose an action |
| [Utility AI](lessons/utility-ai.md) (utility AI, utility theory, infinite axis utility system, IAUS, response curve, considerations) | npc keeps switching between two actions; if else ai is unmanageable; ai picks a stupid action when several needs compete |
| [Perception and stealth](lessons/perception-and-stealth.md) (view cone, line of sight, awareness meter, detection meter, AI perception, sound propagation) | enemies see me through walls; guards spot me instantly; guards hear me through walls |
| [Influence maps](lessons/influence-maps.md) (influence map, threat map, tactical map, danger map, proximity map, spatial reasoning) | enemies run across the map to reach a safe spot; enemies stand in the open when cover is a few steps away; enemies stack on the same spot |
| [Flow fields](lessons/flow-fields.md) (vector field pathfinding, Dijkstra map, integration field, RTS crowd pathfinding, Supreme Commander flowfield, crowd navigation) | hundreds of units each running A* stall the frame; units in a big group bunch up and get stuck on each other; a crowd follows one line in single file |
| [AI director](lessons/ai-director.md) (AI director, Left 4 Dead director, dynamic pacing, dynamic difficulty adjustment, DDA, intensity) | the game is boring between waves; weak players get overwhelmed and quit; every run plays the same |
| [Navigation mesh generation](lessons/navmesh-generation.md) (navmesh, navigation mesh, Recast, Detour, funnel algorithm, string pulling) | agents walk in zigzags; large enemies get stuck in doorways; ai walks into walls or clips corners |
| [Goal-oriented action planning](lessons/goap-planning.md) (GOAP, goal-oriented action planning, STRIPS, HTN, hierarchical task network, action planner) | my behavior tree has too many hand written sequences; adding a new action means rewiring the ai; the planner takes too long |
| [HTN planning](lessons/htn-planning.md) (HTN, hierarchical task network, HTN planner, task decomposition, compound task, primitive task) | designers keep adding special cases to the behavior tree; the character stands still when nothing matches; the character picks a lower-priority behavior when a better one applies |
| [Reciprocal collision avoidance (RVO/ORCA)](lessons/rvo-crowd-avoidance.md) (RVO, ORCA, RVO2, velocity obstacle, reciprocal velocity obstacles, crowd simulation) | units jam and push through each other; crowd agents jitter when passing; agents oscillate left and right when meeting head on |
