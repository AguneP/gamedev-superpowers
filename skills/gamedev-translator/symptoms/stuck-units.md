# Characters or units get stuck or act oddly

Open this page when the symptom could come from several areas and the checks in the translator did not settle it.

**Check first:** Draw the path and the current decision above the unit. A bad path, a good path followed badly and a decision that keeps changing need different fixes.

Then match what the user sees to one line below and read that lesson. Skip areas the project does not have (no network code, no VR, no physics engine).

## Visual foundations

- players attack the friendly NPC: [Shape language](../../game-art-foundations/lessons/shape-language.md)

## AI & navigation

- units overshoot and orbit their target; groups clump into one point: [Steering behaviors](../../game-ai/lessons/steering-behaviors.md)
- units take ugly zig-zag paths; search explores the whole map: [A* pathfinding](../../game-ai/lessons/pathfinding.md)
- NPC flips between two actions every frame; AI logic is a huge if/else nobody can change; cannot tell why the NPC chose an action: [Behavior trees and utility AI](../../game-ai/lessons/behavior-trees.md)
- npc keeps switching between two actions; npc never does one of its actions: [Utility AI](../../game-ai/lessons/utility-ai.md)
- hundreds of units each running A* stall the frame; units in a big group bunch up and get stuck on each other; a crowd follows one line in single file; units jitter at junctions between path segments: [Flow fields](../../game-ai/lessons/flow-fields.md)
- units jam and push through each other; rts units overlap: [Reciprocal collision avoidance (RVO/ORCA)](../../game-ai/lessons/rvo-crowd-avoidance.md)

## Architecture

- AI uses different code paths than the player and behaves inconsistently: [Command pattern](../../game-architecture/lessons/command-pattern.md)

## 3D graphics

- character can walk up walls or slides off gentle slopes: [Normals](../../game-rendering/lessons/normals.md)

## Performance

- too many animated characters, enemies or units to draw at the target frame rate: [Draw calls](../../game-performance/lessons/draw-calls.md)
- stat unit shows the gpu near the frame time and i need to know why: [GPU frame captures](../../game-performance/lessons/gpu-frame-captures.md)

## Multiplayer

- a replay plays back correctly at first, then units walk into walls: [Deterministic lockstep and input replays](../../game-networking/lessons/deterministic-lockstep.md)

## GPU programming

- GPU profiler shows units idle during shadow or depth passes: [Async compute](../../game-gpu/lessons/async-compute.md)
