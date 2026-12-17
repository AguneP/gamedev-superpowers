# Finite state machine

Also called: FSM, state pattern, HFSM, hierarchical state machine, StateTree, state graph, AnimationNodeStateMachine, game states, character states, player states, enum states, state transitions.

A character with separate flags for jumping, attacking and running has eight combinations, and some of them make no sense. A state machine keeps one current state and a list of allowed moves out of it. From running you can jump or attack; from jumping you can land. If a button asks for something that is not on the list, nothing happens. In the demo the top robot uses three switches and ends up in mixes such as jumping and running at once.

**Read first** [Game Programming Patterns](https://gameprogrammingpatterns.com/state.html) by Robert Nystrom. Walks from flag soup to an FSM, then to hierarchical and pushdown automata, with game examples.

## When to use it

Use it for characters, doors, menus, match phases and enemies with a handful of modes. With more than about ten states, or with behavior shared by many, use nested states or a behavior tree. If two things are independent, such as walking and aiming, use two small machines.

## When not to use it

Do not build a state machine for something with one or two modes (a boolean is enough), or for independent things such as walking and aiming, which are two small machines. Do not drive gameplay from the engine's animation state machine (Animator, AnimationTree); keep animation and logic apart. Past about ten states, or when many states share behaviour, switch to nested states or a behavior tree rather than adding a framework first. The signal that you need one: several flags (isJumping, isAttacking) combined with if-statements that can reach impossible mixes.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Define the states, and for each one a table from event to next state. Change state through one function that runs the old state's exit code, switches and runs the new state's enter code. Ignore events with no entry. Put timers inside the state that owns them so they reset on entry. Log every change.

- **Unity:** Animator state machines are for animation, not gameplay logic. Write a small C# FSM (or use Unity Behavior / visual scripting state graphs).
- **Unreal:** StateTree for gameplay/AI logic; Animation Blueprint state machines for animation only.
- **Godot:** No built-in gameplay FSM; a node-per-state pattern is common. AnimationTree has an AnimationNodeStateMachine for animation.

## Symptoms

- boolean flags like isJumping && !isAttacking everywhere
- impossible state combinations
- behavior bugs on transitions

## Mistakes to avoid

Keeping the old flags next to the machine, which brings the impossible combinations back. Changing state in the middle of an update and then running the rest of the old state's code. Putting cleanup, such as turning a hitbox off, in one transition and not in the exit code, so it is skipped when the character is hurt. Adding a state for every combination of walk and weapon.

## Check that it worked

Test every state against every event and assert the expected next state, including events that must be ignored. Fuzz 10,000 random events and assert exactly one state is active at all times and enters minus exits is never more than one. Hurt the character mid-attack and assert the hitbox is off afterwards (cleanup lives in exit code). Re-enter a state and assert its timer is back at zero. Log every transition and read one run to check none are surprising.

## In VR

Player-hand interaction (empty, hovering, grabbing, holding, two-handed) is a classic place for an explicit FSM; most grab bugs are missing transitions.

## Shipped games

- **F.E.A.R.**: A three-state FSM plus a goal-oriented action planner produced squad tactics that looked smart without hand-scripted transitions. [Three States and a Plan: The A.I. of F.E.A.R.](https://www.gamedevs.org/uploads/three-states-plan-ai-of-fear.pdf)
- **For Honor**: Searching a large mocap database every few frames for the best-matching pose replaced hand-built blend trees and stayed responsive to input. [Motion Matching and The Road to Next-Gen Animation](https://www.gdcvault.com/play/1022985/Motion-Matching-and-The-Road)
- **Half-Life (1998)**: Half-Life's monsters run schedules, short scripts of tasks like 'find cover' or 'reload'. Conditions such as seeing the enemy or hearing a sound interrupt the current schedule and choose a new one. Designers could also take a monster over with scripted_sequence for story beats. [Half-Life SDK: schedule.cpp](https://github.com/ValveSoftware/halflife/blob/master/dlls/schedule.cpp)

## Sources

- [Game Programming Patterns](https://gameprogrammingpatterns.com/state.html) (Robert Nystrom, 2014, State chapter). Walks from flag soup to an FSM, then to hierarchical and pushdown automata, with game examples.
- [Statecharts: A Visual Formalism for Complex Systems](https://doi.org/10.1016/0167-6423(87)90035-9) (David Harel, 1987). Hierarchical and parallel states, the answer when a flat FSM explodes in transitions.
- [Programming Game AI by Example](https://www.oreilly.com/library/view/programming-game-ai/9781556220784/) (Mat Buckland, 2005, Ch. 2 State-Driven Agent Design). Enter/Execute/Exit states, global states and messaging in C++.
- [Three States and a Plan: The A.I. of F.E.A.R.](https://www.gamedevs.org/uploads/three-states-plan-ai-of-fear.pdf) (Jeff Orkin, 2006). Shows where a small FSM stops scaling and planning (GOAP) takes over; good for deciding what NOT to put in an FSM.
- [Half-Life SDK: schedule.cpp](https://github.com/ValveSoftware/halflife/blob/master/dlls/schedule.cpp) (Valve, 1999). Monsters run schedules (lists of tasks); condition bits such as 'hear sound' interrupt a schedule and let the AI pick a new one.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/state-machine

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
