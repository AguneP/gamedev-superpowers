# Positive and negative feedback loops

Also called: positive feedback loop, negative feedback loop, snowballing, rubber banding, catch-up mechanic, rich get richer, comeback mechanic.

Why some games snowball and others stay close. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/feedback-loops/

## Symptoms

- matches are decided in the first minutes
- players quit once they fall behind
- leaders complain the game punishes them
- rubber banding feels unfair

## Use it when

Use positive loops to end a game or match (an advantage that compounds toward a finish) and to reward investment. Use negative loops to keep multiplayer races and party games close, and to help a struggling single player. Check both whenever matches feel decided too early or players feel their lead was taken unfairly.

## Do not use it when

Do not add catch-up mechanics to games where players expect pure skill comparison (speedruns, ranked esports) without making them visible and limited.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

List every rule where a player's state changes their future gains or losses, and mark each as positive (rich get richer) or negative (catch-up). Simulate or log the gap between first and last place over time; a gap that keeps growing means positive loops dominate. Tune loop strength so the game closes in a planned time window and the leader can still lose before the end. Make catch-up mechanics visible and limited so skill still decides most outcomes.

- **Unity:** Log per-player resource or position every second to analytics and graph the spread between first and last.
- **Unreal:** Record match state in a replay or with the Analytics plugin and compute the leader-to-last gap after the match.
- **Godot:** Log per-player state from a singleton timer to CSV and graph the gap curves.

## Traps

A positive loop that decides the match in the first few minutes while the game lasts thirty more. A hidden rubber band that players discover and resent. Catch-up so strong that the leader's skill does not matter. Missing that several small loops add up to one strong one.

## Check that it worked

Run many simulated matches with bots of equal and unequal skill. Plot the leader-to-last gap over time and how often the leader at the halfway point wins. Aim for a target such as 'the halfway leader wins 60-75% of matches' and tune loop strength toward it.

## In VR

Same as flat games; physical fatigue can act as a hidden negative loop in long VR matches.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Engineering Emergence: Applied Theory for Game Design (PhD thesis, chapters on Machinations)](https://eprints.illc.uva.nl/id/document/11998) (Joris Dormans, 2012). Dormans' thesis formalizes feedback in game economies, with Machinations diagrams for positive and negative loops and their effects on play.
- [Systemic Feedback in Competitive Games](https://www.gamedeveloper.com/design/systemic-feedback-in-competitive-games) (Fabian Fischer, 2016). Systemic feedback in competitive games: how positive and negative loops change match length, comebacks and the value of skill.
- [Rules of Play: Game Design Fundamentals](https://mitpress.mit.edu/9780262240451/rules-of-play/) (Katie Salen, Eric Zimmerman, 2003, Ch. 18 Games as Cybernetic Systems). Positive and negative feedback loops in games, including LeBlanc's examples.
- [Machinations documentation](https://docs.machinations.io/) (Machinations, 2024). Tool documentation for modelling feedback loops in a running diagram.
