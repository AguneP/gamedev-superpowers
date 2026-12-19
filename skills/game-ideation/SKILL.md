---
name: game-ideation
description: "Creative process for games: creative constraints, rapid prototyping and grayboxing, combining ideas, emergent systems, incubation, playtesting and cutting features. Use when brainstorming a game idea or mechanic, scoping a prototype or jam entry, or planning a playtest."
---

# Creative craft & ideation

How designers find original mechanics: toys before goals, constraints, fast grayboxes, remixes, systemic emergence, incubation and honest playtesting.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Toys, goals and limits](lessons/toys-and-goals.md) (toy, toys vs games, sandbox, goals, constraints, paidia) | the prototype is fun to mess with but nobody plays it twice; the game feels like a chore despite good content; the team is building levels before the core action is fun |
| [Creative constraints](lessons/creative-constraints.md) (game jam, limitations breed creativity, one button game, Ludum Dare, Global Game Jam, 48 hour jam) | Blank-page paralysis; Scope explodes before a prototype exists; Pitch doc keeps growing without playable code |
| [Rapid graybox prototyping](lessons/rapid-prototyping.md) (graybox, greybox, blockout, whitebox, paper prototype, prototype first) | Weeks of art spent on a dull core loop; Team refuses to cut an unfun feature; First playtest happens right before milestone |
| [Combinatorial ideation & remixes](lessons/combinatorial-ideation.md) (game mashup, genre mashup, genre blending, remix ideas, brainstorming game ideas, idea generation) | Game feels like a generic clone; Pitch has too many unrelated twists; Two genres feel stapled together instead of unified |
| [Systemic toys & emergence](lessons/emergent-play-systems.md) (systemic design, emergence, emergent gameplay, immersive sim, chemistry engine, Breath of the Wild physics) | Puzzles have only one rigid solution; Players complain props feel decorative; Every interaction requires bespoke level scripting |
| [Divergence, convergence & incubation](lessons/divergence-and-incubation.md) (brainstorming, divergent thinking, convergent thinking, incubation, creative block, take a walk) | Brainstorms die on the first critique; Staring at the same stuck design doc for hours; Every prototype looks like a small tweak of the first idea |
| [Playtesting & killing your darlings](lessons/playtesting-and-kill-your-darlings.md) (playtest, kill your darlings, think aloud, usability testing, user testing, designer blindness) | Designer has to explain controls during tests; Testers get stuck in a room that seemed obvious; Beloved side feature slows down the whole game |
