# L-systems

Also called: Lindenmayer systems, L-system trees, turtle graphics, procedural trees, procedural plants, branching structures, fractal plants, string rewriting, grammar growth, space colonization, SpeedTree, procedural vegetation.

Grow branching shapes by rewriting a string. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/l-systems/

## Symptoms

- trees all look the same or are copy pasted
- branches look hand drawn and not grown
- i need many different plants or trees without modeling each
- the plant generator gets slow at higher iterations
- branches pass through each other

## Use it when

Use it for trees, bushes, ferns, roots, coral, lightning, river networks and fractal ornaments: anything built from branching copies of itself. Do not use it when art direction matters plant by plant, because rules are hard to steer toward a particular silhouette. For hero trees use a tool such as SpeedTree or hand-made models, and keep L-systems for fillers and variety. If branches must fill a given volume, wrap around obstacles or reach for a light, use space colonization instead of fighting the rewriting rules. For mass vegetation, scatter finished meshes, since growing every plant at load time costs too much.

## Not when

Do not use an L-system when you need one specific, art-directed tree or a plant that must match a concept sketch; rules are hard to steer and the artist will fight them. Do not grow plants at runtime for a whole forest either: bake a few dozen variants and instance them. If the branches must fill a canopy shape or avoid walls, switch to space colonization before you add more rules. And if the need is only rotated and scaled copies of a few trees, scattering with random scale and rotation is simpler.

## Targets and checks

Print the string length and segment count after each iteration and check they follow the expected growth (for F -> F[+F]F[-F]F, 5 times more F per round) and stay under your cap, such as 200,000 characters. Assert that brackets balance and the stack is empty at the end. Time one generation plus mesh build and keep it under a frame budget you choose, or move it to load time. Draw the same seed twice and compare vertex hashes (target: identical), then generate 20 seeds and check by screenshot that no two silhouettes match and none self-intersects more than a small amount. Runnable recipes: [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Write expand(axiom, rules, n) that builds a new string by replacing every character in one pass (never edit the string while reading it), and a turtle that reads the result with a stack. Start with axiom F, rule F -> F[+F]F[-F]F, angle 25.7 degrees, 4 iterations, and divide the segment length by 3 at each iteration, because this rule makes the trunk 3 segments long, so the plant keeps its size. Symbols: F draw forward, f move without drawing, + and - turn, [ push position and heading, ] pop. Stop expanding if the string passes 200,000 characters. Add seeded jitter of up to 10 degrees on every turn. Debug view: show iteration, string length and segment count, and a toggle that colors segments by depth.

- **Unity:** No L-system component. Build the string in C#, then turn it into one Mesh (a tube per segment) or a LineRenderer for debugging. The built-in Tree Editor (GameObject > 3D Object > Tree) is hand-edited, not rule-based, and works only with the Built-In Render Pipeline. For a forest, bake one Mesh per species and draw it with GPU instancing. Unity.Mathematics.Random(seed) keeps it repeatable.
- **Unreal:** No L-system node. Generate in C++ with FRandomStream, build a ProceduralMeshComponent or a UStaticMesh at build time, and scatter finished trees with the PCG Framework or Procedural Foliage. SpeedTree assets import directly and bring wind, LODs and billboards that a generated mesh will lack.
- **Godot:** No built-in L-system. For 2D, draw the segments in a Node2D's _draw() or fill a Line2D; for 3D, build an ArrayMesh once and draw many copies with MultiMeshInstance3D. Use RandomNumberGenerator with a fixed seed.

## Traps

Rewriting letters one at a time in the same string, so a letter that was just written is rewritten again in the same round; build a new string. Skipping the stack or letting brackets get out of balance, so a branch never returns to the trunk or the pop crashes; assert that the brackets balance. Letting iterations run away: 5 to the power of 8 is 390,625 segments from a single F, so cap the length and build one mesh once. Using one fixed angle and length everywhere, which looks like a fractal and not a plant; add seeded jitter, taper and leaves at the tips. Drawing every segment as its own object or draw call, instead of merging them into one line batch or mesh. Using Euler angles for the 3D turtle, which drift as turns pile up; keep a heading frame or a quaternion.

## Variants

Ways to grow plants by rules, from simplest to most realistic.

- **Plain L-system** (1968): Rewrite a string with fixed rules, then draw it with a turtle. Cost: Cheap, but the string grows exponentially. Good: Tiny to write; self-similar shapes come out for free. Watch out: Looks rigid; hard to steer toward a given shape.
- **Stochastic and parametric L-systems** (1990): Choose between rules at random, and give letters numbers such as length, width and age. Cost: Slightly more bookkeeping. Good: Each plant differs; taper and growth stages become easy. Watch out: More knobs to tune.
- **Space colonization** (2007): Scatter attractor points where the foliage should be; branches grow toward the nearest ones and the points they reach are removed. Cost: Nearest-point search each step. Good: Fills a target shape and avoids obstacles. Watch out: No built-in self-similarity; needs a spatial grid for speed.
- **Self-organizing tree models** (2009): Buds compete for light and space; strong branches grow and weak ones die. Cost: Heaviest of the four. Good: Most natural shapes, with pruning and bending controls. Watch out: Many parameters and a complex implementation.

## In VR

A tree you walk up to is seen close and in stereo, so tubes need real thickness and enough sides to look round, and flat billboards give the trick away. Bake the plant once into a mesh with LODs and not at runtime.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [The Algorithmic Beauty of Plants](https://algorithmicbotany.org/papers/#abop) (Przemyslaw Prusinkiewicz, Aristid Lindenmayer, 1990). The authors' free copy. Chapter 1 teaches the turtle, brackets, stochastic and parametric rules with pictures of each.
- [Mathematical models for cellular interactions in development I. Filaments with one-sided inputs](https://doi.org/10.1016/0022-5193(68)90079-9) (Aristid Lindenmayer, 1968). The original paper that introduced the rewriting system, for filaments of cells and not yet for drawing plants.
- [Graphical applications of L-systems](https://graphicsinterface.org/proceedings/gi1986/gi1986-44/) (Przemyslaw Prusinkiewicz, 1986). Where the turtle interpretation comes in: how a string becomes lines and branches on the screen.
- [Modeling Trees with a Space Colonization Algorithm](https://diglib.eg.org/items/b5d756ee-0ab3-436e-a5cb-617d50df78fb) (Adam Runions, Brendan Lane, Przemyslaw Prusinkiewicz, 2007). The attractor-point method for trees that fill a shape, with parameters that map to what landscape designers care about.
- [Self-organizing tree models for image synthesis](https://doi.org/10.1145/1531326.1531364) (Wojciech Palubicki et al., 2009). Trees that grow from buds competing for light and space, with controls for pruning and bending. The step beyond pure rewriting.
- [L-System manual](https://paulbourke.net/fractals/lsys/) (Paul Bourke, 1991). A short user manual with many rule sets to copy: snowflakes, ferns, bushes and the numbers (angle, iterations) for each.
- [The Nature of Code, 2nd ed.](https://natureofcode.com/autonomous-agents/) (Daniel Shiffman, 2024, Ch. 8 Fractals (L-systems section)). An approachable code walk-through of an L-system with a turtle, in p5.js you can run in the browser.
- [SpeedTree](https://www.speedtree.com/) (Interactive Data Visualization, 2024). The tool most shipped game trees come from. A useful reference for what production trees need (wind, LODs, billboards) that a rewriting system alone does not give you.
- [Procedural Content Generation in Games, Ch. 5 Grammars and L-systems with applications to vegetation and levels](https://www.pcgbook.com/chapter05.pdf) (Julian Togelius, Noor Shaker, Joris Dormans, 2016). A textbook chapter that puts L-systems next to other grammars, including how they were used for levels.
