# Hierarchical state machines

Also called: HFSM, hierarchical finite state machine, statecharts, nested states, sub-state machine, State Tree, history state.

Group states inside parent states so shared transitions are written once. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/hierarchical-state-machines/

## Symptoms

- my state machine has too many transitions
- after being stunned the enemy forgets what it was doing
- adding a state means editing every other state
- the ai is stuck because a transition is missing from one state
- state machine spaghetti

## Use it when

Use an HFSM when a character has clear modes (calm, alert, combat, dead) and inside each mode a few states, and when interrupts must return to what was happening. Use it for player controllers too: Grounded (idle, run, crouch) versus Airborne (jump, fall, glide). Move to a behavior tree or utility AI when choices depend on many scored factors rather than modes. A flat machine is still best under about five states.

## Not when

Do not reach for an HFSM when the AI has under about five states with few shared transitions; a flat machine is clearer. Do not use it when decisions are mostly about scoring many options (which target, which cover), where utility AI fits better.

## Targets and checks

Count transitions in the flat and hierarchical versions; the HFSM should need fewer as states grow. Write tests that fire each global interrupt from every leaf, once and twice in a row, and check the machine returns to the same leaf afterward. Log the active path every tick and check onEnter and onExit calls pair up. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Implement an HFSM: each state has parent, onEnter, onExit, update, and a list of transitions (event or condition -> target). Each tick, check transitions from the active leaf up to the root; the first match wins. On a transition, exit from the active leaf up to the lowest common ancestor, then enter down to the target (and its initial child). Support two kinds of history: a parent remembers its last active child and re-enters it when targeted with history, and a global interrupt stores the exact leaf it interrupted so it can return there. Put global interrupts (stun, death) on the root, and let the interrupt state handle its own event (a hit while stunned restarts the timer), so it never stores itself. Debug view: the active path from root to leaf, the transition taken and its trigger, transition count.

- **Unity:** Animator controllers support sub-state machines, but use them for animation, not AI. For AI logic write a small HFSM in C#, or use Unity's Behavior package (graph-based). Draw the active state path with Handles.Label in OnDrawGizmos.
- **Unreal:** State Tree is what Epic calls a general-purpose hierarchical state machine: states with child states, transitions, enter conditions and tasks. It has no built-in 'return to where I was', so store the interrupted state yourself. The StateTree Debugger shows which states ran and why.
- **Godot:** No built-in HFSM for logic; write state nodes as children of state nodes in the scene tree and dispatch from the deepest active one. AnimationNodeStateMachine nests machines for animation.

## Traps

Nesting too deep: past three levels nobody can tell which parent handled an event. Putting transitions on children that belong on the parent, which brings back the duplication. Forgetting to run onExit for every state between the leaf and the common ancestor, so a child's timers or effects leak. Re-entering a parent from the top (its initial child) when you meant to resume (history). Letting an interrupt fire while it is already active, so the state it remembers is itself and the character never gets out. Using the hierarchy for code reuse only, when the states do not really share transitions.

## In VR

In VR, interrupts the player causes physically (grabbing, shoving, hitting with a held object) are frequent; put them on the root so every state handles them, and make the resume (history) obvious so the AI does not look reset.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Statecharts: a visual formalism for complex systems](https://doi.org/10.1016/0167-6423(87)90035-9) (David Harel, 1987). The paper that added depth (nested states), history and orthogonal regions to state machines. Every HFSM descends from it.
- [State](https://gameprogrammingpatterns.com/state.html) (Robert Nystrom, 2014). A game-focused walk from flags to a state machine, then hierarchical and pushdown machines, with the heroine's jump and duck states.
- [GDC 2005 Proceeding: Handling Complexity in the Halo 2 AI](https://www.gamedeveloper.com/programming/gdc-2005-proceeding-handling-complexity-in-the-i-halo-2-i-ai) (Damian Isla, 2005). Halo 2's behavior DAG, its perception and memory layers and why the AI's knowledge is kept apart from its decisions.
- [Three States and a Plan: The A.I. of F.E.A.R.](https://www.gamedevs.org/uploads/three-states-plan-ai-of-fear.pdf) (Jeff Orkin, 2006). Slides of the GDC 2006 talk: a three-state machine (Goto, Animate, UseSmartObject) driven by a STRIPS-style planner, with the world-state facts and action costs from the shipped game.
