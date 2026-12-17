---
name: game-ai
description: "MUST read before writing or changing game code for: enemy AI, chase, patrol, NPC behavior, pathfinding, navmesh, steering, crowds. Do not skip because the task looks simple or familiar; default code misses what this holds. Read before writing enemy or NPC behavior: chasing, patrolling, fleeing, pathfinding, steering, crowds or decision making, in any engine (Godot, Unity, Unreal, three.js, custom), even when the request looks simple. Covers A* and navmeshes, steering and separation, behavior trees, flow fields for many units, and the pitfalls that make agents get stuck, jitter, clump or pick bad actions."
---

# AI & navigation

Choose an action, plan a route and steer individual agents or crowds.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user names a fix ("add pooling", "bump the iterations"), compare it with the lesson's "When not to use it" section first. When it fits, build it. When a smaller change fixes the real cause, say so, make that change and offer their fix as a next step. If the user states a goal or a target instead ("5000 units on screen", "make the water look real"), build what that target needs now. Don't stop at the first step to ask for numbers you can work out from the code.

When you reply, pass on what the lesson gave you:
- the technique you used and where it comes from: a shipped game, talk or paper from its "Shipped games" or "Sources" sections, named correctly;
- what it costs in this project: draw calls, milliseconds, memory or extra passes;
- how to check it: the specific measurement or debug view from "Check that it worked", not only "run it and see".

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Behavior trees and utility AI](lessons/behavior-trees.md) (BT, utility AI, GOAP, HTN, goal oriented action planning, selector and sequence) | NPC flips between two actions every frame; AI logic is a huge if/else nobody can change; cannot tell why the NPC chose an action |
| [Steering behaviors](lessons/steering-behaviors.md) (Reynolds steering, boids, flocking, seek and flee, obstacle avoidance, RVO) | units overshoot and orbit their target; groups clump into one point; movement looks robotic on paths |
| [A* pathfinding](lessons/pathfinding.md) (A-star, A star, Dijkstra, NavMesh, navigation mesh, Recast and Detour) | paths are slow to compute; units take ugly zig-zag paths; search explores the whole map |
| [Flow fields](lessons/flow-fields.md) (vector field pathfinding, Dijkstra map, integration field, RTS crowd pathfinding, Supreme Commander flowfield, crowd navigation) | hundreds of units each running A* stall the frame; units in a big group bunch up and get stuck on each other; a crowd follows one line in single file |
