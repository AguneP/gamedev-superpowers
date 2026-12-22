# Goal-oriented action planning

Also called: GOAP, goal-oriented action planning, STRIPS, HTN, hierarchical task network, action planner, F.E.A.R. AI, preconditions and effects.

Let the AI search for a sequence of actions that reaches its goal. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/goap-planning/

## Symptoms

- my behavior tree has too many hand written sequences
- adding a new action means rewiring the ai
- the planner takes too long
- the ai picks a strange plan
- the ai keeps executing a plan that no longer works

## Use it when

Use GOAP when agents have many actions that combine in different orders to reach a few goals, and when you want emergent but sensible sequences: tactical shooters, survival sims, immersive sims. Use an HTN planner when designers want more control over the shape of plans or when planning must be very cheap. Use behavior trees or state machines when behavior is mostly fixed sequences; a planner adds cost and makes behavior harder to predict.

## Not when

Do not use GOAP when behavior is a handful of fixed sequences, or when designers must guarantee exact behavior in set pieces. Do not use it with hundreds of facts; trim the state or switch to HTN.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Actions and goals: what exists sets what can be planned
- Costs, which pick between valid plans
- World state facts, and checks done in code
- Memory of failures, so replanning changes
- Replan triggers and how often the planner runs
- Squad layer above the individuals
- Animation and barks, without which the player cannot see the plan

## Shipping bar

What a shipped version does that a first working version leaves out: F.E.A.R. gives characters goals and actions and lets the planner find the order, with a cost per action to prefer one plan and a check in code for whether an action is possible here. A character records what blocked it, such as a door, and plans around it. Squads are formed by proximity and run group behaviors such as one member laying suppression fire while others advance, and the lines the characters speak tell the player the coordination is intended.

Signs of the first-try version, to look for in a render or a run:
- After an action fails, the same plan is made and fails again
- Two valid plans are picked arbitrarily because actions have no cost
- A new behavior needs hand-written transitions to every old one
- Enemies act together and nothing the player hears or sees says so, so it reads as chance

From [Three States and a Plan: The A.I. of F.E.A.R.](https://www.gamedevs.org/uploads/three-states-plan-ai-of-fear.pdf).

## Targets and checks

Log plan time and expansions per plan; set a cap and count how often it is hit (target: rare). Write unit tests: given facts X, the plan equals Y. Count replans per agent per minute and look for thrashing. Fuzz: random fact sets must either plan or fail within the cap. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Implement GOAP: world state = bitset or small fixed struct of booleans; Action { pre: mask/values, post: mask/values, cost, proceduralCheck() }. Plan with A* over states from current to any state satisfying goal (forward search) or regressive from goal; heuristic = number of unsatisfied goal facts x the cheapest action cost, divided by the most goal facts one action can set, so it never overestimates. Cap expansions (default 200) and plan only on goal change, plan failure or relevant fact change. Execute actions one at a time; each action validates its preconditions before and during execution and triggers a replan on failure. Keep a 3-state executor (GoTo, Animate, UseObject) as in F.E.A.R. Debug view: facts, open/closed counts, the plan with costs.

- **Unity:** No built-in planner. Represent facts as a bitmask (ulong) for fast A*. Run planning on a timer or in a job; keep executors as simple MonoBehaviour states driving NavMeshAgent and Animator.
- **Unreal:** No built-in GOAP; State Tree and Behavior Trees are the shipped tools. Write the planner in C++ and expose actions as UObjects with preconditions; use EQS for procedural checks such as 'cover nearby'.
- **Godot:** No built-in planner. Write it in GDScript or C# with facts in a Dictionary or bitmask; Godot's NavigationAgent handles the GoTo executor.

## Traps

Too many facts and actions, so the search explodes; F.E.A.R. kept the state small and pushed details into procedural checks. Replanning every frame instead of on change. Plans that assume the world stays still: each action must re-check its preconditions as it runs and fail fast. Costs that do not reflect what designers want, so the AI picks a weird but cheap plan; tune costs, and add procedural preconditions such as 'path exists'. No debug view, so a missing effect (reload does not set gunLoaded) looks like the AI being stupid.

## In VR

Planning cost is the same in VR, but frame budget is tighter (90+ Hz): always plan asynchronously or spread expansions across frames, never in a single frame.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Three States and a Plan: The A.I. of F.E.A.R.](https://www.gamedevs.org/uploads/three-states-plan-ai-of-fear.pdf) (Jeff Orkin, 2006). Slides of the GDC 2006 talk: a three-state machine (Goto, Animate, UseSmartObject) driven by a STRIPS-style planner, with the world-state facts and action costs from the shipped game.
- [STRIPS: A new approach to the application of theorem proving to problem solving](https://doi.org/10.1016/0004-3702(71)90010-5) (Richard E. Fikes, Nils J. Nilsson, 1971). The planner GOAP descends from: states as facts, operators with preconditions, add and delete lists.
- [Exploring HTN Planners through Example](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter12_Exploring_HTN_Planners_through_Example.pdf) (Troy Humphreys, 2013). The hierarchical alternative: compound tasks broken down by methods, with a full troll example and how replanning works.
- [Goal Planning for Automated Agents](https://www.digipen.edu/sites/default/files/public/docs/theses/michael-dawe-digipen-master-of-science-in-computer-science-thesis-goal-planning-for-automated-agents.pdf) (Michael Dawe, 2007). A master's thesis comparing goal planning approaches for game agents, with implementation details and performance.
