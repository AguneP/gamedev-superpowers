# Combinatorial ideation & remixes

Also called: game mashup, genre mashup, genre blending, remix ideas, brainstorming game ideas, idea generation, mechanic mashup, verb collision, game idea generator, genre fusion, SCAMPER.

Original games rarely appear out of thin air; they come from colliding a familiar foundation with one unexpected twist. Players need enough recognizable grounding to grasp the controls in seconds, paired with one fresh mechanic that rewires every decision: deckbuilding + dungeon crawler (Slay the Spire), pinball + metroidvania (Yoku's Island Express), Sokoban + grammar rules (Baba Is You), or physics portals + first-person shooter (Portal). Structured remix tools — verb × space × twist matrices, SCAMPER prompts, and reverse assumptions — let human designers generate dozens of surprising hooks systematically instead of waiting for lightning to strike.

**Read first** [Atypical Combinations and Scientific Impact](https://doi.org/10.1126/science.1240474) by Brian Uzzi, Satyam Mukherjee, Michael Stringer, Ben Jones. Empirical proof across 17.9M works that breakthroughs mix strong conventional grounding with one atypical pairing.

## When to use it

Pre-production ideation, game jams, DLC or sequel mechanics, enemy/item design, or when a pitch feels either too derivative or too abstract to explain.

## When not to use it

Don't run a remix matrix when the core mechanic is already chosen, or when the request is for a specific game or a known clone. It is a tool for getting unstuck on a pitch, not for adding features to a design that works. Don't stack more than one twist on a familiar base, or players can no longer read the game.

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

## Check that it worked

Keep a table with at least 20 raw pairings, each scored 1-5 for familiarity (graspable in 10 seconds) and twist depth (changes decisions every minute). Graybox the top two only. Show a new player 30 seconds of play and ask them to state the rule; at least 4 of 5 should get it. Then count the distinct strategies 5 players use in 5 minutes; if the twist is real you should see at least 3.

## In VR

Strong VR remixes pair a classic physical verb (bowling, archery, climbing) with one surreal twist (time moves only when you move, gravity flips).

## Sources

- [Atypical Combinations and Scientific Impact](https://doi.org/10.1126/science.1240474) (Brian Uzzi, Satyam Mukherjee, Michael Stringer, Ben Jones, 2013, Results: Conventionality and Novelty). Empirical proof across 17.9M works that breakthroughs mix strong conventional grounding with one atypical pairing.
- [The Art of Game Design: A Book of Lenses, 3rd ed.](https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses-Third-Edition/Schell/p/book/9781138632059) (Jesse Schell, 2019, Chapter 7, The Game Begins With an Idea). Structured ideation techniques for generating, remixing and filtering original game concepts.
- [Challenges for Game Designers](https://books.google.com/books?isbn=9781584505808) (Brenda Brathwaite, Ian Schreiber, 2008, Chapters 4–6, Mechanics & Mashups). Exercises for colliding familiar game genres and inverting core assumptions.
- [A Theory of Fun for Game Design, 2nd ed.](https://www.theoryoffun.com/) (Raph Koster, 2013, Chapters 3–5, What Games Are & Pattern Learning). Explains why players need recognizable patterns before a novel twist feels rewarding rather than confusing.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/combinatorial-ideation

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
