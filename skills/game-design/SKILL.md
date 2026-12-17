---
name: game-design
description: "MUST read before designing or tuning game difficulty, enemy attacks and telegraphs, rewards, onboarding, tutorials, level design or menus. Also when players are bored, frustrated, lost or say the game is unfair. Use even for simple requests."
---

# Game design

Difficulty, rewards, readability and teaching — and the brain science behind why they work.

Inspect the project first: list the files and read the relevant scripts, settings, assets, export notes and platform limits before answering or editing. Never stop after one config file or ask about details already in the repo. Always read the closest lesson below relative to this skill's directory before replying, even in an empty folder. Choose a source that explains the technique you implement. A reference about measuring the problem only supports the measurement.

If the user suggests a fix, check "When not to use it" against the code before building it. If a smaller change addresses the cause, make that change and explain when their suggestion would help. For a target, count the work at that scale. If several costs already exceed the budget, address each one now. Do not stop after the first fix to ask for counts you can derive from the project. Preserve existing behavior and check the edge cases the change introduces.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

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
