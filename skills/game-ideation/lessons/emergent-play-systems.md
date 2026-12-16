# Systemic toys & emergence

In a scripted puzzle, key A opens door A and every other experiment fails silently. In a systemic game, objects carry shared physical or elemental properties — wood burns, metal conducts, water extinguishes fire and spreads electricity, wind pushes smoke and gliders — so a handful of consistent rules multiply into hundreds of unscripted solutions. Players remember the stories they invented themselves far longer than cutscenes you wrote for them. The art is keeping the rule matrix small and legible enough that players can predict what will happen before they try it.

## When to use it

Immersive sims, roguelikes, sandboxes, action-adventures, survival craft and puzzle games where player creativity and replayability are the heart of the experience.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Define 4–6 reusable world tags/materials (for example Wood, Water, Metal, Fire, Electricity, Wind), write a compact interaction matrix where every pair has a visible, consistent rule, apply those rules uniformly to player tools, enemies and environment props alike, and build puzzles with a goal rather than a single hardcoded solution.

- **Unity:** Tag materials with ScriptableObject descriptors and resolve stimuli through a small central interaction matrix or interface.
- **Unreal:** Use Gameplay Tags (Material.Wood, Stimulus.Fire) with a Data Table or Gameplay Ability System to drive uniform reactions.
- **Godot:** Attach a small MaterialRules Resource or group tags (`flammable`, `conductive`) that react to Area2D/Area3D stimulus events.

## Symptoms

- Puzzles have only one rigid solution
- Players complain props feel decorative
- Every interaction requires bespoke level scripting

## Mistakes to avoid

Special-casing boss rooms so systemic rules suddenly stop working when players try clever tricks. Adding 30 overlapping systems with opaque rules so outcomes feel random instead of learnable. Forgetting visual and audio feedback (smoke, sparks, sizzle) that explains why a chain reaction happened.

## In VR

Players in VR instinctively try touching, burning, throwing and stacking every object they see — consistent systemic physics pay off twice as much in headsets.

## Shipped games

- **The Legend of Zelda: Breath of the Wild**: Nintendo tested core systemic ideas in a 2D NES-style prototype first, then built a compact Chemistry Engine where fire, water, metal and wind obey uniform rules across the entire world. [Breaking Conventions with The Legend of Zelda: Breath of the Wild](https://www.gdcvault.com/play/1024562/Breaking-Conventions-with-The-Legend)
- **Noita**: Simulating every pixel as a physical material (oil, fire, acid, gunpowder, water) turned tiny cellular rules into wild emergent combat, with dirty-rectangle chunking keeping it at 60 fps. [Exploring the Tech and Design of Noita](https://www.gdcvault.com/play/1025695/Exploring-the-Tech-and-Design)
- **Spelunky**: Combining hand-authored room templates with a guaranteed main path and consistent systemic traps gave procedural levels both readability and unforgettable chain-reaction stories. [Spelunky](https://bossfightbooks.com/products/spelunky-by-derek-yu)

## Sources

- [Breaking Conventions with The Legend of Zelda: Breath of the Wild](https://www.gdcvault.com/play/1024562/Breaking-Conventions-with-The-Legend) (Hidemaro Fujibayashi, Satoru Takizawa, Takuhiro Dohta, 2017, Multiplicative gameplay & the Chemistry Engine). Nintendo's walkthrough of 2D prototyping and how a small table of material/element rules powered emergent play.
- [Rules of Play: Game Design Fundamentals](https://mitpress.mit.edu/9780262240451/rules-of-play/) (Katie Salen, Eric Zimmerman, 2003, Chapter 14, Games as Systems of Emergence). Foundational analysis of how simple coupled rules generate rich complexity without scripted bloat.
- [Spelunky](https://bossfightbooks.com/products/spelunky-by-derek-yu) (Derek Yu, 2016, Chapter 4, Systems and Emergence). How interlocking traps, shopkeepers and destructible terrain produce unscripted stories every run.
- [Self-determination theory and the facilitation of intrinsic motivation, social development, and well-being](https://doi.org/10.1037/0003-066x.55.1.68) (Richard M. Ryan, Edward L. Deci, 2000, Autonomy and competence). Psychological grounding for why player-invented solutions create deeper motivation than linear triggers.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/emergent-play-systems
