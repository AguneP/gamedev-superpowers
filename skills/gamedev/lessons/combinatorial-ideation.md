# Combinatorial ideation & remixes

Also called: game mashup, genre mashup, genre blending, remix ideas, brainstorming game ideas, idea generation, mechanic mashup, verb collision, game idea generator, genre fusion, SCAMPER.

New genres come from colliding two familiar verbs. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/combinatorial-ideation/

## Symptoms

- Game feels like a generic clone
- Pitch has too many unrelated twists
- Two genres feel stapled together instead of unified

## Use it when

Pre-production ideation, game jams, DLC or sequel mechanics, enemy/item design, or when a pitch feels either too derivative or too abstract to explain.

## Not when

Don't run a remix matrix when the core mechanic is already chosen, or when the request is for a specific game or a known clone. It is a tool for getting unstuck on a pitch, not for adding features to a design that works. Don't stack more than one twist on a familiar base, or players can no longer read the game.

## Targets and checks

Keep a table with at least 20 raw pairings, each scored 1-5 for familiarity (graspable in 10 seconds) and twist depth (changes decisions every minute). Graybox the top two only. Show a new player 30 seconds of play and ask them to state the rule; at least 4 of 5 should get it. Then count the distinct strategies 5 players use in 5 minutes; if the twist is real you should see at least 3. You cannot play the part of a new player. Prepare the build and the questions, and ask the person you work for to run the test.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Build a 3-column remix matrix (Core Verb × Genre Space × Rule Twist), generate at least 20 raw pairings without filtering, score each for familiarity (can a player grasp it in 10 seconds?) and twist depth (does the twist change strategy every minute?), and pick the top two to graybox.

- **Unity:** Keep core verbs modular as small MonoBehaviour or ScriptableObject strategies so you can swap twists in minutes.
- **Unreal:** Compose prototype mechanics from small Actor Components so colliding two verbs takes wiring, not rewriting.
- **Godot:** Pack each verb as a reusable child Node scene so you can recombine mechanics across prototype rooms.

## Traps

Combining two genres by stapling two separate minigames together instead of letting their rules interact. Stacking three or four twists at once so players cannot read what the game even is. Copying only surface themes ("sci-fi Mario") instead of remixing verbs.

## In VR

Strong VR remixes pair a classic physical verb (bowling, archery, climbing) with one surreal twist (time moves only when you move, gravity flips).

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Atypical Combinations and Scientific Impact](https://doi.org/10.1126/science.1240474) (Brian Uzzi, Satyam Mukherjee, Michael Stringer, Ben Jones, 2013, Results: Conventionality and Novelty). Empirical proof across 17.9M works that breakthroughs mix strong conventional grounding with one atypical pairing.
- [How to find amazing game ideas](https://www.youtube.com/watch?v=0m60QbT85Tc) (Mark Brown (Game Maker's Toolkit)). Where designers got their ideas, with many games as examples: from other games, from a mix of genres, and from one new mechanic.
- [The Art of Game Design: A Book of Lenses, 3rd ed.](https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses-Third-Edition/Schell/p/book/9781138632059) (Jesse Schell, 2019, Chapter 7, The Game Begins With an Idea). Structured ideation techniques for generating, remixing and filtering original game concepts.
- [A Theory of Fun for Game Design, 2nd ed.](https://www.theoryoffun.com/) (Raph Koster, 2013, Chapter 3, What Games Are, and Chapter 4, What Games Teach Us). Explains why players need recognizable patterns before a novel twist feels rewarding rather than confusing.
- [Challenges for Game Designers](https://books.google.com/books?isbn=9781584505808) (Brenda Brathwaite, Ian Schreiber, 2008, Chapter 12, Learning an Unfamiliar Genre, and Chapter 14, Adding and Subtracting Mechanics). Exercises that take a known game apart and put one foreign mechanic in.
