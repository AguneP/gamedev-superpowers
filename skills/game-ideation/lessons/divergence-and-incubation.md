# Divergence, convergence & incubation

Also called: brainstorming, divergent thinking, convergent thinking, incubation, creative block, take a walk, ideation phases, diverge then converge, creative process, defer judgment, scratch scene for experiments.

Trying to invent new ideas and critique them in the same sentence is like driving with one foot on the gas and the other on the brake. Strong creative work splits the process into distinct phases: diverge first (generate volume rapidly, defer judgment, explore weird dead ends), incubate (step away from the screen for a walk, shower or overnight break so remote associations surface), and then converge ruthlessly with clear criteria. Judging idea #1 right away traps you on the first decent local hill while far better designs sit one valley over.

**Read first** [Give your ideas some legs: The positive effect of walking on creative thinking](https://doi.org/10.1037/a0036577) by Marily Oppezzo, Daniel L. Schwartz. Controlled evidence that walking measurably boosts divergent idea generation by ~60%.

## When to use it

Whenever a creative session stalls on a mediocre first draft, during design reviews that turn prematurely negative, or when solving a gnarly level-design or narrative knot.

## When not to use it

This is a process for creative blocks, not for implementation work. Don't run a long ideation session when the person asked for a specific feature or a bug fix; give 2-3 quick options and move on. An agent cannot incubate, so when a real break is needed hand the decision back to the human instead of faking it in one sitting.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Run ideation in three timed blocks: 20 minutes of pure divergence (target 15+ sketches or mechanics with zero criticism allowed), a mandatory incubation break away from the desk (a 15-minute walk or overnight sleep), and a 20-minute convergence pass that scores candidates against your constraints and picks two to prototype.

- **Unity:** Keep an `Experiments/` folder or separate prototype branch where rough scenes live without breaking the main vertical slice.
- **Unreal:** Use lightweight scratch levels for divergent mechanic spikes before promoting winners into the main project plugin.
- **Godot:** Spin up isolated scene files in a `sandbox/` directory so divergent ideas never tangle with production autoloads.

## Symptoms

- Brainstorms die on the first critique
- Staring at the same stuck design doc for hours
- Every prototype looks like a small tweak of the first idea

## Mistakes to avoid

Opening a brainstorm by debating feasibility and edge cases on idea #1. Staring at a broken design doc for six straight hours hoping brute force will unlock a fresh angle. Never converging — endlessly collecting moodboards and ideas without committing to a prototype.

## Check that it worked

Keep a log of the three blocks with timestamps: 20 minutes of divergence with at least 15 ideas and an empty score column, a break of at least 15 minutes (a gap in the log), then 20 minutes of convergence. The convergence table must score every idea against the written constraints and end with exactly two picks to prototype. If divergence produced fewer than 15 ideas or a pick was made before the break, redo that block.

## In VR

Stepping out of the headset for short breaks prevents both visual fatigue and design tunnel vision.

## Sources

- [Give your ideas some legs: The positive effect of walking on creative thinking](https://doi.org/10.1037/a0036577) (Marily Oppezzo, Daniel L. Schwartz, 2014, Experiments 1–4). Controlled evidence that walking measurably boosts divergent idea generation by ~60%.
- [The Art of Game Design: A Book of Lenses, 3rd ed.](https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses-Third-Edition/Schell/p/book/9781138632059) (Jesse Schell, 2019, Chapter 7, Brainstorming Tips (Defer Judgement & Incubate)). Practical habits for separating wild idea generation from analytical filtering.
- [Game Design Workshop: A Playcentric Approach to Creating Innovative Games, 4th ed.](https://www.gamedesignworkshop.com/) (Tracy Fullerton, 2018, Chapter 6, Conceptualization). Structured divergent brainstorming, mind-mapping and selection workflows for game teams.
- [Designing Games: A Guide to Engineering Experiences](https://tynansylvester.com/book/) (Tynan Sylvester, 2013, Chapter 14, Motivation and Creative Stamina). Managing creative energy, avoiding burnout and letting tough design problems simmer.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/divergence-and-incubation

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
