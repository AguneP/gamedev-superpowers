---
name: game-ai
description: "Use when implementing enemy or NPC behavior, pathfinding, steering or crowds. Also when agents get stuck, jitter or pick bad actions."
---

# AI & navigation

Choose an action, plan a route and steer individual agents or crowds.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Behavior trees and utility AI](lessons/behavior-trees.md) (BT, utility AI, GOAP, HTN, goal oriented action planning, selector and sequence) | NPC flips between two actions every frame; AI logic is a huge if/else nobody can change; cannot tell why the NPC chose an action |
| [Steering behaviors](lessons/steering-behaviors.md) (Reynolds steering, boids, flocking, seek and flee, obstacle avoidance, RVO) | units overshoot and orbit their target; groups clump into one point; movement looks robotic on paths |
| [A* pathfinding](lessons/pathfinding.md) (A-star, A star, Dijkstra, NavMesh, navigation mesh, Recast and Detour) | paths are slow to compute; units take ugly zig-zag paths; search explores the whole map |
| [Flow fields](lessons/flow-fields.md) (vector field pathfinding, Dijkstra map, integration field, RTS crowd pathfinding, Supreme Commander flowfield, crowd navigation) | hundreds of units each running A* stall the frame; units in a big group bunch up and get stuck on each other; a crowd follows one line in single file |
