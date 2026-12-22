# Text and quest grammars

Also called: text grammar, replacement grammar, context-free grammar, Tracery, procedural text, generative prose, quest generation, procedural oatmeal, barks.

Small lists that nest into many sentences, and quests with a motive. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/text-grammars/

## Symptoms

- NPCs keep saying the same lines
- generated quests all feel the same
- the text mentions things that are not true in the game
- names change in the middle of a conversation
- a quest asks for something that does not exist

## Use it when

Use a grammar for text that is seen often and matters a little: barks, shop names, rumors, item descriptions, a job board, creature names, bots. It also works to show a state change, so a companion who has learned about plants starts naming them. Do not use it for the main story, for a line the player will reread closely, or to make a game look bigger than its mechanics. If there are only a dozen lines, write them. When each scene needs conditions and consequences, use storylets and fill their text with a grammar.

## Not when

Do not generate main-story or emotionally important lines. Do not add generated quests to a game whose verbs are all the same: the text will not hide it. Do not split sentences into grammatical fragments in a game that will be translated. Do not call a language model for this without the user asking; a grammar is deterministic and reviewable.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Number of sentence shapes, not just words: how soon repetition shows
- Conditions on world facts: whether the text is true and feels responsive
- Saved variables: coherence across lines
- Repeat memory and weights: what a player hears in one session
- Link between text and mechanics: whether anyone reads it
- Template granularity (whole sentences or fragments): variety against translation cost
- How often it speaks: fatigue

## Shipping bar

What a shipped version does that a first working version leaves out: Voyageur's generated descriptions recombine thousands of words of hand-written sentences and phrases, each written to survive many contexts and tagged with machine-readable data so the game uses it only where it is correct.

Signs of the first-try version, to look for in a render or a run:
- Every line has the same shape with one noun swapped
- Fragments with no tags, so a desert planet gets an ocean sentence
- Doubled articles, wrong plurals or a capital letter mid-sentence

From [Making Interactive Fiction: Using Generative Prose](https://sub-q.com/making-interactive-fiction-using-generative-prose/).

## Targets and checks

Expand every symbol under every condition set and assert no unresolved #names#, no empty output, no depth overflow and no string over the text box's limit. Generate 10,000 quests and assert every target exists and every step is possible in that world state. Simulate an hour of play at the real call rate and report the repeat rate and the share of each sentence shape. Assert the same seed and state give the same text after a save and load. Run pseudolocalization over the templates. Have a person read 100 samples in a row. Runnable recipes: [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Store the grammar as data writers can edit: symbol to a list of templates, each with optional conditions on world facts and a weight. Expand recursively with a seeded generator, a depth limit and variables that are chosen once per scope (speaker, quest, save) and reused. Filter by conditions before picking, keep a short history per symbol to avoid repeats, and give every symbol an unconditional fallback. For quests, expand a structure first (giver's motive, strategy, steps with real targets taken from the world), check that every step can be done now, and only then write text from that structure. Keep each translatable unit a whole sentence with named arguments. Save the seed and chosen variables so a reloaded game shows the same text. Provide a tool that prints 200 samples and any unused or missing symbols.

- **Unity:** The Localization package's Smart Strings format named variables and plurals inside translated strings. Keep the grammar in a JSON TextAsset or ScriptableObject whose entries are localization keys.
- **Unreal:** FText::Format takes named arguments with modifiers for plurals and gender. Keep templates in string tables and the rules in a Data Table or Data Asset; do not concatenate FString fragments for text players read.
- **Godot:** Keep templates as translation keys, pass them through tr() or tr_n() for plurals, then fill them with String.format(). Pick with a seeded RandomNumberGenerator.

## Traps

Picking a fresh name each time it is mentioned. Sentences built from fragments that only work in English, so articles, plurals and gender break in translation: translate whole templates and give translators the variables. Modifiers that write "a hour" or "gooses". Recursion with no base case. Measuring variety by the number of possible strings instead of what a player notices in an hour. The same joke structure coming back with different nouns. Generated text that claims things the game never does, such as a promised reward. Letting players' own words enter a grammar that others will read, without filtering.

## In VR

Long generated lines are tiring to read on a headset. Cap the length, and if lines are voiced, generate only from recorded pieces.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Tracery](https://github.com/galaxykate/tracery) (Kate Compton). The library and its README: the JSON format, saved variables and modifiers, with examples.
- [Tracery: An Author-Focused Generative Text Tool](https://doi.org/10.1007/978-3-319-27036-4_14) (Kate Compton, Ben Kybartas, Michael Mateas, 2015). What a grammar tool for writers needs: portable data, modular lists and authoring by adding.
- [Making Interactive Fiction: Using Generative Prose](https://sub-q.com/making-interactive-fiction-using-generative-prose/) (Bruno Dias, 2018). The work behind Voyageur's generated prose and when generated text is worth it.
- [Bowls of Oatmeal and Text Generation](https://emshort.blog/2016/09/21/bowls-of-oatmeal-and-text-generation/) (Emily Short, 2016). How to make variation matter by tying it to what the player did.
- [A Prototype Quest Generator Based on a Structural Analysis of Quests from Four MMORPGs](https://ianparberry.com/pubs/pcg2011.pdf) (Jonathon Doran, Ian Parberry, 2011). The motives, strategies and actions behind hundreds of real quests, written as a grammar.
- [Practical Procedural Generation for Everyone](https://www.youtube.com/watch?v=WumyfLEa6bU) (Kate Compton, 2017, 11:14, 24:46). Grammars at about 11:14 and the oatmeal problem at about 24:46.
