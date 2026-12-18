# Core loop and verbs

Also called: core loop, gameplay loop, verbs, player verbs, skill atom, compulsion loop, loops and arcs, core mechanic.

What the player does again and again, and why it pays off. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/core-loop-and-verbs/

## Symptoms

- playtesters ask what they are supposed to be doing
- the game feels repetitive after ten minutes
- new abilities feel tacked on
- rewards do not change how the player plays

## Use it when

Use it at the start of a project, to decide what the player does every few seconds before building content, and when a game feels repetitive or aimless: check whether the loop completes, whether its reward feeds the next action, and whether the verbs combine. Larger loops (a level, a session, a season) wrap around the core loop and should feed it.

## Do not use it when

Do not add a verb because another game has it; add one when it combines with existing verbs or opens a new kind of challenge.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Write the core loop as a cycle of player verb, challenge, feedback and reward, and measure how often it completes (seconds per loop) in playtests. List every verb and, for each pair of verbs, whether they combine into a new move or route. Cut or merge verbs that do not combine with at least one other. Make every loop step produce visible feedback within 100 ms.

- **Unity:** Instrument loop steps with analytics events (verb used, challenge met, reward granted) and timestamps to measure seconds per loop.
- **Unreal:** Log loop steps with gameplay tags and the Analytics plugin or Insights trace events, so loop timing can be graphed per playtest.
- **Godot:** Emit signals for each loop step and log them with timestamps to a CSV for playtest analysis.

## Traps

Adding verbs that never combine with the others, so each is a separate mini-game. A reward that does not feed back into the loop, such as points that buy nothing. A loop so long that the player forgets why they started it. Designing content before the core loop is fun in a grey box.

## Check that it worked

In playtests, log the time between loop completions and the share of time spent in the core loop versus menus and travel. For each verb, count how many level challenges need it and how many combine it with another verb.

## In VR

In VR the verbs are often physical (grab, throw, duck). Keep loops short and comfortable: avoid verbs that require long arm-raised poses or fast turning.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [The Chemistry Of Game Design](https://www.gamedeveloper.com/design/the-chemistry-of-game-design) (Daniel Cook, 2007). Introduces skill atoms: the loop of action, simulation, feedback and the player's updated model, and how atoms chain into a game.
- [Loops and Arcs](https://lostgarden.com/2012/04/30/loops-and-arcs/) (Daniel Cook, 2012). Cook on loops (repeatable systems the player learns) versus arcs (one-time content such as story), and how games combine them.
- [MDA: A Formal Approach to Game Design and Game Research](https://users.cs.northwestern.edu/~hunicke/MDA.pdf) (Robin Hunicke, Marc LeBlanc, Robert Zubek, 2004). Mechanics, dynamics and aesthetics: verbs and rules are mechanics, and the loop is the dynamic that play produces.
- [A Theory of Fun for Game Design, 2nd ed.](https://www.theoryoffun.com/) (Raph Koster, 2013, Chapters on fun as learning patterns). Why players stay while the loop still has patterns to master, and drift away once it is solved.
