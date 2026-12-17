---
name: game-design
description: "Use when tuning difficulty, rewards, onboarding, enemy telegraphs, menus or level teaching. Also when players are bored, frustrated or lost."
---

# Game design

Difficulty, rewards, readability and teaching — and the brain science behind why they work.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When not to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step. Afterwards, use "Check that it worked" to measure the result instead of guessing.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Teaching through level design](lessons/teaching-through-level-design.md) (tutorial design, onboarding, introduce develop twist conclude, kishotenketsu, level design teaching, Mario 3D Land) | players forget a mechanic two levels later; tutorial completion is high but later deaths cluster on that mechanic; players skip tutorial text |
| [Telegraphing attacks](lessons/telegraphing.md) (wind-up, attack telegraph, anticipation, enemy tells, boss tells, fair attacks) | players say they got hit by nothing; deaths cluster on one enemy type; players mash dodge constantly instead of reacting |
| [Feedback latency](lessons/feedback-latency.md) (input lag, input latency, response time, NVIDIA Reflex, Anti-Lag, frame queue) | controls feel floaty or heavy; players press buttons twice; rhythm inputs feel off on TVs |
| [Hick's law and choices](lessons/hicks-law-choice.md) (Hick-Hyman law, choice overload, decision time, menu design, progressive disclosure, too many options) | new players stall on the main menu; players never discover advanced options; the ability wheel is ignored in combat |
| [Fitts's law and aim assist](lessons/fitts-law.md) (Fitts law, Fitt's law, target size, aim assist, aim snapping, hit area) | players overshoot menu items with the stick; misclicks on small UI buttons; controller players cannot hit distant enemies |
| [Flow and difficulty curves](lessons/flow-and-difficulty.md) (flow state, difficulty curve, DDA, dynamic difficulty adjustment, difficulty spike, Csikszentmihalyi) | new players quit in the first level; experienced players are bored for hours; difficulty spikes at one boss |
| [Risk and reward](lessons/risk-reward.md) (push your luck, loss aversion, prospect theory, gamble, high risk high reward, risk vs reward) | players always pick the safe option; the optional challenge room is never entered; one strategy dominates every run |
| [Reward schedules and drops](lessons/reward-schedules.md) (variable ratio schedule, fixed ratio schedule, operant conditioning, Skinner box, intermittent reinforcement, daily rewards) | players stop after getting the rare item and never return; forum threads about 200-kill dry streaks; players save-scum chests |
