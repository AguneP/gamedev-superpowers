---
name: game-design
description: "Game design: teaching through level design, telegraphing, feedback latency, number of choices, target sizes, difficulty and flow, risk and reward, and reward schedules. Use when designing or tuning difficulty, enemy attacks, rewards, onboarding, tutorials, levels or menus, or when players are bored, frustrated, lost or call the game unfair. Use it for small changes too: the lessons list starting values and common traps."
---

# Game design

Start with what the player does and feels: core loops, verbs and the MDA lens, then teaching, readable threats, difficulty, rewards and motivation, and the interface laws behind fast decisions.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [feel](../game-verify/feel.md); per engine: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Core loop and verbs](lessons/core-loop-and-verbs.md) (core loop, gameplay loop, verbs, player verbs, skill atom, compulsion loop) | playtesters ask what they are supposed to be doing; the game feels repetitive after ten minutes; new abilities feel tacked on |
| [The MDA framework](lessons/mda-framework.md) (MDA, mechanics dynamics aesthetics, Hunicke LeBlanc Zubek, eight kinds of fun, aesthetics of play, DDE framework) | design notes say 'make it more fun' with no concrete change; a rule change made the game feel worse in an unexpected way; the team argues about feelings without data |
| [Teaching through level design](lessons/teaching-through-level-design.md) (tutorial design, onboarding, introduce develop twist conclude, kishotenketsu, level design teaching, Mario 3D Land) | players forget a mechanic two levels later; tutorial completion is high but later deaths cluster on that mechanic; players skip tutorial text |
| [Telegraphing attacks](lessons/telegraphing.md) (wind-up, attack telegraph, anticipation, enemy tells, boss tells, fair attacks) | players say they got hit by nothing; deaths cluster on one enemy type; players mash dodge constantly instead of reacting |
| [Feedback latency](lessons/feedback-latency.md) (input lag, input latency, response time, NVIDIA Reflex, Anti-Lag, frame queue) | controls feel floaty or heavy; players press buttons twice; rhythm inputs feel off on TVs |
| [Flow and difficulty curves](lessons/flow-and-difficulty.md) (flow state, difficulty curve, DDA, dynamic difficulty adjustment, difficulty spike, Csikszentmihalyi) | new players quit in the first level; experienced players are bored for hours; difficulty spikes at one boss |
| [Risk and reward](lessons/risk-reward.md) (push your luck, loss aversion, prospect theory, gamble, high risk high reward, risk vs reward) | players always pick the safe option; the optional challenge room is never entered; one strategy dominates every run |
| [Reward schedules and drops](lessons/reward-schedules.md) (variable ratio schedule, fixed ratio schedule, operant conditioning, Skinner box, intermittent reinforcement, daily rewards) | players stop after getting the rare item and never return; forum threads about 200-kill dry streaks; players save-scum chests |
| [Player motivation and self-determination theory](lessons/player-motivation-sdt.md) (self-determination theory, SDT, intrinsic motivation, autonomy, competence, relatedness) | players stop after the rewards run out; players say they play because they have to, not because they want to; a feature is used only when required |
| [Dynamic difficulty adjustment](lessons/dynamic-difficulty-adjustment.md) (dynamic difficulty adjustment, DDA, adaptive difficulty, rubber banding, difficulty scaling, Hamlet) | playtesters are split between 'too easy' and 'too hard'; players quit at the same difficulty spike; skilled players are bored in the first hours |
| [Hick's law and choices](lessons/hicks-law-choice.md) (Hick-Hyman law, choice overload, decision time, menu design, progressive disclosure, too many options) | new players stall on the main menu; players never discover advanced options; the ability wheel is ignored in combat |
| [Fitts's law and aim assist](lessons/fitts-law.md) (Fitts law, Fitt's law, target size, aim assist, aim snapping, hit area) | players overshoot menu items with the stick; misclicks on small UI buttons; controller players cannot hit distant enemies |
