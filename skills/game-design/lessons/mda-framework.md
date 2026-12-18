# The MDA framework

Also called: MDA, mechanics dynamics aesthetics, Hunicke LeBlanc Zubek, eight kinds of fun, aesthetics of play, DDE framework.

You write rules; players feel what happens when they play. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/mda-framework/

## Symptoms

- design notes say 'make it more fun' with no concrete change
- a rule change made the game feel worse in an unexpected way
- the team argues about feelings without data

## Use it when

Use it when a design discussion mixes up rules and feelings ("make it more tense" versus "make the enemy faster"), and when a change to the rules produced an unexpected feeling. It is a vocabulary and a debugging order, not a formula.

## Do not use it when

Do not use MDA as a checklist to justify a design after the fact; use it to decide what to measure before playtesting.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

For each design goal, write the target aesthetic (the feeling), the dynamic that would produce it (a measurable behavior over time, such as distance to the threat or resource level), and the mechanics that drive that dynamic. Instrument the dynamic and graph it per playtest session. Change one mechanic at a time and compare the dynamic graphs before judging the aesthetic.

- **Unity:** Log dynamics (distances, resource counts, time between events) with a small telemetry script and graph them per session.
- **Unreal:** Record dynamics with Unreal Insights custom trace channels or the Analytics plugin.
- **Godot:** Log dynamics from a singleton every second to CSV and graph them after a playtest.

## Traps

Writing goals as feelings with no measurable dynamic, so nobody can tell if a change worked. Changing several mechanics at once. Assuming a feeling from the rules on paper instead of watching play. Treating the eight aesthetics in the paper as a complete list.

## Check that it worked

For each goal, show a graph of the target dynamic from at least three playtests before and after the mechanic change, and the players' own words about how it felt.

## In VR

Physical effort and comfort are part of the aesthetics in VR: the same mechanics feel very different when the player must stand and move.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [MDA: A Formal Approach to Game Design and Game Research](https://users.cs.northwestern.edu/~hunicke/MDA.pdf) (Robin Hunicke, Marc LeBlanc, Robert Zubek, 2004). The original six-page paper: mechanics, dynamics, aesthetics, the eight kinds of fun and worked examples.
- [The Chemistry Of Game Design](https://www.gamedeveloper.com/design/the-chemistry-of-game-design) (Daniel Cook, 2007). Skill atoms give a concrete way to model dynamics as loops the player learns.
- [Rules of Play: Game Design Fundamentals](https://mitpress.mit.edu/9780262240451/rules-of-play/) (Katie Salen, Eric Zimmerman, 2003, Unit 2 Rules and Unit 3 Play (emergence, systems)). How simple formal rules produce complex play, the foundation for reading dynamics.
- [The Art of Game Design: A Book of Lenses, 3rd ed.](https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses-Third-Edition/Schell/p/book/9781138632059) (Jesse Schell, 2019, Lens chapters on experience and the elemental tetrad). A designer's toolkit for turning a target experience into mechanics, story, aesthetics and technology.
