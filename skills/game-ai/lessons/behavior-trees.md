# Behavior trees and utility AI

Also called: BT, utility AI, GOAP, HTN, goal oriented action planning, selector and sequence, AI decision making, blackboard, State Tree, LimboAI, Beehave, Unity Behavior.

A behavior tree is a tree of small tasks that is ticked every frame or a few times a second. Selectors try their children in priority order until one succeeds, sequences run their children in order until one fails, and leaves are conditions (can I see the player?) and actions (move to cover). It reads like a prioritised plan and is easy to debug, because you can watch which branch is running. Utility AI instead scores every possible action from the current situation, such as health, distance and ammo, and picks the highest score, which handles many competing needs smoothly. Both need commitment: without it an NPC whose scores are close flips between two actions every tick.

**Read first** [The Behavior Tree Starter Kit](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter06_The_Behavior_Tree_Starter_Kit.pdf) by Alex J. Champandard, Philip Dunstan. A practical implementation guide: node types, memory layout and event-driven ticking.

## When to use it

Behavior trees for most action-game enemies and companions. Utility AI when the right choice depends on many continuous factors. Finite state machines remain fine for small, fixed sets of states such as animation or door logic.

## When not to use it

Do not build a behavior tree for an enemy with three to five modes (patrol, chase, attack): a state machine is clearer. Do not add utility scoring unless many continuous factors compete (health, distance, ammo), and do not add a planner for that. Use the engine's tree if it has one (Unreal Behavior Trees, Unity Behavior) instead of writing a runner. Ticking a whole tree every frame for hundreds of NPCs is a performance problem to solve with event-driven or time-sliced ticks, not a reason to change the model.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Use a behavior tree for authored, readable behavior (combat flow, bosses, scripted roles) with conditions as decorators that can abort lower-priority branches; use utility scoring where many needs compete (survival NPCs, squad tactics), with response curves per input, a bonus for the current action (~10–25 %) and a minimum time before re-deciding; log or visualize the active branch or the scores in a debug view.

- **Unity:** Unity Behavior package (graph-based behavior trees); utility AI is usually custom code or an asset.
- **Unreal:** Behavior Trees + Blackboard with decorators and services; State Tree for newer projects; Utility AI via the experimental plugin or custom.
- **Godot:** No built-in BT; LimboAI and Beehave are the common addons.

## Symptoms

- NPC flips between two actions every frame
- AI logic is a huge if/else nobody can change
- cannot tell why the NPC chose an action
- AI tick is expensive with many NPCs

## Mistakes to avoid

Ticking the whole tree every frame for hundreds of NPCs instead of event-driven or time-sliced ticks. Huge trees with no subtrees. Utility scores with no commitment, so NPCs dither. Curves that are never visualized, so nobody knows why an action wins.

## Check that it worked

Add a debug view that logs the active branch or the action scores per NPC. Write scenario tests: low health with an enemy near must pick the expected action; a higher-priority condition appearing mid-patrol must interrupt within one tick. For utility AI, set two scores within 5% and run 10 s and assert no more than one or two action switches (commitment works). Profile 200 NPCs and assert AI time stays under your budget (for example 1-2 ms per frame) at the designed tick rate (for example 5 Hz).

## Variants

Game AI architectures trade strict designer predictability against reactive scoring and automatic multi-step planning.

- **Finite State Machine (FSM)** (1980s →): Named states connected by explicit transition arrows; only one state runs at a time. Cost: negligible. Good: dead simple, rock-solid for animation controllers and small enemy loops. Watch out: transitions explode as states grow (spaghetti graphs).
- **Hierarchical FSM (HFSM)** (1990s →): Nest sub-states inside super-states so shared transitions (like TakeDamage) live in one parent. Cost: very low. Good: tames transition clutter while keeping FSM clarity. Watch out: still rigid when priorities change dynamically mid-action.
- **Behavior Tree (BT)** (2004 → (Halo 2)): Tree of Selector, Sequence, Decorator and Leaf tasks ticked from the root; tasks return Running, Success or Failure. Cost: low. Good: modular reusable subtrees, great visual editor debugging, industry standard. Watch out: rigid left-to-right priority can feel robotic without cooldowns or utility selectors.
- **Utility AI** (2000 → (The Sims)): Score every candidate action continuously via response curves (health, distance, ammo) and pick the highest. Cost: low–medium. Good: organic nuance and graceful trade-offs in open-ended sims and combat. Watch out: can oscillate between close scores without inertia/hysteresis bonuses.
- **GOAP / HTN Planners** (2005 → (F.E.A.R., Horizon)): Search forward/backward over preconditions and effects to assemble multi-step action plans at run time. Cost: medium. Good: emergent tactical improvisation (kick table for cover, flank, reload). Watch out: harder to author and debug when a designer wants exact scripted beats.

## In VR

In VR the player is close to NPCs and watches them for longer, so decision dithering and robotic switching are more visible; add commitment and blend animations between actions.

## Shipped games

- **F.E.A.R.**: A three-state FSM plus a goal-oriented action planner produced squad tactics that looked smart without hand-scripted transitions. [Three States and a Plan: The A.I. of F.E.A.R.](https://www.gamedevs.org/uploads/three-states-plan-ai-of-fear.pdf)
- **Half-Life (1998)**: Half-Life's monsters run schedules, short scripts of tasks like 'find cover' or 'reload'. Conditions such as seeing the enemy or hearing a sound interrupt the current schedule and choose a new one. Designers could also take a monster over with scripted_sequence for story beats. [Half-Life SDK: schedule.cpp](https://github.com/ValveSoftware/halflife/blob/master/dlls/schedule.cpp)
- **Left 4 Dead**: The AI Director estimates each survivor's emotional intensity and cycles build-up, peak, fade and relax, spawning enemies out of sight along the nav-mesh flow distance. [The AI Systems of Left 4 Dead](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf)

## Sources

- [The Behavior Tree Starter Kit](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter06_The_Behavior_Tree_Starter_Kit.pdf) (Alex J. Champandard, Philip Dunstan, 2013). A practical implementation guide: node types, memory layout and event-driven ticking.
- [GDC 2005 Proceeding: Handling Complexity in the Halo 2 AI](https://www.gamedeveloper.com/programming/gdc-2005-proceeding-handling-complexity-in-the-i-halo-2-i-ai) (Damian Isla (Bungie), 2005). The talk that popularised behavior trees in games: prioritised behaviors, impulses and stimulus.
- [Improving AI Decision Modeling Through Utility Theory](https://gdcvault.com/play/1012410/Improving-AI-Decision-Modeling-Through) (Dave Mark, Kevin Dill, 2010). Response curves, scoring and normalization for utility-based AI.
- [Behavior Trees in Robotics and AI: An Introduction](https://arxiv.org/abs/1709.00084) (Michele Colledanchise, Petter Ögren, 2018). Formal treatment of behavior trees, their relation to state machines and how to design them.
- [AI for Games, 3rd ed.](https://www.routledge.com/AI-for-Games-Third-Edition/Millington/p/book/9781138483972) (Ian Millington, 2019, Ch. 5 Decision Making (behavior trees, utility)). Textbook coverage of decision trees, state machines, behavior trees and goal-oriented approaches.
- [Unreal Engine AI Tutorial: Create AI with Behavior Trees](https://www.youtube.com/watch?v=tq-ULFuNyig) (Tom Looman, 2018). Practical introduction to Unreal's Behavior Tree, Blackboard, tasks and services. Skip to 3:37 for the behavior tree part.
- [Journey into Utility AI with Unreal Engine (Part 1)](https://tomlooman.com/unreal-engine-utility-ai-part1/) (Tom Looman, 2018). Why he moved from Unreal's Behavior Tree to utility scoring for some decisions, with an implementation outline. Good for the 'when a BT is the wrong tool' question.
- [Half-Life SDK: schedule.cpp](https://github.com/ValveSoftware/halflife/blob/master/dlls/schedule.cpp) (Valve, 1999). Monsters run schedules (lists of tasks); condition bits such as 'hear sound' interrupt a schedule and let the AI pick a new one.
- [Game AI Pro: Collected Wisdom of Game AI Professionals](http://www.gameaipro.com/) (Steve Rabin (ed.), 2013, Ch. 10 Building Utility Decisions into Your Existing Behavior Tree). Adding utility scoring to a behavior tree instead of replacing it.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/behavior-trees

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
