# Combinatorial ideation & remixes

Original games rarely appear out of thin air; they come from colliding a familiar foundation with one unexpected twist. Players need enough recognizable grounding to grasp the controls in seconds, paired with one fresh mechanic that rewires every decision: deckbuilding + dungeon crawler (Slay the Spire), pinball + metroidvania (Yoku's Island Express), Sokoban + grammar rules (Baba Is You), or physics portals + first-person shooter (Portal). Structured remix tools — verb × space × twist matrices, SCAMPER prompts, and reverse assumptions — let human designers generate dozens of surprising hooks systematically instead of waiting for lightning to strike.

## When to use it

Pre-production ideation, game jams, DLC or sequel mechanics, enemy/item design, or when a pitch feels either too derivative or too abstract to explain.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Build a 3-column remix matrix (Core Verb × Genre Space × Rule Twist), generate at least 20 raw pairings without filtering, score each for familiarity (can a player grasp it in 10 seconds?) and twist depth (does the twist change strategy every minute?), and pick the top two to graybox.

- **Unity:** Keep core verbs modular as small MonoBehaviour or ScriptableObject strategies so you can swap twists in minutes.
- **Unreal:** Compose prototype mechanics from small Actor Components so colliding two verbs takes wiring, not rewriting.
- **Godot:** Pack each verb as a reusable child Node scene so you can recombine mechanics across prototype rooms.

## Symptoms

- Game feels like a generic clone
- Pitch has too many unrelated twists
- Two genres feel stapled together instead of unified

## Mistakes to avoid

Combining two genres by stapling two separate minigames together instead of letting their rules interact. Stacking three or four twists at once so players cannot read what the game even is. Copying only surface themes ("sci-fi Mario") instead of remixing verbs.

## In VR

Strong VR remixes pair a classic physical verb (bowling, archery, climbing) with one surreal twist (time moves only when you move, gravity flips).

## Sources

- [Atypical Combinations and Scientific Impact](https://doi.org/10.1126/science.1240474) (Brian Uzzi, Satyam Mukherjee, Michael Stringer, Ben Jones, 2013, Results: Conventionality and Novelty). Empirical proof across 17.9M works that breakthroughs mix strong conventional grounding with one atypical pairing.
- [The Art of Game Design: A Book of Lenses, 3rd ed.](https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses-Third-Edition/Schell/p/book/9781138632059) (Jesse Schell, 2019, Chapter 7, The Game Begins With an Idea). Structured ideation techniques for generating, remixing and filtering original game concepts.
- [Challenges for Game Designers](https://books.google.com/books?isbn=9781584505808) (Brenda Brathwaite, Ian Schreiber, 2008, Chapters 4–6, Mechanics & Mashups). Exercises for colliding familiar game genres and inverting core assumptions.
- [A Theory of Fun for Game Design, 2nd ed.](https://www.theoryoffun.com/) (Raph Koster, 2013, Chapters 3–5, What Games Are & Pattern Learning). Explains why players need recognizable patterns before a novel twist feels rewarding rather than confusing.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/combinatorial-ideation
