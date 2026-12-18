# Sense, think, act

Also called: sense think act, perception, AI memory, think rate, blackboard, AI architecture, agent update loop.

Every game AI is a loop: notice the world, decide, then move. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/sense-think-act/

## Symptoms

- enemies see me through walls
- the guard reacts instantly and feels unfair
- the ai flickers between two actions
- ai causes frame spikes when many enemies think
- i cannot tell why the enemy did that

## Use it when

Use the split for every AI that players watch: guards, enemies, companions, animals, traffic. Decide which step to make smarter by asking what players notice: unfair perception, silly decisions, or clumsy movement. For crowds of hundreds, keep sensing and thinking coarse and shared (one grid of threats, one flow field) and spend per-agent time only on acting.

## Do not use it when

Do not build a full sense-think-act stack for objects with no decisions, such as a turret that always tracks or a door; a few lines of logic are enough. Do not simulate perception for agents the player can never see; use cheap abstract simulation off-screen.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Structure each agent's update as sense -> think -> act with separate data: a Percepts struct filled by sensing (visible targets with line of sight, heard noises, timestamps), a Beliefs/memory struct (last known position, time since seen), and a Decision (state + target). Run think at a fixed rate (default 5 Hz, staggered across agents), act every frame. Act must only read the Decision, never raw world truth. Debug view: per agent, what it senses now, what it believes, the current decision and why, drawn over the scene.

- **Unity:** Sense with Physics.OverlapSphere plus a dot-product cone and a Physics.Raycast for line of sight; think in a plain C# class or a state machine on a timer; act with NavMeshAgent.SetDestination and the Animator. Stagger think timers with a random start offset.
- **Unreal:** AIPerceptionComponent (sense) updates the Blackboard (beliefs); a Behavior Tree or State Tree (think) sets tasks; AIController MoveTo and animation (act). The Gameplay Debugger (apostrophe key) shows all three layers live.
- **Godot:** Sense with an Area3D plus a RayCast3D or PhysicsDirectSpaceState3D.intersect_ray; think in a script on a Timer; act with NavigationAgent3D and AnimationTree.

## Traps

Reading the player's true position in think or act, so the AI knows things it never sensed and feels like a cheat. Running think on every agent on the same frame, which spikes the frame time; stagger the timers. Thinking every frame, so decisions flicker between two options. Letting act make decisions ('if blocked, attack') that bypass think, until nobody can tell why the agent did something. No debug drawing, so every bug report is guesswork.

## Check that it worked

Log per agent: time from the player becoming visible to the decision changing (should match the think period plus any designed delay). Count think calls per frame across all agents (should be flat, not spiky). Add an assert that act code never reads the player's true transform.

## In VR

In VR the player's head is the target: sense against the headset position, not the body capsule, and give AI a slower think rate or a short reaction delay, since being noticed instantly at arm's length feels unfair in first person.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [GDC 2005 Proceeding: Handling Complexity in the Halo 2 AI](https://www.gamedeveloper.com/programming/gdc-2005-proceeding-handling-complexity-in-the-i-halo-2-i-ai) (Damian Isla, 2005). Halo 2's behavior DAG, its perception and memory layers and why the AI's knowledge is kept apart from its decisions.
- [A robust layered control system for a mobile robot](https://doi.org/10.1109/JRA.1986.1087032) (Rodney A. Brooks, 1986). The robotics paper behind layered sense-act control, where simple layers react to the world directly; the root of many game AI architectures.
- [AI Perception in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/ai-perception-in-unreal-engine) (Epic Games, 2024). Unreal's sense layer: sight, hearing and damage senses that report stimuli to an AI controller, separate from the behavior tree that decides.
- [Three States and a Plan: The A.I. of F.E.A.R.](https://www.gamedevs.org/uploads/three-states-plan-ai-of-fear.pdf) (Jeff Orkin, 2006). Slides of the GDC 2006 talk: a three-state machine (Goto, Animate, UseSmartObject) driven by a STRIPS-style planner, with the world-state facts and action costs from the shipped game.
