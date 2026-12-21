# Utility AI

Also called: utility AI, utility theory, infinite axis utility system, IAUS, response curve, considerations, needs-based AI, scoring AI.

Score every action from 0 to 1 with response curves and pick the best. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/utility-ai/

## Symptoms

- npc keeps switching between two actions
- if else ai is unmanageable
- ai picks a stupid action when several needs compete
- adding a new behavior breaks the priority order
- npc never does one of its actions

## Use it when

Use it when an agent juggles many competing needs or options: needs-based life sims, companions choosing what to do next, choosing a target, a weapon or a cover spot, and strategy AI deciding what to build. Combine it with other structures: a behavior tree or HFSM for the mode, utility for choosing inside it. Avoid it for scripted sequences that must happen in a fixed order.

## Not when

Do not use utility AI for linear scripted behavior or when the designers need exact control of 'X always happens when Y'. Do not use it when there are only two or three options with obvious priority; a few ifs are clearer.

## Targets and checks

Log every action's score at each evaluation and plot it over a play session; count action switches per minute (target: low, no ping-pong). Write unit tests for each curve at 0, 0.5 and 1. Check every action wins in at least one test scenario, or remove it. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Implement a utility reasoner: actions own a list of considerations; each consideration = input function (normalized 0..1) + response curve (linear, polynomial with exponent, logistic with slope and midpoint, all clamped 0..1). Action score = product of considerations with compensation for count: score' = s + (1 - s) * (1 - 1/n) * s (Dave Mark's makeup factor). Add a momentum bonus (default x1.1) to the running action. Re-evaluate at 4 Hz staggered. Pick the max; optional weighted random among the top 3 within 5% for variety. Debug view: every action's score and each consideration's value as bars, and the curve with the current input marked.

- **Unity:** No built-in utility system. Write considerations as ScriptableObjects with an AnimationCurve as the response curve, which designers can edit in the inspector. Show scores with a custom editor window or OnGUI bars.
- **Unreal:** State Tree has utility-based selection of child states (utility considerations on states), and EQS scores positions and actors with tests, which is utility scoring for 'where' and 'what'. Behavior Trees have no utility selector built in.
- **Godot:** No built-in system. Use Curve resources as response curves (editable in the inspector) and a script that scores actions on a Timer.

## Traps

Unnormalized inputs (distance in meters, health in points) fed straight into curves, so one consideration dominates. Adding scores instead of multiplying, so an action with one zero consideration still wins. Actions with more considerations always scoring lower because more factors under 1 are multiplied; apply the makeup factor. No momentum, so the NPC flips between eat and sleep every tick. Tuning by editing numbers blind, without a view of the scores over time.

## In VR

Companions in VR are watched closely and up close; dithering between two actions reads as broken immediately, so use a larger momentum bonus and a minimum commitment time per action.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Improving AI Decision Modeling Through Utility Theory](https://www.gdcvault.com/play/1012410/Improving-AI-Decision-Modeling-Through) (Dave Mark, Kevin Dill, 2010). The GDC talk that popularized utility AI in games: response curves, normalizing inputs and combining considerations.
- [An Introduction to Utility Theory](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter09_An_Introduction_to_Utility_Theory.pdf) (David 'Rez' Graham, 2013). A free chapter that builds a utility system from scratch, with curve types and the problem of oscillation.
- [Modular Tactical Influence Maps](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter30_Modular_Tactical_Influence_Maps.pdf) (Dave Mark, 2015). Influence maps as inputs to utility scores: where threats and allies are, combined into positions worth moving to.
