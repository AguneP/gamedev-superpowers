---
name: game-ideation
description: "Read before brainstorming a game idea or mechanic, scoping a prototype or jam entry, or planning a playtest. Covers creative constraints, grayboxing, remixing, systemic play and cutting features."
---

# Creative craft & ideation

How human designers spark original mechanics: constraints, rapid grayboxing, remixes, systemic emergence, incubation and honest playtesting.

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user names a fix ("add pooling", "bump the iterations"), compare it with the lesson's "When not to use it" section first. When it fits, build it. When a smaller change fixes the real cause, say so, make that change and offer their fix as a next step. If the user states a goal or a target instead ("5000 units on screen", "make the water look real"), build what that target needs now. Don't stop at the first step to ask for numbers you can work out from the code.

When you reply, pass on what the lesson gave you:
- the technique you used and where it comes from: a shipped game, talk or paper from its "Shipped games" or "Sources" sections, named correctly;
- what it costs in this project: draw calls, milliseconds, memory or extra passes;
- how to check it: the specific measurement or debug view from "Check that it worked", not only "run it and see".

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [gamedev-translator](../gamedev-translator/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
| [Creative constraints](lessons/creative-constraints.md) (game jam, limitations breed creativity, one button game, Ludum Dare, Global Game Jam, 48 hour jam) | Blank-page paralysis; Scope explodes before a prototype exists; Pitch doc keeps growing without playable code |
| [Rapid graybox prototyping](lessons/rapid-prototyping.md) (graybox, greybox, blockout, whitebox, paper prototype, prototype first) | Weeks of art spent on a dull core loop; Team refuses to cut an unfun feature; First playtest happens right before milestone |
| [Combinatorial ideation & remixes](lessons/combinatorial-ideation.md) (game mashup, genre mashup, genre blending, remix ideas, brainstorming game ideas, idea generation) | Game feels like a generic clone; Pitch has too many unrelated twists; Two genres feel stapled together instead of unified |
| [Systemic toys & emergence](lessons/emergent-play-systems.md) (systemic design, emergence, emergent gameplay, immersive sim, chemistry engine, Breath of the Wild physics) | Puzzles have only one rigid solution; Players complain props feel decorative; Every interaction requires bespoke level scripting |
| [Divergence, convergence & incubation](lessons/divergence-and-incubation.md) (brainstorming, divergent thinking, convergent thinking, incubation, creative block, take a walk) | Brainstorms die on the first critique; Staring at the same stuck design doc for hours; Every prototype looks like a small tweak of the first idea |
| [Playtesting & killing your darlings](lessons/playtesting-and-kill-your-darlings.md) (playtest, kill your darlings, think aloud, usability testing, user testing, designer blindness) | Designer has to explain controls during tests; Testers get stuck in a room that seemed obvious; Beloved side feature slows down the whole game |
