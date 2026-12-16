---
name: game-ai
description: "Use when implementing enemy or NPC behavior, pathfinding, steering or crowds. Also when agents get stuck, jitter or pick bad actions."
---

# AI & navigation

Choose an action, plan a route and steer individual agents or crowds.

Find the closest match below and read that lesson. Each one has an implementation spec with starting values, notes for Unity, Unreal and Godot, common mistakes and sources.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

| Lesson | Read it when |
| --- | --- |
| [Behavior trees and utility AI](lessons/behavior-trees.md) | NPC flips between two actions every frame; AI logic is a huge if/else nobody can change; cannot tell why the NPC chose an action |
| [Steering behaviors](lessons/steering-behaviors.md) | units overshoot and orbit their target; groups clump into one point; movement looks robotic on paths |
| [A* pathfinding](lessons/pathfinding.md) | paths are slow to compute; units take ugly zig-zag paths; search explores the whole map |
| [Flow fields](lessons/flow-fields.md) | hundreds of units each running A* stall the frame; units in a big group bunch up and get stuck on each other; a crowd follows one line in single file |
