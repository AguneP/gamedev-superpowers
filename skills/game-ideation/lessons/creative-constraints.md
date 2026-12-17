# Creative constraints

Also called: game jam, limitations breed creativity, one button game, Ludum Dare, Global Game Jam, 48 hour jam, design constraints, creative limits, constraint-based design, jam theme, blank page problem.

A blank canvas feels freeing, yet infinite options usually stall a project in endless pitch revisions. Deliberate creative constraints — one button, four colors, a 64×64 grid, a single room, or a 48-hour jam clock — slash the search space so you stop debating what genre to make and start discovering what makes one interaction sing. Many enduring game mechanics were born from strict hardware or self-imposed limits: Downwell's three-button gunboots, Papers Please's single booth, and Baba Is You's word-tile ruleset all emerged by taking choices away until the core idea had to carry the whole experience.

**Read first** [Challenges for Game Designers](https://books.google.com/books?isbn=9781584505808) by Brenda Brathwaite, Ian Schreiber. Concrete constraint exercises used to train game designers out of blank-page paralysis.

## When to use it

At the start of a new project, during game jams, whenever scope creeps out of control, or when a team feels stuck debating too many possibilities.

## When not to use it

Don't impose tight constraints on a project that already has a defined scope, a working core loop or a team in production; there they just block features people need. They fit the start of a project or a jam. If a request clearly breaks the constraints in the brief, say so and ask which one wins instead of silently dropping either. Vague limits ('make it cozy') cannot be checked, so don't use them.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Pick 2–3 hard constraints before opening the engine (for example: max 2 inputs, 4 colors, 1 core verb, 10-second loop, 1 screen), write them at the top of the project brief, refuse any feature that breaks a constraint during the prototype week, and test at least three distinct mechanics inside that same box before loosening a single limit.

- **Unity:** Start a throwaway scene using ProBuilder primitives and a single InputAction asset; avoid importing art packs during prototype week.
- **Unreal:** Use a blank Blueprint level with Modeling Mode primitives and Enhanced Input restricted to 1–2 actions.
- **Godot:** Create a minimal scene with CSGBox3D or ColorRect nodes and map only the constrained actions in InputMap.

## Symptoms

- Blank-page paralysis
- Scope explodes before a prototype exists
- Pitch doc keeps growing without playable code

## Mistakes to avoid

Treating constraints as punishment instead of a lens. Adding "just one more button" or "one more system" on day two until the constraint disappears. Picking vague limits ("make it feel cozy") instead of concrete, testable ones ("no combat verbs, 3-minute day cycle").

## Check that it worked

Write the constraints as a numbered list at the top of the brief, each one countable (for example at most 2 input actions, 4 palette colors, 1 screen). Add a check that counts them: the number of actions in the input map, and the number of unique colors in a screenshot. Prototype at least 3 different mechanics inside the box. In a playtest, ask 3 new players to describe the core verb in one sentence after 2 minutes of play; at least 2 should get it right.

## In VR

VR constraints are especially productive: restricting locomotion to a single room-scale space or one hand gesture avoids motion sickness and clarifies interaction.

## Shipped games

- **Spelunky**: Combining hand-authored room templates with a guaranteed main path and consistent systemic traps gave procedural levels both readability and unforgettable chain-reaction stories. [Spelunky](https://bossfightbooks.com/products/spelunky-by-derek-yu)

## Sources

- [Challenges for Game Designers](https://books.google.com/books?isbn=9781584505808) (Brenda Brathwaite, Ian Schreiber, 2008, Chapter 2, Atomization & Chapter 3, Constraints). Concrete constraint exercises used to train game designers out of blank-page paralysis.
- [Creativity and Innovation Under Constraints: A Cross-Disciplinary Integrative Review](https://doi.org/10.1177/0149206318805832) (Oguz A. Acar, Murat Tarakci, Daan van Knippenberg, 2019, Synthesis & inverted-U framework). Empirical evidence across 145 studies explaining why bounded constraints boost originality.
- [Racing the Beam: The Atari Video Computer System](https://mitpress.mit.edu/9780262012577/racing-the-beam/) (Nick Montfort, Ian Bogost, 2009, Chapters 2–4). Shows how extreme Atari 2600 hardware limits gave birth to foundational game genres.
- [The Art of Game Design: A Book of Lenses, 3rd ed.](https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses-Third-Edition/Schell/p/book/9781138632059) (Jesse Schell, 2019, Chapter 6, The Designer Creates an Experience (Brainstorming & Constraints)). Practical lenses for using tight boundaries to sharpen a game's core experience.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/creative-constraints

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
