# GameDev Superpowers — Game development references

Built 2026-12-16.


## Origins of video games


### The first video games (1952–1962)

*Games began as physics simulations on laboratory equipment*

**Spec:** Integrate the ball every step: v += g·dt, v −= k·|v|·v·dt for drag, p += v·dt. Bounce on the ground by flipping vertical velocity and multiplying by a restitution below 1. Draw into a buffer that fades a little each frame to imitate phosphor persistence. Compare a continuous update (many small steps) with 15 Hz sampling.


**Symptoms:** 

**References**

- ★ [The First Video Game?](https://www.bnl.gov/about/history/firstvideo.php) — Brookhaven National Laboratory,  — *How Did He Do It?*. Describes the analog computer, the gravity-and-drag trajectory and the 36 Hz display switching.
- [Spacewar!](https://www.computerhistory.org/pdp-1/spacewar/) — Computer History Museum,  — *Whole page*. Who wrote Spacewar!, when, and how much computation it needed on the PDP-1.

**Engines**

- Unity: Rigidbody2D applies gravity (Gravity Scale) and Linear Damping in FixedUpdate at Time.fixedDeltaTime.
- Unreal: Projectile Movement Component: Projectile Gravity Scale, Bounciness and Friction.
- Godot: RigidBody2D: gravity_scale and linear_damp. Custom trajectories go in _physics_process(delta).

**VR:** Thrown objects in VR use the same integration. Keep the physics step fixed so arcs match at 72, 90 and 120 Hz.


### Arcades and hardwired games (1971–1978)

*No CPU and no software. The rules were built from logic chips.*

**Spec:** Split the paddle into N equal segments. On contact, compute the hit offset from the paddle's center, convert it to a segment index, and map that index to an outgoing angle between −60° and +60°. Keep the ball's speed constant. Compare with a mirror reflection, where the angle never changes.


**Symptoms:** Rallies repeat the same bounce; Player can't aim the ball

**References**

- ★ [Pong — World Video Game Hall of Fame](https://www.museumofplay.org/games/pong/) — The Strong National Museum of Play, 2015 — *Whole page*. Pong's origin at Atari, Allan Alcorn's prototype and the earlier Magnavox Odyssey.
- [Timeline of Computer History: 1972](https://www.computerhistory.org/timeline/1972/) — Computer History Museum,  — *1972 entries*. Dates for the Odyssey and Pong in the wider computing timeline.
- [Game Feel: A Game Designer's Guide to Virtual Sensation](https://www.routledge.com/Game-Feel-A-Game-Designers-Guide-to-Virtual-Sensation/Swink/p/book/9780123743282) — Steve Swink, 2008 — *Chapter 10, Game Feel in Asteroids & Classic Arcade Controls*. Shows how simple mechanical input-to-angle curves created lasting skill expression on early hardware.

**Engines**

- Unity: In OnCollisionEnter2D, take (contact.point.y − paddle.position.y) / halfHeight and set Rigidbody2D.linearVelocity from the mapped angle.
- Unreal: In OnComponentHit, compare Hit.ImpactPoint with the paddle's location and set the projectile velocity.
- Godot: KinematicCollision2D.get_position() relative to the paddle gives the offset; rotate the velocity by the mapped angle.

**VR:** Contact-point steering also applies to VR paddles and bats. Use the controller's velocity as well as the hit point.


### Racing the beam (1977)

*With no frame buffer, the program drew the picture one scanline at a time*

**Spec:** Model a scanline as 76 CPU cycles, about 22.7 in horizontal blank and 53.3 while 160 pixels are drawn. Given W cycles of work per line, the kernel can rewrite graphics every ceil(W / 76) lines. Draw an 8-pixel-wide sprite from a per-line bitmap and show how vertical resolution drops as W grows.


**Symptoms:** Screen tearing; Horizontal line where two frames meet

**References**

- ★ [Stella Programmer's Guide](https://atarihq.com/danb/files/stella.pdf) — Steve Wright, 1979 — *Section 3: TV protocol and synchronization*. The original developer manual: 228 color clocks and 76 CPU cycles per scanline, and the registers written each line.
- [Racing the Beam: The Atari Video Computer System](https://mitpress.mit.edu/9780262012577/racing-the-beam/) — Nick Montfort, Ian Bogost, 2009 — *Chapter 2, Combat*. How the Atari VCS hardware constraints shaped every game that ran on it.

**Engines**

- Unity: QualitySettings.vSyncCount = 1 waits for vertical blank before presenting a frame.
- Unreal: r.VSync 1, or enable VSync in Game User Settings, to present during vertical blank.
- Godot: Project Settings > Display > Window > V-Sync Mode (Enabled, Adaptive or Mailbox).

**VR:** Headset compositors time frames to the panel's scan-out. Late frames are reprojected instead of shown torn.


### Tiles and sprites (1980s)

*Store the level as tile numbers, and let the video chip draw moving objects on top*

**Spec:** Store the background as a 2D array of tile indices into a tile set, and draw by looking up each cell. For sprites, walk each scanline, take the first 8 sprites in priority order that cover it and skip the rest. Rotate the starting index each frame to spread the dropout across sprites.


**Symptoms:** Sprites flicker when many share a row; Sprites vanish on crowded lines

**References**

- ★ [NES Architecture: A Practical Analysis](https://www.copetti.org/writings/consoles/nes/) — Rodrigo Copetti, 2019 — *Graphics: tiles, background layer and sprites*. Memory sizes, nametables, tiles and the sprite limits explained with diagrams.
- [PPU sprite evaluation](https://www.nesdev.org/wiki/PPU_sprite_evaluation) — NESdev Wiki,  — *Whole page*. Exactly how the video chip picks the first 8 sprites on each scanline and sets the overflow flag.

**Engines**

- Unity: Tilemap with a Tile Palette; TilemapRenderer in Chunk mode batches tiles.
- Unreal: Paper 2D Tile Set and Tile Map assets.
- Godot: TileMapLayer with a TileSet (Godot 4.3+).

**VR:** Flat tilemaps can be used as floors or wall panels in VR; there is no sprite limit to emulate.


### Raycasting: 3D from a 2D map (1992)

*One ray per screen column turned a flat grid into a 3D view*

**Spec:** For each screen column x, build a ray direction dir + plane × (2x / width − 1). Step through the grid with DDA until the ray enters a wall cell. Compute the perpendicular distance and draw a strip of height screenHeight / distance. Shade walls hit on the x side differently from walls hit on the y side.


**Symptoms:** Walls bend outward at the screen edges; Fisheye walls

**References**

- ★ [Raycasting](https://lodev.org/cgtutor/raycasting.html) — Lode Vandevenne, 2004 — *The basic idea; DDA; perpendicular distance*. The standard tutorial: camera plane, DDA stepping and the fisheye correction, with code.
- [Game Engine Black Book: Wolfenstein 3D, 2nd ed.](https://fabiensanglard.net/gebbwolf3d/) — Fabien Sanglard, 2018 — *The software chapter, on the renderer*. How id Software made raycasting fast on a 386 with fixed-point math.
- [Game Engine Black Book: DOOM](https://fabiensanglard.net/gebbdoom/) — Fabien Sanglard, 2018 — *Chapter 3, Moving from Raycasting to BSP*. Explains exactly which limits of 2D grid raycasting led id Software to invent DOOM's sector/BSP renderer.

**Engines**

- Unity: Write the DDA loop in C# into a Texture2D (SetPixels32 + Apply) or in a full-screen shader. Physics.Raycast is for gameplay queries.
- Unreal: Prototype in a post-process material, or fill a UTexture2D on the CPU. LineTraceByChannel is for gameplay queries.
- Godot: Fill an Image each frame and upload it with ImageTexture.update(), or write the loop in a canvas_item shader.

**VR:** Column raycasting cannot look up or down correctly, so it breaks in a headset. VR needs a true perspective view per eye.


### From bytes to gigabytes

*Console memory grew about 134 million times between 1977 and 2020*

**Spec:** Plot each platform's main memory and CPU clock against its release year on a logarithmic axis. Convert memory into a familiar budget, such as how many 64×64 RGBA8 textures fit. Note that clock speed alone ignores cores, caches and instructions per cycle.


**Symptoms:** 

**References**

- ★ [Architecture of Consoles](https://www.copetti.org/writings/consoles/) — Rodrigo Copetti,  — *Choose a console; see CPU and memory sections*. Detailed, sourced hardware write-ups for each console generation.
- [PlayStation Architecture: A Practical Analysis](https://www.copetti.org/writings/consoles/playstation/) — Rodrigo Copetti, 2020 — *CPU; memory*. The 33.87 MHz R3000A, 2 MB of main RAM and the move to hardware polygons.
- [Game Engine Architecture, 3rd ed.](https://www.gameenginebook.com/) — Jason Gregory (Naughty Dog), 2018 — *Chapter 3, Fundamentals of Software Engineering & Hardware Architecture*. Connects console CPU caches, SIMD, memory hierarchy and GPU evolution to modern engine design.

**Engines**

- Unity: The Memory Profiler package captures snapshots on target hardware.
- Unreal: memreport -full and Memory Insights in Unreal Insights.
- Godot: Debugger > Monitors (memory) and the Video RAM tab.

**VR:** Standalone headsets share mobile-class memory between both eyes' render targets, so budgets are tight.


## Creative craft & ideation


### Creative constraints

*Tight limits spark original mechanics*

**Spec:** Pick 2–3 hard constraints before opening the engine (for example: max 2 inputs, 4 colors, 1 core verb, 10-second loop, 1 screen), write them at the top of the project brief, refuse any feature that breaks a constraint during the prototype week, and test at least three distinct mechanics inside that same box before loosening a single limit.


**Symptoms:** Blank-page paralysis; Scope explodes before a prototype exists; Pitch doc keeps growing without playable code

**References**

- ★ [Challenges for Game Designers](https://books.google.com/books?isbn=9781584505808) — Brenda Brathwaite, Ian Schreiber, 2008 — *Chapter 2, Atomization & Chapter 3, Constraints*. Concrete constraint exercises used to train game designers out of blank-page paralysis.
- [Creativity and Innovation Under Constraints: A Cross-Disciplinary Integrative Review](https://doi.org/10.1177/0149206318805832) — Oguz A. Acar, Murat Tarakci, Daan van Knippenberg, 2019 — *Synthesis & inverted-U framework*. Empirical evidence across 145 studies explaining why bounded constraints boost originality.
- [Racing the Beam: The Atari Video Computer System](https://mitpress.mit.edu/9780262012577/racing-the-beam/) — Nick Montfort, Ian Bogost, 2009 — *Chapters 2–4*. Shows how extreme Atari 2600 hardware limits gave birth to foundational game genres.
- [The Art of Game Design: A Book of Lenses, 3rd ed.](https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses-Third-Edition/Schell/p/book/9781138632059) — Jesse Schell, 2019 — *Chapter 6, The Designer Creates an Experience (Brainstorming & Constraints)*. Practical lenses for using tight boundaries to sharpen a game's core experience.

**Engines**

- Unity: Start a throwaway scene using ProBuilder primitives and a single InputAction asset; avoid importing art packs during prototype week.
- Unreal: Use a blank Blueprint level with Modeling Mode primitives and Enhanced Input restricted to 1–2 actions.
- Godot: Create a minimal scene with CSGBox3D or ColorRect nodes and map only the constrained actions in InputMap.

**VR:** VR constraints are especially productive: restricting locomotion to a single room-scale space or one hand gesture avoids motion sickness and clarifies interaction.

**Why it works (brain):** A cross-disciplinary review of 145 empirical studies found that moderate, well-defined input and process constraints systematically increase creative output by preventing option overload and steering search away from obvious clichés. *Caveat: Constraints help up to a point: Acar et al. note an inverted-U curve where extreme resource starvation stifles experimentation.* — [Creativity and Innovation Under Constraints: A Cross-Disciplinary Integrative Review](https://doi.org/10.1177/0149206318805832), Oguz A. Acar, Murat Tarakci, Daan van Knippenberg, 2019


### Rapid graybox prototyping

*Find the fun before polishing the art*

**Spec:** Timebox every new mechanic prototype to 1–3 days using untextured primitives, zero menus, and hot-reloadable tuning values; define one falsifiable fun question beforehand; playtest with 2–3 people who did not build it; and either cut it or iterate on the core loop before commissioning a single final art asset.


**Symptoms:** Weeks of art spent on a dull core loop; Team refuses to cut an unfun feature; First playtest happens right before milestone

**References**

- ★ [Game Design Workshop: A Playcentric Approach to Creating Innovative Games, 4th ed.](https://www.gamedesignworkshop.com/) — Tracy Fullerton, 2018 — *Chapters 7 & 8, Prototyping & Digital Prototyping*. Step-by-step workflow for paper and graybox prototypes focused on testing one core question fast.
- [Designing Games: A Guide to Engineering Experiences](https://tynansylvester.com/book/) — Tynan Sylvester, 2013 — *Part IV, Process (Iteration & Elegance)*. Tynan Sylvester on testing rough builds early and throwing away prototypes without regret.
- [Spelunky](https://bossfightbooks.com/products/spelunky-by-derek-yu) — Derek Yu, 2016 — *Chapters 1–3, Prototyping & Core Loop*. Derek Yu's candid account of iterating Spelunky from ugly rough builds to a timeless loop.
- [The psychology of sunk cost](https://doi.org/10.1016/0749-5978(85)90049-4) — Hal R. Arkes, Catherine Blumer, 1985 — *Experiments 1–3*. Explains the cognitive bias that makes polished assets emotionally impossible to discard.

**Engines**

- Unity: Block out levels with ProBuilder and drive tuning numbers from ScriptableObjects so values edit live in Play Mode.
- Unreal: Prototype rules rapidly in Blueprints with Modeling Mode grayboxes and Data Assets before moving hot loops to C++.
- Godot: Block out rooms with CSG nodes and expose `@export` variables or Custom Resources for live tuning.

**VR:** Graybox directly inside the headset from day one — flat-screen scale, reach and sightlines rarely translate accurately to VR.

**Why it works (brain):** People reliably stick with failing plans once they have invested time, money or effort into them — the sunk-cost fallacy. Cheap, ugly grayboxes lower that psychological investment so designers can abandon weak ideas honestly. *Caveat: Arkes and Blumer studied financial and consumer choices rather than game studios, though the mechanism maps directly onto attachment to polished assets.* — [The psychology of sunk cost](https://doi.org/10.1016/0749-5978(85)90049-4), Hal R. Arkes, Catherine Blumer, 1985


### Combinatorial ideation & remixes

*New genres come from colliding two familiar verbs*

**Spec:** Build a 3-column remix matrix (Core Verb × Genre Space × Rule Twist), generate at least 20 raw pairings without filtering, score each for familiarity (can a player grasp it in 10 seconds?) and twist depth (does the twist change strategy every minute?), and pick the top two to graybox.


**Symptoms:** Game feels like a generic clone; Pitch has too many unrelated twists; Two genres feel stapled together instead of unified

**References**

- ★ [Atypical Combinations and Scientific Impact](https://doi.org/10.1126/science.1240474) — Brian Uzzi, Satyam Mukherjee, Michael Stringer, Ben Jones, 2013 — *Results: Conventionality and Novelty*. Empirical proof across 17.9M works that breakthroughs mix strong conventional grounding with one atypical pairing.
- [The Art of Game Design: A Book of Lenses, 3rd ed.](https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses-Third-Edition/Schell/p/book/9781138632059) — Jesse Schell, 2019 — *Chapter 7, The Game Begins With an Idea*. Structured ideation techniques for generating, remixing and filtering original game concepts.
- [Challenges for Game Designers](https://books.google.com/books?isbn=9781584505808) — Brenda Brathwaite, Ian Schreiber, 2008 — *Chapters 4–6, Mechanics & Mashups*. Exercises for colliding familiar game genres and inverting core assumptions.
- [A Theory of Fun for Game Design, 2nd ed.](https://www.theoryoffun.com/) — Raph Koster, 2013 — *Chapters 3–5, What Games Are & Pattern Learning*. Explains why players need recognizable patterns before a novel twist feels rewarding rather than confusing.

**Engines**

- Unity: Keep core verbs modular as small MonoBehaviour or ScriptableObject strategies so you can swap twists in minutes.
- Unreal: Compose prototype mechanics from small Actor Components so colliding two verbs takes wiring, not rewriting.
- Godot: Pack each verb as a reusable child Node scene so you can recombine mechanics across prototype rooms.

**VR:** Strong VR remixes pair a classic physical verb (bowling, archery, climbing) with one surreal twist (time moves only when you move, gravity flips).

**Why it works (brain):** An analysis of 17.9 million research papers found that the highest-impact breakthroughs combine overwhelmingly conventional foundations with a targeted injection of atypical cross-domain pairings — novel enough to surprise, grounded enough to build on. *Caveat: Uzzi et al. measured citation impact in scientific publishing rather than video game sales; the familiarity-plus-surprise balance is a structural parallel.* — [Atypical Combinations and Scientific Impact](https://doi.org/10.1126/science.1240474), Brian Uzzi, Satyam Mukherjee, Michael Stringer, Ben Jones, 2013


### Systemic toys & emergence

*Simple overlapping rules create stories you never scripted*

**Spec:** Define 4–6 reusable world tags/materials (for example Wood, Water, Metal, Fire, Electricity, Wind), write a compact interaction matrix where every pair has a visible, consistent rule, apply those rules uniformly to player tools, enemies and environment props alike, and build puzzles with a goal rather than a single hardcoded solution.


**Symptoms:** Puzzles have only one rigid solution; Players complain props feel decorative; Every interaction requires bespoke level scripting

**References**

- ★ [Breaking Conventions with The Legend of Zelda: Breath of the Wild](https://www.gdcvault.com/play/1024562/Breaking-Conventions-with-The-Legend) — Hidemaro Fujibayashi, Satoru Takizawa, Takuhiro Dohta, 2017 — *Multiplicative gameplay & the Chemistry Engine*. Nintendo's walkthrough of 2D prototyping and how a small table of material/element rules powered emergent play.
- [Rules of Play: Game Design Fundamentals](https://mitpress.mit.edu/9780262240451/rules-of-play/) — Katie Salen, Eric Zimmerman, 2003 — *Chapter 14, Games as Systems of Emergence*. Foundational analysis of how simple coupled rules generate rich complexity without scripted bloat.
- [Spelunky](https://bossfightbooks.com/products/spelunky-by-derek-yu) — Derek Yu, 2016 — *Chapter 4, Systems and Emergence*. How interlocking traps, shopkeepers and destructible terrain produce unscripted stories every run.
- [Self-determination theory and the facilitation of intrinsic motivation, social development, and well-being](https://doi.org/10.1037/0003-066x.55.1.68) — Richard M. Ryan, Edward L. Deci, 2000 — *Autonomy and competence*. Psychological grounding for why player-invented solutions create deeper motivation than linear triggers.

**Engines**

- Unity: Tag materials with ScriptableObject descriptors and resolve stimuli through a small central interaction matrix or interface.
- Unreal: Use Gameplay Tags (Material.Wood, Stimulus.Fire) with a Data Table or Gameplay Ability System to drive uniform reactions.
- Godot: Attach a small MaterialRules Resource or group tags (`flammable`, `conductive`) that react to Area2D/Area3D stimulus events.

**VR:** Players in VR instinctively try touching, burning, throwing and stacking every object they see — consistent systemic physics pay off twice as much in headsets.

**Why it works (brain):** Self-Determination Theory identifies autonomy and competence as core drivers of intrinsic motivation. Systemic play lets players form their own hypotheses and test them freely, turning a puzzle solution into personal agency rather than obedience. — [Self-determination theory and the facilitation of intrinsic motivation, social development, and well-being](https://doi.org/10.1037/0003-066x.55.1.68), Richard M. Ryan, Edward L. Deci, 2000


### Divergence, convergence & incubation

*Separate generating from judging — and take walks*

**Spec:** Run ideation in three timed blocks: 20 minutes of pure divergence (target 15+ sketches or mechanics with zero criticism allowed), a mandatory incubation break away from the desk (a 15-minute walk or overnight sleep), and a 20-minute convergence pass that scores candidates against your constraints and picks two to prototype.


**Symptoms:** Brainstorms die on the first critique; Staring at the same stuck design doc for hours; Every prototype looks like a small tweak of the first idea

**References**

- ★ [Give your ideas some legs: The positive effect of walking on creative thinking](https://doi.org/10.1037/a0036577) — Marily Oppezzo, Daniel L. Schwartz, 2014 — *Experiments 1–4*. Controlled evidence that walking measurably boosts divergent idea generation by ~60%.
- [The Art of Game Design: A Book of Lenses, 3rd ed.](https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses-Third-Edition/Schell/p/book/9781138632059) — Jesse Schell, 2019 — *Chapter 7, Brainstorming Tips (Defer Judgement & Incubate)*. Practical habits for separating wild idea generation from analytical filtering.
- [Game Design Workshop: A Playcentric Approach to Creating Innovative Games, 4th ed.](https://www.gamedesignworkshop.com/) — Tracy Fullerton, 2018 — *Chapter 6, Conceptualization*. Structured divergent brainstorming, mind-mapping and selection workflows for game teams.
- [Designing Games: A Guide to Engineering Experiences](https://tynansylvester.com/book/) — Tynan Sylvester, 2013 — *Chapter 14, Motivation and Creative Stamina*. Managing creative energy, avoiding burnout and letting tough design problems simmer.

**Engines**

- Unity: Keep an `Experiments/` folder or separate prototype branch where rough scenes live without breaking the main vertical slice.
- Unreal: Use lightweight scratch levels for divergent mechanic spikes before promoting winners into the main project plugin.
- Godot: Spin up isolated scene files in a `sandbox/` directory so divergent ideas never tangle with production autoloads.

**VR:** Stepping out of the headset for short breaks prevents both visual fatigue and design tunnel vision.

**Why it works (brain):** Controlled experiments found that walking — indoors or outdoors — boosted divergent creative output by roughly 60% compared with sitting, and the boost carried over briefly even after participants sat back down. *Caveat: Oppezzo and Schwartz showed walking helped divergent brainstorming specifically, not focused single-answer analytical tasks — match the activity to the phase.* — [Give your ideas some legs: The positive effect of walking on creative thinking](https://doi.org/10.1037/a0036577), Marily Oppezzo, Daniel L. Schwartz, 2014


### Playtesting & killing your darlings

*Watch players silently, fix the problem not their solution*

**Spec:** Run 15-minute silent playtests every week with people who have not seen the build; ban the designer from giving hints unless a blocker stops the test; record confusion timestamps and heatmaps; separate observed symptoms from player-suggested fixes; and cut any feature that fails to serve the core loop after two targeted revisions.


**Symptoms:** Designer has to explain controls during tests; Testers get stuck in a room that seemed obvious; Beloved side feature slows down the whole game

**References**

- ★ [Game Design Workshop: A Playcentric Approach to Creating Innovative Games, 4th ed.](https://www.gamedesignworkshop.com/) — Tracy Fullerton, 2018 — *Chapter 9, Playtesting*. The definitive guide to recruiting testers, observing silently and turning raw notes into fixes.
- [The Design of Everyday Things, Revised ed.](https://en.wikipedia.org/wiki/The_Design_of_Everyday_Things) — Don Norman, 2013 — *Chapters 1 & 2, Affordances, Signifiers & Conceptual Models*. Explains why players misread rooms and buttons when the designer's mental model isn't visible in the world.
- [The Art of Game Design: A Book of Lenses, 3rd ed.](https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses-Third-Edition/Schell/p/book/9781138632059) — Jesse Schell, 2019 — *Chapter 27, Playtesting (The Lens of Playtesting)*. Why you never defend your game during a test and how to diagnose the root cause behind player feedback.
- [The Curse of Knowledge in Economic Settings: An Experimental Analysis](https://doi.org/10.1086/261651) — Colin Camerer, George Loewenstein, Martin Weber, 1989 — *Main findings*. Empirical demonstration of why creators cannot accurately simulate a first-time player's confusion.

**Engines**

- Unity: Log timestamped player positions and deaths to a CSV or JSON file during playtests so you can draw friction heatmaps in the Scene view.
- Unreal: Use Gameplay Debugger, Visual Logger or lightweight telemetry actors to record where playtesters stall and die.
- Godot: Write a tiny autoload that appends player position every 0.5 s during test sessions and plots stuck clusters on an overlay.

**VR:** Record the mirrored desktop feed plus microphone audio so you capture exactly where testers look and hesitate without tapping them on the shoulder.

**Why it works (brain):** In classic experiments on the "curse of knowledge", better-informed participants could not ignore what they already knew when predicting how uninformed newcomers would behave — even when paid to guess accurately. *Caveat: Camerer et al. studied market-forecasting tasks rather than level design, but the cognitive bias — inability to un-know what you know — is the exact reason silent playtesting works.* — [The Curse of Knowledge in Economic Settings: An Experimental Analysis](https://doi.org/10.1086/261651), Colin Camerer, George Loewenstein, Martin Weber, 1989


## Game design


### Teaching through level design

*Introduce, practise, twist, test*

**Spec:** Build each mechanic's first appearance as introduce (no fail state, ~30 s), develop (2-3 uses with mild risk), twist (combine with one earlier mechanic or change the context), conclude (a short test with a checkpoint just before); bring it back in later levels at increasing gaps, keep any text prompt to a single verb + button shown only after the player hesitates for ~5 s, and track first-attempt success per step in playtests.


**Symptoms:** players forget a mechanic two levels later; tutorial completion is high but later deaths cluster on that mechanic; players skip tutorial text; playtesters solve a puzzle by accident and cannot repeat it; the first real use of a mechanic causes a wall of deaths

**References**

- ★ [The Structure of Fun: Learning from Super Mario 3D Land's Director](https://www.gamedeveloper.com/design/the-structure-of-fun-learning-from-i-super-mario-3d-land-i-s-director) — Christian Nutt (interview with Koichi Hayashida), 2012. Hayashida describes building stages like a four-panel kishōtenketsu comic: introduce, develop, twist, conclude.
- [Super Mario 3D World's 4 Step Level Design](https://www.youtube.com/watch?v=dBmIkEvEBtA) — Mark Brown (Game Maker's Toolkit), 2015. Ten-minute walkthrough of introduce → develop → twist → conclude in real levels.
- [Test-Enhanced Learning](https://doi.org/10.1111/j.1467-9280.2006.01693.x) — Henry L. Roediger III, Jeffrey D. Karpicke, 2006. Retrieval practice beat restudying on tests 2 days and 1 week later, even though restudying felt more effective.
- [Distributed practice in verbal recall tasks: A review and quantitative synthesis](https://doi.org/10.1037/0033-2909.132.3.354) — Nicholas J. Cepeda, Harold Pashler, Edward Vul, John T. Wixted, Doug Rohrer, 2006. Meta-analysis of the spacing effect: spaced practice beats massed practice for retention.
- [Valve's Design Process for Creating Half-Life 2](https://cdn.fastly.steamstatic.com/apps/valve/2006/GDC2006_HL2DesignProcess.pdf) — David Speyrer, Brian Jacobson, 2006. How Valve playtested and iterated HL2's levels, including introducing a mechanic safely before testing the player on it.
- [Integrating Narrative and Design: A Portal Post-Mortem](https://cdn.fastly.steamstatic.com/apps/valve/2008/GDC2008_PortalPostMortem.pdf) — Kim Swift, Erik Wolpaw, 2008. Portal's makers on weekly playtesting, teaching one portal idea per test chamber, and fitting the story around the puzzles.
- [The Cabal: Valve's Design Process For Creating Half-Life](https://www.gamedeveloper.com/design/the-cabal-valve-s-design-process-for-creating-i-half-life-i-) — Ken Birdwell, 1999. How small cross-discipline 'cabal' groups designed Half-Life's chapters and kept iterating them through playtests.

**Engines**

- Unity: Tag each segment with a mechanic ID and step; log attempts and successes with Analytics custom events; ProBuilder for fast graybox iteration.
- Unreal: Data Layers or level instances per segment for quick reordering; log step outcomes via the Analytics plugin; graybox with Modeling Tools.
- Godot: One scene per segment instanced into a level; an autoload logs per-step attempts; CSG nodes for grayboxing.

**VR:** Players must learn the body movements themselves (reaching, throwing, climbing) as well as the rules, so the introduce step needs more time and real physical safety, and diegetic demonstrations work better than floating text.

**Why it works (brain):** Retrieval beats re-exposure. Students who recalled a text from memory retained much more after 2 days and 1 week than students who re-read it the same number of times, even though re-reading felt more effective. Using a mechanic again after a gap is the game version of that test. — [Test-Enhanced Learning](https://doi.org/10.1111/j.1467-9280.2006.01693.x), Henry L. Roediger III, Jeffrey D. Karpicke, 2006


### Telegraphing attacks

*Show it coming, then make it hurt*

**Spec:** Give every damaging attack an anticipation phase of at least 400 ms (250 ms for fast jabs on hard difficulty, 600+ ms for big hits and off-screen attackers) with a held key pose, one pre-attentive cue (a color flash, a sound sting or a ground decal) that starts on the first anticipation frame, and a damage window that begins only after it; drive the timings from data per attack, and scale anticipation by difficulty rather than enemy damage alone.


**Symptoms:** players say they got hit by nothing; deaths cluster on one enemy type; players mash dodge constantly instead of reacting; hard mode feels unfair rather than hard; players cannot tell which enemy is about to attack

**References**

- ★ [Principles of traditional animation applied to 3D computer animation](https://doi.org/10.1145/37402.37407) — John Lasseter, 1987. Anticipation, staging, squash-and-stretch and timing, explained for 3D; anticipation is the animator's word for a telegraph.
- [A feature-integration theory of attention](https://doi.org/10.1016/0010-0285(80)90005-5) — Anne M. Treisman, Garry Gelade, 1980. Single features (color, motion, orientation) pop out in parallel; combinations need serial attention. This is why a tell should differ in one strong feature.
- [Factors influencing the latency of simple reaction time](https://doi.org/10.3389/fnhum.2015.00131) — David L. Woods, John M. Wyma, E. William Yund, Timothy J. Herron, Bruce Reed, 2015. Calibrated reaction-time test on 1,469 adults: mean visual simple RT of 213 ms after correcting for hardware delay, slower with age.
- [Attention and Visual Memory in Visualization and Computer Graphics](https://doi.org/10.1109/TVCG.2011.127) — Christopher G. Healey, James T. Enns, 2012. Survey of pre-attentive features and change blindness, with practical rules for what the eye notices in a busy scene.
- [Game AI Pro: Collected Wisdom of Game AI Professionals](http://www.gameaipro.com/) — Steve Rabin (ed.), 2013 — *Ch. 28 Beyond the Kung-Fu Circle: A Flexible System for Managing NPC Attacks*. Limiting how many enemies attack at once so each attack can be read and answered.

**Engines**

- Unity: Put anticipation/active/recovery phases in Animation Events or Timeline signal tracks; drive hitbox enable from the same events so retiming the clip keeps them in sync.
- Unreal: Anim Notify States for the anticipation and active windows; Gameplay Cues for the flash and sound; Gameplay Ability System tags to limit simultaneous attackers.
- Godot: AnimationPlayer method-call and property tracks toggle the hitbox and tell effects on exact frames; an attack-token autoload limits concurrent attackers.

**VR:** Attacks can come from any direction and the player's body is the hitbox, so add spatial audio tells and peripheral cues for attacks outside the view, and give longer wind-ups because physical dodges are slower than a button.

**Why it works (brain):** Even the simplest visual reaction (press a button when a light appears) averages about 213 ms in healthy adults once hardware delay is removed, and it slows with age. Choosing between dodge directions adds more time. A tell shorter than about 250 ms is therefore close to unreactable for most people. — [Factors influencing the latency of simple reaction time](https://doi.org/10.3389/fnhum.2015.00131), David L. Woods, John M. Wyma, E. William Yund, Timothy J. Herron, Bruce Reed, 2015


### Feedback latency

*Under 100 ms it feels like you did it*

**Spec:** Budget input-to-photon latency below ~50 ms for action games and ~100 ms for everything else (≤20 ms motion-to-photon in VR), poll input as late as possible in the frame, cap the render queue to one frame in flight, start a local audio/visual response on the same frame as the input even when the authoritative result comes later, and measure the full chain with a 240 fps camera or a hardware latency tester at every milestone.


**Symptoms:** controls feel floaty or heavy; players press buttons twice; rhythm inputs feel off on TVs; online shooting feels unresponsive; the game feels worse at the same frame rate after an engine update

**References**

- ★ [Response Time Limits](https://www.nngroup.com/articles/response-times-3-important-limits/) — Jakob Nielsen, 1993. The 0.1 s / 1 s / 10 s limits: instant, flow of thought kept, attention kept.
- [The Psychology of Human-Computer Interaction](https://doi.org/10.1201/9780203736166) — Stuart K. Card, Thomas P. Moran, Allen Newell, 1983. The Model Human Processor: perceptual cycle ~100 ms (50-200), cognitive ~70 ms, motor ~70 ms. Source of the '100 ms feels instant' rule.
- [Latency and player actions in online games](https://doi.org/10.1145/1167838.1167860) — Mark Claypool, Kajal Claypool, 2006. Latency tolerance by game action type: precise, fast actions (shooting) tolerate far less delay than strategy commands.
- [How fast is fast enough?](https://doi.org/10.1145/2470654.2481317) — Ricardo Jota, Albert Ng, Paul Dietz, Daniel Wigdor, 2013. Performance in touch dragging drops as latency rises, worse for small and distant targets; perception differs by task phase.
- [Designing for low-latency direct-touch input](https://doi.org/10.1145/2380116.2380174) — Albert Ng, Julian Lepinski, Daniel Wigdor, Steven Sanders, Paul Dietz, 2012. A ~1 ms touch prototype used to show that people notice dragging latency far below the usual 50-100 ms of shipped devices.
- [Voluntary action and conscious awareness](https://doi.org/10.1038/nn827) — Patrick Haggard, Sam Clark, Jeri Kalogeras, 2002. Intentional binding: a voluntary action and its effect are perceived as closer together in time than they really are.
- [Reflex SDK](https://developer.nvidia.com/performance-rendering-tools/reflex) — NVIDIA, 2020. Low Latency mode syncs CPU and GPU for just-in-time rendering so the frame queue does not add delay; Frame Warp re-samples the mouse late. Also has tools to measure click-to-photon latency.

**Engines**

- Unity: Measure with the Input System's input timestamps plus a camera; reduce queue with QualitySettings.maxQueuedFrames; enable low-latency modes (NVIDIA Reflex plugin) where available.
- Unreal: Use stat unit/Insights for frame stages, r.OneFrameThreadLag and the Reflex/Anti-Lag plugins to cut queueing; trigger Gameplay Cues locally for instant feedback.
- Godot: Disable V-Sync or use mailbox mode for testing, set display/window/vsync and rendering max_frames_in_flight-style options per backend; play feedback in _input rather than waiting for physics.

**VR:** Head motion must update within ~20 ms or the world swims and makes people sick; hand feedback (haptics on contact) also needs to be immediate, so trigger it locally on collision rather than after game logic resolves.

**Why it works (brain):** People perceive a voluntary action and its sensory effect as closer together in time than they really are (intentional binding), but only when the action is their own. Fast, reliable feedback strengthens that bond between press and result. *Caveat: How large a delay still binds depends on the task and the person; the common '100 ms' rule comes from Card, Moran & Newell's perceptual cycle (50-200 ms), not from a single sharp threshold.* — [Voluntary action and conscious awareness](https://doi.org/10.1038/nn827), Patrick Haggard, Sam Clark, Jeri Kalogeras, 2002


### Hick's law and choices

*Every extra option costs decision time*

**Spec:** Keep time-pressured choices (combat wheels, quick menus) to 4-8 options in stable positions, order other menus by frequency of use with the default focused, group long lists into chunks of 3-5 under clear headings, and move rarely used settings behind an 'Advanced' level; introduce new abilities one at a time and measure time-to-first-action in playtests.


**Symptoms:** new players stall on the main menu; players never discover advanced options; the ability wheel is ignored in combat; playtesters ask what to do after a long tutorial; dialogue timers expire before players read the choices

**References**

- ★ [Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/) — Jakob Nielsen, 2006. Defer advanced or rare options to a second level; how to pick what goes on the first screen.
- [On the rate of gain of information](https://doi.org/10.1080/17470215208416600) — W. E. Hick, 1952. Choice reaction time rises with the log of the number of equally likely options.
- [Stimulus information as a determinant of reaction time](https://doi.org/10.1037/h0056940) — Ray Hyman, 1953. Shows the slope is in bits of information: frequent options are chosen faster than rare ones, not just fewer options.
- [The magical number 4 in short-term memory: A reconsideration of mental storage capacity](https://doi.org/10.1017/S0140525X01003922) — Nelson Cowan, 2001. Working memory holds about 3-5 chunks, not 7±2.
- [The magical number seven, plus or minus two: Some limits on our capacity for processing information](https://doi.org/10.1037/h0043158) — George A. Miller, 1956. The classic paper on chunking and channel capacity; read Cowan 2001 for the revised number.
- [Hick's Law](https://lawsofux.com/hicks-law/) — Jon Yablonski, 2020. One-page summary with UI examples of reducing and chunking choices.

**Engines**

- Unity: UI Toolkit with foldouts/tabs for progressive disclosure; record menu-open-to-select times with Analytics custom events to find slow screens.
- Unreal: CommonUI activatable widgets and tab lists for layered menus; telemetry via the Analytics plugin on menu selections.
- Godot: TabContainer/FoldableContainer for disclosure, focus_neighbor settings to give a stable default focus; log selection times to a CSV during playtests.

**VR:** Reading text in a headset is slower and menus float in space, so keep choices fewer and larger, place them in a fixed comfortable arc, and prefer physical selection (reaching, grabbing) over long lists.

**Why it works (brain):** Working memory holds about 3-5 meaningful chunks at once, not the 7±2 of popular lore. A list longer than that cannot be compared in the head and has to be rescanned, which is why chunking options into small labeled groups speeds choice. — [The magical number 4 in short-term memory: A reconsideration of mental storage capacity](https://doi.org/10.1017/S0140525X01003922), Nelson Cowan, 2001


### Fitts's law and aim assist

*Big, close targets are fast; small, far ones are slow*

**Spec:** Size interactive UI targets to at least 9 mm physical / 44 pt on touch and 2° of visual angle on TV/VR, place the most-used actions nearest the default cursor or thumb position, and for controller aiming apply aim friction (reduce look sensitivity to ~40-60% inside a cone of 1.5× target angular radius) plus mild magnetism only on the current target, tuned per input device and scaled down for mouse.


**Symptoms:** players overshoot menu items with the stick; misclicks on small UI buttons; controller players cannot hit distant enemies; aim assist feels like the game is playing itself; mouse players complain about aim assist

**References**

- ★ [Fitts' Law as a Research and Design Tool in Human-Computer Interaction](https://doi.org/10.1207/s15327051hci0701_3) — I. Scott MacKenzie, 1992. The Shannon formulation MT = a + b·log2(D/W + 1) used in HCI today, with worked examples for pointing devices.
- [The information capacity of the human motor system in controlling the amplitude of movement](https://doi.org/10.1037/h0055392) — Paul M. Fitts, 1954. The original experiments: movement time grows with the log of distance over target width.
- [Towards a standard for pointing device evaluation, perspectives on 27 years of Fitts' law research in HCI](https://doi.org/10.1016/j.ijhcs.2004.09.001) — R. William Soukoreff, I. Scott MacKenzie, 2004. How to measure throughput properly (effective width, ISO 9241-9) if you want to compare input devices or aim settings.
- [The effectiveness (or lack thereof) of aim-assist techniques in first-person shooter games](https://doi.org/10.1145/2556288.2557308) — Rodrigo Vicencio-Moreira, Regan L. Mandryk, Carl Gutwin, Scott Bateman, 2014. Compares target gravity, sticky targets, bullet magnetism and others: which ones help weak players without being obvious.
- [Signal-dependent noise determines motor planning](https://doi.org/10.1038/29528) — Christopher M. Harris, Daniel M. Wolpert, 1998. Motor noise grows with the size of the command, which predicts smooth velocity profiles and Fitts' speed-accuracy trade-off.

**Engines**

- Unity: UI Toolkit/uGUI: enlarge hit areas with padding or a transparent Image raycast target; for aim assist, adjust the Input System processor or Cinemachine input gain near targets.
- Unreal: UMG buttons with padding and minimum desired size; aim assist by scaling look input in the PlayerController's input processing when a target is inside a cone.
- Godot: Control nodes with custom_minimum_size and larger focus/click rects; scale look input in _unhandled_input based on angle to the nearest target.

**VR:** Pointing with a hand ray amplifies hand jitter with distance, so targets must be measured in visual angle, not pixels; keep UI within arm's reach and use direct touch for small items.

**Why it works (brain):** Motor commands carry noise that grows with the size of the command, so fast, large movements land less precisely. Planning movements to minimize end-point variance predicts both the smooth bell-shaped velocity of reaches and Fitts's speed-accuracy trade-off. — [Signal-dependent noise determines motor planning](https://doi.org/10.1038/29528), Christopher M. Harris, Daniel M. Wolpert, 1998


### Flow and difficulty curves

*Hard enough to need you, easy enough to win*

**Spec:** Shape each level as a sawtooth curve (ramp for 60-120 s, peak, ~20 s recovery), keep a rolling skill estimate from the last 5-10 encounters (deaths, damage taken per minute, retries), let DDA move only a few hidden knobs (health-pickup rate, enemy accuracy, spawn delay) by at most ±15% from the designed value at checkpoints rather than mid-fight, log every adjustment, and always ship explicit difficulty modes alongside it.


**Symptoms:** new players quit in the first level; experienced players are bored for hours; difficulty spikes at one boss; players notice the game going easy on them; players die on purpose to get an easier fight

**References**

- ★ [Flow in games (and everything else)](https://doi.org/10.1145/1232743.1232769) — Jenova Chen, 2007. Short, readable take on the flow channel and on letting players choose their own difficulty through play (flOw).
- [The case for dynamic difficulty adjustment in games](https://doi.org/10.1145/1178477.1178573) — Robin Hunicke, 2005. The Hamlet system: watching player state (health, misses) and quietly adjusting supply and enemies, plus the design risks of doing it visibly.
- [GameFlow](https://doi.org/10.1145/1077246.1077253) — Penelope Sweetser, Peta Wyeth, 2005. Turns Csikszentmihalyi's flow conditions into a checklist of game criteria: challenge, skill, control, clear goals, feedback.
- [The Designer's Notebook: Difficulty Modes and Dynamic Difficulty Adjustment](https://www.gamedeveloper.com/design/the-designer-s-notebook-difficulty-modes-and-dynamic-difficulty-adjustment) — Ernest Adams, 2008. A designer's view of difficulty modes versus automatic adjustment, and when DDA feels like cheating.
- [Neural correlates of experimentally induced flow experiences](https://doi.org/10.1016/j.neuroimage.2013.08.019) — Martin Ulrich, Johannes Keller, Klaus Hoenig, Christiane Waller, Georg Grön, 2014. fMRI study comparing flow with boredom and overload; difficulty was adjusted continuously to each subject's skill.
- [Integrating Narrative and Design: A Portal Post-Mortem](https://cdn.fastly.steamstatic.com/apps/valve/2008/GDC2008_PortalPostMortem.pdf) — Kim Swift, Erik Wolpaw, 2008. Portal's makers on weekly playtesting, teaching one portal idea per test chamber, and fitting the story around the puzzles.
- [Best Of GDC: The Secrets Of Portal's Huge Success](https://www.gamedeveloper.com/game-platforms/best-of-gdc-the-secrets-of-i-portal-i-s-huge-success) — Mathew Kumar, 2008. A write-up of the Portal GDC 2008 postmortem, useful if you want the main points without the slides.
- [The Art of Game Design: A Book of Lenses, 3rd ed.](https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses-Third-Edition/Schell/p/book/9781138632059) — Jesse Schell, 2019 — *Ch. 17 Experiences Can Be Judged by Their Interest Curves*. Sketching tension over a session to spot flat stretches and missing peaks.
- [Game AI Pro: Collected Wisdom of Game AI Professionals](http://www.gameaipro.com/) — Steve Rabin (ed.), 2013 — *Ch. 42 A Rubber-Banding System for Gameplay and Race Management*. Adjusting opponents to keep races close without the player noticing.

**Engines**

- Unity: Keep curves in AnimationCurve fields on a ScriptableObject; log encounters with Unity Gameplay Services Analytics custom events to see where players die.
- Unreal: Store difficulty curves as Curve Float/CurveTable assets and knobs as GameplayAbility attributes; log with the Analytics plugin or Insights trace events.
- Godot: Curve resources for the designed ramp, an autoload DifficultyDirector holding the skill estimate, and a CSV/JSON log written to user:// for playtests.

**VR:** Physical effort and fatigue join the difficulty curve: arm stamina, standing time and motion comfort limit how long a peak can last, so recovery stretches need to be longer and actually restful.

**Why it works (brain):** In an fMRI study, arithmetic difficulty was adjusted continuously to each person's skill. Compared with boredom and overload, that flow condition raised activity in the left inferior frontal gyrus and putamen and lowered it in the medial prefrontal cortex and amygdala, consistent with high focus, less self-reflection and less worry. *Caveat: Flow neuroimaging relies on small samples (27 here) and lab tasks; it supports the challenge-skill balance idea but does not give game-specific numbers.* — [Neural correlates of experimentally induced flow experiences](https://doi.org/10.1016/j.neuroimage.2013.08.019), Martin Ulrich, Johannes Keller, Klaus Hoenig, Christiane Waller, Georg Grön, 2014


### Risk and reward

*The bigger the gamble, the better it should pay*

**Spec:** Make the risky option's expected value at least ~1.5-2× the safe option's to overcome loss aversion, show the stake and the payoff explicitly before commitment, let players bank partial progress (checkpoints, cash-out), compute near misses from real outcomes only (never inflate their frequency), and log how often each option is chosen to check both are viable.


**Symptoms:** players always pick the safe option; the optional challenge room is never entered; one strategy dominates every run; players quit after one big loss; players feel cheated by near misses

**References**

- ★ [Prospect Theory: An Analysis of Decision under Risk](https://doi.org/10.2307/1914185) — Daniel Kahneman, Amos Tversky, 1979. Losses loom larger than equal gains, and people treat sure things and small probabilities in predictably odd ways.
- [Gambling near-misses enhance motivation to gamble and recruit win-related brain circuitry](https://doi.org/10.1016/j.neuron.2008.12.031) — Luke Clark, Andrew J. Lawrence, Frances Astley-Jones, Nicola Gray, 2009. Near-misses felt worse than full misses yet increased the wish to play, and activated win-related striatum and insula.
- [The Neural Basis of Loss Aversion in Decision-Making Under Risk](https://doi.org/10.1126/science.1134239) — Sabrina M. Tom, Craig R. Fox, Christopher Trepel, Russell A. Poldrack, 2007. fMRI of 50/50 gambles: the same reward areas ramp up with potential gains and down, more steeply, with potential losses.
- [The psychology of the near miss](https://doi.org/10.1007/BF01019932) — R. L. Reid, 1986. Early account of why near misses sustain play, and how machines were designed to produce them.
- [The Loss of Loss Aversion: Will It Loom Larger Than Its Gain?](https://doi.org/10.1002/jcpy.1047) — David Gal, Derek D. Rucker, 2018. A critical review arguing loss aversion is less general than usually claimed.
- [The Art of Game Design: A Book of Lenses, 3rd ed.](https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses-Third-Edition/Schell/p/book/9781138632059) — Jesse Schell, 2019 — *Ch. 14 Game Mechanics Must Be in Balance*. Balance types such as meaningful choices, skill vs. chance, and reward vs. punishment.

**Engines**

- Unity: Expose reward and risk values on ScriptableObjects so designers can tune them; log choices and outcomes with Analytics custom events.
- Unreal: Reward tables in DataTables or CurveTables; log choices with the Analytics plugin and review in Insights or an external dashboard.
- Godot: Exported Resource fields for stakes and payoffs; log choices and outcomes to a CSV in user:// for balance review.

**VR:** Physical risk feels stronger in VR (heights, enemies at arm's length), so perceived danger is higher than the numbers suggest; keep real comfort risks (sudden falls, forced motion) out of the gamble.

**Why it works (brain):** In a slot-machine task, near-misses were rated less pleasant than full misses yet increased the wish to keep playing. They activated the striatum and insula, the same regions that responded to real wins, but only when players controlled the gamble. *Caveat: The size and generality of loss aversion is debated (Gal & Rucker 2018), so playtest the actual choice rates rather than relying on a fixed 2:1 rule.* — [Gambling near-misses enhance motivation to gamble and recruit win-related brain circuitry](https://doi.org/10.1016/j.neuron.2008.12.031), Luke Clark, Andrew J. Lawrence, Frances Astley-Jones, Nicola Gray, 2009


### Reward schedules and drops

*When rewards arrive shapes how people play*

**Spec:** Give each drop table a base chance p and a pity rule: after each miss add p·0.5 to the chance (capped at 1) and guarantee the drop after ceil(2.5/p) misses, reset on a hit; key the RNG per player and table so it cannot be rerolled by reloading, show progress toward the guarantee in the UI, and never sell randomized rewards for real money without published odds.


**Symptoms:** players stop after getting the rare item and never return; forum threads about 200-kill dry streaks; players save-scum chests; engagement spikes only right before a guaranteed reward; complaints that drops feel rigged

**References**

- ★ [Schedules of reinforcement](https://doi.org/10.1037/10627-000) — C. B. Ferster, B. F. Skinner, 1957. The original catalog of fixed/variable ratio and interval schedules and the response patterns each one produces.
- [A neural substrate of prediction and reward](https://doi.org/10.1126/science.275.5306.1593) — Wolfram Schultz, Peter Dayan, P. Read Montague, 1997. Dopamine neurons fire to unexpected rewards, shift to the cue once a reward is predicted, and dip when a predicted reward is missing.
- [What is the role of dopamine in reward: hedonic impact, reward learning, or incentive salience?](https://doi.org/10.1016/S0165-0173(98)00019-8) — Kent C. Berridge, Terry E. Robinson, 1998. Argues dopamine signals 'wanting' (incentive salience) rather than pleasure: the useful correction to 'dopamine hit' talk.
- [Video game loot boxes are linked to problem gambling: Results of a large-scale survey](https://doi.org/10.1371/journal.pone.0206767) — David Zendle, Paul Cairns, 2018. Survey of 7,422 gamers: loot-box spending correlated with problem-gambling severity. Read before shipping paid random rewards.
- [Video game loot boxes are psychologically akin to gambling](https://doi.org/10.1038/s41562-018-0360-1) — Aaron Drummond, James D. Sauer, 2018. Checks loot boxes in 22 games against the psychological criteria for gambling.
- [The Art of Game Design: A Book of Lenses, 3rd ed.](https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses-Third-Edition/Schell/p/book/9781138632059) — Jesse Schell, 2019 — *Ch. 12 The Player's Mind Is Driven by the Player's Motivation; Ch. 14 Game Mechanics Must Be in Balance*. Intrinsic vs. extrinsic motivation and how rewards should be paced.

**Engines**

- Unity: Drop tables as ScriptableObjects; System.Random or Unity.Mathematics.Random seeded per player and table; persist pity counters with your save system.
- Unreal: Loot tables in DataTables (row = item, weight); FRandomStream seeded per table; pity counters on the PlayerState or SaveGame object.
- Godot: Drop tables as Resources with exported weights; RandomNumberGenerator with a stored seed/state per table; counters saved in ConfigFile or a save Resource.

**VR:** Rewards in VR are physical: picking up and inspecting a drop takes seconds and arm movement, so fewer, more tangible rewards with strong haptic and audio confirmation work better than showers of small pickups.

**Why it works (brain):** Midbrain dopamine neurons fire to an unexpected reward. Once a cue predicts the reward, they fire to the cue instead, and they dip below baseline when a predicted reward fails to arrive. Uncertain rewards therefore keep producing prediction errors where fully predictable ones stop doing so. *Caveat: Dopamine signals prediction error and 'wanting' (incentive salience), not pleasure itself (Berridge & Robinson 1998). Popular 'dopamine hit' claims about games oversimplify it.* — [A neural substrate of prediction and reward](https://doi.org/10.1126/science.275.5306.1593), Wolfram Schultz, Peter Dayan, P. Read Montague, 1997


## Game feel


### Acceleration and friction

*Speed that builds up and fades out*

**Spec:** Define movement by top speed, time to reach it and time to stop, then compute the rates from those. Each frame, step the velocity toward the requested speed by rate times dt. Start with 0.15 s to full speed and 0.1 s to stop, double the rate when the input opposes the velocity, and use about half of it in the air.


**Symptoms:** movement feels icy; movement feels robotic or too twitchy; turning around is sluggish

**References**

- ★ [Game Feel: A Game Designer's Guide to Virtual Sensation](https://www.routledge.com/Game-Feel-A-Game-Designers-Guide-to-Virtual-Sensation/Swink/p/book/9780123743282) — Steve Swink, 2008 — *Case study: Super Mario Brothers (measured acceleration, friction, air control)*. A frame-measured breakdown of how a classic controller's acceleration and deceleration create its feel.
- [Sonic Physics Guide](https://info.sonicretro.org/Sonic_Physics_Guide) — Sonic Retro community, 2024. Exact acceleration, deceleration, friction and air values of the Genesis games, including the 'braking is stronger than friction' rule.
- [Math for Game Programmers: Building a Better Jump](https://gdcvault.com/play/1023148/Math-for-Game-Programmers-Building) — Kyle Pittman, 2016. Expressing motion parameters in designer-friendly units (time to peak, distance) instead of raw accelerations.
- [Platformer Toolkit](https://gmtk.itch.io/platformer-toolkit) — Mark Brown (Game Maker's Toolkit), 2022. Sliders for acceleration, deceleration and turn speed to feel each one.

**Engines**

- Unity: Vector3.MoveTowards(velocity, input * maxSpeed, accel * dt) with separate accel/decel/turn rates.
- Unreal: CharacterMovementComponent: MaxAcceleration, BrakingDecelerationWalking, GroundFriction, bUseSeparateBrakingFriction, BrakingFriction, AirControl.
- Godot: velocity.x = move_toward(velocity.x, dir * max_speed, accel * delta).

**VR:** In VR artificial locomotion the advice flips: visible acceleration causes vection sickness. Comfort guidance favors constant-speed movement with near-instant start and stop, plus snap turning. Keep acceleration for objects, not for the player's viewpoint.


### Easing

*Movement that speeds up and slows down*

**Spec:** Compute progress as elapsed time over duration, clamped to 0 to 1. Pass it through a curve, then blend from the stored start to the stored end. Use ease-out for things that appear, because they react at once, and ease-in for things that leave. Keep interface moves between 0.15 and 0.3 s.


**Symptoms:** UI motion feels mechanical; tweens start or stop abruptly; overshoot looks wrong

**References**

- ★ [Motion, Tweening, and Easing (Ch. 7 of Programming Macromedia Flash MX)](http://robertpenner.com/easing/penner_chapter7_tweening.pdf) — Robert Penner, 2002. The original definitions of the easing equations every tween library still copies.
- [Easing Functions Cheat Sheet](https://easings.net/) — Andrey Sitnik, Ivan Solovev, 2024. Visual reference of each curve with formulas; useful to agree on a curve name with designers.
- [The Illusion of Life: Disney Animation](https://en.wikipedia.org/wiki/The_Illusion_of_Life) — Frank Thomas, Ollie Johnston, 1981 — *Principle 6: Slow In and Slow Out*. Why eased motion reads as natural: the animation principle easing implements.
- [The Beauty of Bézier Curves](https://www.youtube.com/watch?v=aVwxzDHniEw) — Freya Holmér, 2021. How custom curves (like CSS cubic-bezier or AnimationCurve) are built, for when the stock easings aren't enough.
- [Animating in C++: Curves and Easing Functions](https://tomlooman.com/unreal-engine-animation-cpp-curves-and-easing-functions/) — Tom Looman, 2025. Builds a small animation subsystem driven by curve assets or by math easing functions (FMath::InterpEaseInOut, EEasingFunc), and covers FRuntimeFloatCurve for curves edited inline.

**Engines**

- Unity: AnimationCurve.Evaluate(t) for designer-authored curves; DOTween/LitMotion for tween libraries; Mathf.SmoothStep for a quick ease-in-out.
- Unreal: FMath::InterpEaseInOut / InterpExpoOut; Curve assets in Timelines; UMG animations have curve editors.
- Godot: Tween with set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT); ease() for a one-liner.

**VR:** Ease UI panels and objects freely, but never ease or tween the player's camera position. Fade to black instead of moving the view for transitions.

**Why it works (brain):** Human reaching movements follow a smooth bell-shaped velocity profile that minimizes jerk. Ease-in-out curves resemble natural motion, while linear motion with instant starts and stops looks mechanical. — [The coordination of arm movements: an experimentally confirmed mathematical model](https://doi.org/10.1523/JNEUROSCI.05-07-01688.1985), Tamar Flash, Neville Hogan, 1985


### Coyote time

*A grace period after you leave the ledge*

**Spec:** Keep a timer that resets while the player is grounded and counts up in the air. Accept a jump press while it reads less than 0.12 s. Expire the timer the moment a jump starts, so one ledge never grants two jumps.


**Symptoms:** players say 'I pressed jump!' at ledges; jumps at the end of platforms get eaten

**References**

- ★ [Celeste & Forgiveness](https://maddymakesgames.com/articles/celeste_and_forgiveness/index.html) — Maddy Thorson, 2020. A shipped game's list of forgiveness mechanics (coyote time, jump buffering, corner correction, halved gravity at the apex) with the reasoning behind each.
- [Math for Game Programmers: Building a Better Jump](https://gdcvault.com/play/1023148/Math-for-Game-Programmers-Building) — Kyle Pittman (Minor Key Games), 2016. Derives jump velocity and gravity from designer terms (height, distance to peak), the clean way to set up the jump that coyote time extends.
- [Platformer Toolkit](https://gmtk.itch.io/platformer-toolkit) — Mark Brown (Game Maker's Toolkit), 2022. Playable sandbox: toggle coyote time and jump buffer and feel the difference immediately. Good for convincing designers.

**Engines**

- Unity: Track `lastGroundedTime` from CharacterController.isGrounded (or your ground probe). Note isGrounded only updates after Move().
- Unreal: ACharacter has no coyote time built in. Override CanJumpInternal_Implementation() to also allow a jump while time since leaving the floor (or in MOVE_Falling without having jumped) is under the window.
- Godot: In _physics_process: if is_on_floor() reset the timer; allow jump while timer > 0.

**VR:** Only applies to artificial-locomotion jumping. Jumping in VR is a comfort risk on its own; if you have it, coyote time reduces surprise falls.

**Why it works (brain):** Simple visual reaction time averages about 213 ms in healthy adults once hardware delay is removed. A jump press can therefore arrive several frames after the feet have left the ledge, and a 100-150 ms grace window covers that lag. — [Factors influencing the latency of simple reaction time](https://doi.org/10.3389/fnhum.2015.00131), David L. Woods, John M. Wyma, E. William Yund, Timothy J. Herron, Bruce Reed, 2015


### Input buffering

*Remember a press that came slightly early*

**Spec:** On a press, store the action and the time. Each frame, if the action is allowed and the press is less than 0.1 s old, perform it and clear the buffer. Keep one slot per action, or only the latest press for combat. Clear everything when the player is hurt, dies or opens a menu.


**Symptoms:** inputs pressed slightly early are ignored; combos drop; game feels unresponsive while landing or recovering

**References**

- ★ [Celeste & Forgiveness](https://maddymakesgames.com/articles/celeste_and_forgiveness/index.html) — Maddy Thorson, 2020. Jump buffering explained alongside coyote time, from a game where both were tuned frame by frame.
- [SF Seminar, Hour 9: The Basics of Attacking — Attack Composition](https://web.archive.org/web/20250315143813/https://game.capcom.com/cfn/sfv/column/131432?lang=en) — Capcom (Shadaloo C.R.I.), 2019. Fighting-game view of startup/active/recovery frames, the timeline that input buffers are designed around.
- [Game Feel: A Game Designer's Guide to Virtual Sensation](https://www.routledge.com/Game-Feel-A-Game-Designers-Guide-to-Virtual-Sensation/Swink/p/book/9780123743282) — Steve Swink, 2008 — *Input metrics and Response metrics chapters*. Why perceived responsiveness depends on accepting input slightly outside the 'correct' moment.

**Engines**

- Unity: Input System: record `Time.time` in the action's performed callback; consume in Update/FixedUpdate if `Time.time - pressedAt < buffer`.
- Unreal: Enhanced Input has no buffer; store the timestamp in the Triggered handler. For attacks, open a 'buffer window' with an AnimNotifyState and queue the next action.
- Godot: In _unhandled_input or Input.is_action_just_pressed, store Time.get_ticks_msec() and consume on landing.

**VR:** Buttons buffer the same way. For gesture inputs (swing, throw, grab), buffer the INTENT: e.g. a grab pressed just before the hand reaches an item should still grab it when it arrives within ~0.1–0.2 s.

**Why it works (brain):** When tapping along with a beat, people's taps land before the beat on average, by tens of milliseconds (the negative mean asynchrony). Timed inputs tend to arrive early, which is what an input buffer forgives. — [Sensorimotor synchronization: A review of the tapping literature](https://doi.org/10.3758/BF03206433), Bruno H. Repp, 2005


### Camera deadzone

*Let the player move before the camera does*

**Spec:** Give the camera a rectangle 25% as wide as the view. Each frame, measure how far the player is past each edge and move the camera by that amount. Then add look-ahead, smoothing and level limits in that order. Use a taller zone for a platformer, so ordinary jumps do not move the view.


**Symptoms:** camera jitters with every small movement; player can't see ahead in the direction of travel

**References**

- ★ [Scroll Back: The Theory and Practice of Cameras in Side-Scrollers](https://www.gamedeveloper.com/design/scroll-back-the-theory-and-practice-of-cameras-in-side-scrollers) — Itay Keren, 2015. Taxonomy of 2D camera techniques (camera window, position snapping, platform snapping, lerp smoothing, look-ahead) with GIFs from dozens of games. The written version of the GDC 2015 talk.
- [Math for Game Programmers: Juicing Your Cameras With Math](https://gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing) — Squirrel Eiserloh, 2016. Smoothing, framing and multi-target cameras that build on a deadzone.
- [Real-Time Cameras](https://www.sciencedirect.com/book/9780123116345/real-time-cameras) — Mark Haigh-Hutchinson, 2009. The only full book on game cameras (3D and 2D): dead zones, damping, collision, look-at.

**Engines**

- Unity: Cinemachine Position Composer (CM3) / Framing Transposer (CM2): Dead Zone and Soft Zone width/height.
- Unreal: No 2D deadzone built in; implement in the PlayerCameraManager or camera actor. SpringArm has CameraLagSpeed for smoothing.
- Godot: Camera2D drag margins: drag_horizontal_enabled, drag_left_margin, drag_right_margin, etc.

**VR:** The head drives the camera in VR, so a deadzone does not apply to it. It is still useful for third-person VR cameras and for recentring world-locked UI only after the head has turned past a threshold.

**Why it works (brain):** Large-field visual motion, especially in peripheral vision, quickly produces an illusion of self-motion (vection). A camera that follows every small movement keeps the whole field moving, while a deadzone keeps the background still during small adjustments. — [Differential effects of central versus peripheral vision on egocentric and exocentric motion perception](https://doi.org/10.1007/BF00234474), Thomas Brandt, Johannes Dichgans, Ellen Koenig, 1973


### Hit stop

*A short freeze that lets a hit land*

**Spec:** When a hit connects, hold both fighters for 50 to 120 ms, longer for heavier attacks. Store the remaining pause on each character and count it down with real time. Keep reading input and buffering it during the pause. Leave particles, audio, camera and UI running, and let the target tremble by a pixel or two.


**Symptoms:** hits feel weightless; players can't tell whether an attack connected; combat feels floaty

**References**

- ★ [Masahiro Sakurai on Creating Games — Hitstop (and the follow-up on hit stop techniques)](https://www.youtube.com/@sora_sakurai_en) — Masahiro Sakurai, 2022. The Smash Bros. director explains why the freeze exists, how its length scales with damage, and the extra tricks layered on it (target shake, smear frames).
- [Juice It or Lose It](https://www.youtube.com/watch?v=Fy0aCDmgnxg) — Martin Jonasson, Petri Purho, 2012. Live demo adding hit pause, shake and particles one by one to a Breakout clone, so you see each effect's contribution.
- [Secrets of Game Feel and Juice](https://www.youtube.com/watch?v=216_5nu4aVQ) — Mark Brown (Game Maker's Toolkit), 2015. Short, well-chosen examples of freeze frames and related feedback in shipped games.
- [Game Feel: A Game Designer's Guide to Virtual Sensation](https://www.routledge.com/Game-Feel-A-Game-Designers-Guide-to-Virtual-Sensation/Swink/p/book/9780123743282) — Steve Swink, 2008 — *Polish metrics chapter (effects that sell impacts)*. Frames hit stop as 'polish' that changes perceived physicality without changing the simulation.

**Engines**

- Unity: Prefer per-object freeze (Animator.speed = 0, cache and zero Rigidbody velocity) over Time.timeScale. If you use timeScale, drive the stop timer with Time.unscaledDeltaTime.
- Unreal: Set CustomTimeDilation on the attacker and victim actors (≈0.01) and restore it with a real-time timer. Global time dilation also slows Niagara and UI animations.
- Godot: AnimationPlayer.speed_scale = 0 on both fighters. Engine.time_scale is global, so time the stop with a SceneTreeTimer created with ignore_time_scale = true.

**VR:** Never freeze anything the player is holding or the head: tracked hands can't stop, and a frozen weapon slips out of the hand. Slow or freeze the VICTIM (and its ragdoll), add a short controller haptic pulse and an audio transient.

**Why it works (brain):** The visual system sums light over about 120 ms in daylight, so very brief events are blurred together. Holding the poses for 50-100 ms on contact gives the impact time to register as a distinct moment instead of a smear. *Caveat: Burr measured motion smear, not game feel; applying it to hit-stop is an inference from timing, not a direct test.* — [Motion smear](https://doi.org/10.1038/284164a0), David Burr, 1980


### Screen shake

*A camera jolt that grows with the hit*

**Spec:** Store trauma between 0 and 1. Add 0.2 to 0.3 for light hits and 0.6 or more for explosions, and drain about 1 per second. Each frame, offset the camera by trauma squared times a maximum offset times smooth noise, with a separate noise channel for x, y and roll. Apply the offset after the camera has found its normal position, and scale it with a player setting that goes down to zero.


**Symptoms:** shake feels jittery or cheap; many small hits make constant noise; shake is not frame-rate independent

**References**

- ★ [Math for Game Programmers: Juicing Your Cameras With Math](https://gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing) — Squirrel Eiserloh, 2016. Origin of the trauma model: shake = trauma² × noise, translational vs rotational shake, and why Perlin noise beats random offsets. Also covers smoothing and framing.
- [The Art of Screenshake](https://www.youtube.com/watch?v=AJdEqssNZ-U) — Jan Willem Nijman (Vlambeer), 2013. Shows shake as one of about 30 small feedback tweaks that change how a shooter feels, and how much is too much.
- [Bevy example: 2D screen shake](https://bevy.org/examples/camera/2d-screen-shake/) — Bevy contributors, 2025. Compact open-source implementation of the trauma model, explicitly derived from the Eiserloh talk.

**Engines**

- Unity: Cinemachine Impulse (CinemachineImpulseSource + Impulse Listener on the camera) or a noise profile you scale by trauma².
- Unreal: UCameraShakeBase with a Perlin Noise pattern; trigger with APlayerCameraManager::StartCameraShake or ClientStartCameraShake, Scale = trauma².
- Godot: No built-in. Offset Camera2D.offset / Camera3D.h_offset with FastNoiseLite sampled over time, scaled by trauma².

**VR:** Do NOT move the player's camera in VR: it is one of the most reliable ways to cause sickness. Shake the world object that was hit, the held weapon's visual, use controller haptics (plus headset haptics on devices that have them, such as PSVR2), audio, and at most a brief vignette pulse.

**Why it works (brain):** In a study of oscillating optical flow, visually induced motion sickness peaked at 0.2-0.4 Hz and was lower at higher frequencies. Slow, sustained camera sway is far more sickening than a short, fast, decaying shake. — [Frequency Characteristics of Visually Induced Motion Sickness](https://doi.org/10.1177/0018720812469046), Cyriel Diels, Peter A. Howarth, 2013


### Invincibility frames

*A moment of safety after taking damage*

**Spec:** When damage is accepted, start a timer of 0.5 to 1 s and reject new damage while it runs. Blink or tint the character for exactly that long, and push them away from the source so they are clear when it ends. For a dodge, set the safe window in the animation data. Pits and scripted deaths ignore the timer.


**Symptoms:** player dies instantly from overlapping hits; damage ticks every frame while touching an enemy

**References**

- ★ [Mercy Invincibility (trope page, with game history)](https://tvtropes.org/pmwiki/pmwiki.php/Main/MercyInvincibility) — TV Tropes, 2024. Catalog of how classic games implement post-hit invulnerability, its typical lengths and its visual language (blinking, knockback).
- [Masahiro Sakurai on Creating Games (channel)](https://www.youtube.com/@sora_sakurai_en) — Masahiro Sakurai, 2023. Several episodes on invincibility, dodge frames and fairness in action games.
- [Game Feel: A Game Designer's Guide to Virtual Sensation](https://www.routledge.com/Game-Feel-A-Game-Designers-Guide-to-Virtual-Sensation/Swink/p/book/9780123743282) — Steve Swink, 2008 — *Polish metrics chapter*. Blinking and knockback as feedback that communicates the state change.

**Engines**

- Unity: Store `invulnerableUntil = Time.time + duration` and early-out in your damage handler; blink by toggling Renderer.enabled on unscaled time.
- Unreal: AActor::SetCanBeDamaged(false) plus a timer, or a Gameplay Tag (State.Invulnerable) blocking GameplayEffects in GAS.
- Godot: A Timer node; disable the Hurtbox Area's `monitorable` or ignore damage while it runs.

**VR:** Fast full-screen or full-body blinking near the face is uncomfortable and a photosensitivity risk in a headset. Prefer a color tint on the hands, a soft vignette and a haptic cue.

**Why it works (brain):** After noticing one important event, people are poor at detecting a second one presented 180-450 ms later (the attentional blink). A hit followed immediately by another is often not perceived as two separate events, so brief invulnerability matches what the player can actually follow. *Caveat: The attentional blink was measured with rapid letter streams; it supports the timing scale of i-frames rather than proving their exact length.* — [Temporary suppression of visual processing in an RSVP task: An attentional blink?](https://doi.org/10.1037/0096-1523.18.3.849), Jane E. Raymond, Kimron L. Shapiro, Karen M. Arnell, 1992


## Systems design


### Progression curves

*How much XP each level costs shapes how long the game feels*

**Spec:** Choose a target minutes-per-level curve first (e.g. 5 min at level 2 rising to 60 min at the cap). Model expected income per minute at each level from content (enemies per minute, XP per enemy, quest XP). Derive cost(level) = target_minutes(level) * income(level). Fit a simple formula (polynomial or piecewise) to those values, store it as a data curve, and plot time per level, cumulative time and power per level. Validate against playtest telemetry and adjust the target curve, not the raw costs.


**Symptoms:** players quit at a specific level where time per level suddenly jumps; early levels fly by so fast that unlocks overwhelm the player; max-level players outnumber everyone else within weeks; content at the player's level is too easy or too hard; players grind old content because it gives better XP per minute

**References**

- ★ [Level 7: Advancement, Progression and Pacing](https://gamebalanceconcepts.wordpress.com/2010/08/18/level-7-advancement-progression-and-pacing/) — Ian Schreiber, 2010. Progression as challenge versus skill plus power, and how to pace power growth in PvE and PvP.
- [Game Balance](https://doi.org/10.1201/9781315156422) — Ian Schreiber, Brenda Romero, 2021. Book-length treatment, including progression in PvE games and cost and power curves.
- [Level 2: Numeric Relationships](https://gamebalanceconcepts.wordpress.com/2010/07/14/level-2-numeric-relationships/) — Ian Schreiber, 2010. Linear, exponential and triangular relationships between game values.
- [Level 3: Transitive Mechanics and Cost Curves](https://gamebalanceconcepts.wordpress.com/2010/07/21/level-3-transitive-mechanics-and-cost-curves/) — Ian Schreiber, 2010. Deriving a cost curve so that cost and benefit grow together.
- [Experience](https://bulbapedia.bulbagarden.net/wiki/Experience) — Bulbapedia contributors, 2024. A documented real example of several published XP-curve families (fast, medium, slow, erratic) in one long-running series.
- [Game Balance](https://www.routledge.com/Game-Balance/Schreiber-Romero/p/book/9781498799577) — Ian Schreiber, Brenda Romero, 2021 — *Chapter 8, Progression Curves & Power Scaling*. Compares linear, polynomial and exponential cost-vs-income formulas with worked tables.

**Engines**

- Unity: Store the curve as an AnimationCurve or a table in a ScriptableObject; write an editor window that plots time per level from income assumptions.
- Unreal: Curve Float or Curve Table assets (importable from CSV); GAS attributes can scale by level using scalable floats tied to curve tables.
- Godot: Curve resources or an exported Array in a Resource; a small @tool script can draw time per level in the editor.

**VR:** Physical effort makes play sessions shorter and more variable in VR, on Quest/standalone, PC VR and PSVR2, so measure progression in minutes of active play and aim for meaningful milestones within one 20-40 minute session rather than relying on long grinds.


### Economy sinks and faucets

*Money flows in, money must flow out, or prices explode*

**Spec:** Model the economy as a graph of resources with faucets, sinks, converters and stocks. For each faucet and sink, estimate the expected rate per player-hour at each stage of progression and log the real rates in telemetry (gold in, gold out, by source and sink). Target a small positive net that matches the cost curve of the next upgrade. Prefer sinks that players choose (upgrades, cosmetics, convenience) over punishing ones. Review the money supply per active player weekly in live games, and add sinks before raising faucets.


**Symptoms:** late-game players have millions of gold and nothing to spend it on; player market prices keep rising patch after patch; new players cannot afford anything in trading hubs; rewards stop motivating because the currency is worthless; players hoard consumables instead of using them

**References**

- ★ [Value chains: A method for creating and balancing faucet-and-drain game economies](https://lostgarden.com/2021/12/12/value-chains/) — Daniel Cook, 2021. A practical method to map resources from source to drain and tie each to a player need.
- [Virtual Worlds: A First-Hand Account of Market and Society on the Cyberian Frontier](https://doi.org/10.2139/ssrn.294828) — Edward Castronova, 2001. Early economic study of EverQuest showing virtual economies follow real economic behavior. Crossref lists 2002 for the SSRN record.
- [Virtual Economies: Design and Analysis](https://doi.org/10.7551/mitpress/9525.001.0001) — Vili Lehdonvirta, Edward Castronova, 2014. Textbook on designing virtual economies: money supply, sinks, inflation and market design.
- [Simulating Mechanics to Study Emergence in Games](https://doi.org/10.1609/aiide.v7i3.12477) — Joris Dormans, 2011. Machinations diagrams: sources, drains, pools and converters, simulated before the game is built.
- [Game Balance](https://doi.org/10.1201/9781315156422) — Ian Schreiber, Brenda Romero, 2021. Chapters on economic systems, resource flows and cost curves in a full balance textbook.
- [Machinations documentation](https://docs.machinations.io/) — Machinations, 2024. Tool for modeling and simulating faucet, pool and drain economies visually.
- [Game Balance](https://www.routledge.com/Game-Balance/Schreiber-Romero/p/book/9781498799577) — Ian Schreiber, Brenda Romero, 2021 — *Chapter 16, Economies, Faucets & Sinks*. Detailed models of currency inflation, proportional sinks and late-game gold absorption.

**Engines**

- Unity: Keep currencies, prices and drop rates in ScriptableObjects or remote config; log faucet/sink events through your analytics service with the source as a parameter.
- Unreal: Store prices and rewards in Data Tables/Curve Tables; track currency as a GAS attribute or a save-game struct; send telemetry events through the Analytics plugin.
- Godot: Economy numbers in Resources or JSON; an autoload Economy node that is the only place currency changes, so every faucet and sink can be logged in one spot.

**VR:** VR sessions are often shorter and more physical than flatscreen ones, on Quest/standalone, PC VR and PSVR2 alike, so tune faucets per session rather than per long grind, and avoid sinks that require lots of menu shopping in a headset; diegetic sinks (repairing a weapon at a bench, paying a hand-held toll) fit better.


### Loot tables and pity systems

*Weighted random drops, with guards against brutal bad luck*

**Spec:** Implement loot as data-defined weighted tables (entries: item or sub-table, weight, conditions). Use the alias method or a cumulative-weight binary search for large tables. Seed the RNG per player or per drop source so drops can be reproduced in tests. Add bad-luck protection to rare, wanted drops: either PRD (P = C * N since last success, C solved numerically for the nominal rate) or a hard pity counter, stored per player and per item group in the save. Publish the effective rates, and run a 1,000,000-roll simulation in CI that checks the observed rate and the worst streak.


**Symptoms:** forum threads about 'cursed' accounts that never drop an item; a crit or stun lands three times in a row and the fight feels unfair; observed drop rates in telemetry differ from the design document; players farm the same boss for hours with no reward; a tweak to one table changes drops elsewhere

**References**

- ★ [Level 4: Probability and Randomness](https://gamebalanceconcepts.wordpress.com/2010/07/28/level-4-probability-and-randomness/) — Ian Schreiber, 2010. The basics of dice, independent events and expected value for game balance.
- [Level 5: Probability and Randomness Gone Horribly Wrong](https://gamebalanceconcepts.wordpress.com/2010/08/04/level-5-probability-and-randomness-gone-horribly-wrong/) — Ian Schreiber, 2010. How players misread probability, and design responses to perceived unfairness.
- [A linear algorithm for generating random numbers with a given distribution](https://doi.org/10.1109/32.92917) — Michael D. Vose, 1991. The standard O(n) setup, O(1) sampling alias method for weighted tables.
- [Darts, Dice, and Coins: Sampling from a Discrete Distribution](https://www.keithschwarz.com/darts-dice-coins/) — Keith Schwarz, 2011. Clear walkthrough of weighted-sampling methods up to a numerically stable Vose alias method.
- [Calculate Pseudo Random for Dota 2](https://gist.github.com/SiAce/0a5ffadc0b58023ece037de16eb91c99) — SiAce, 2019. Code that solves the PRD constant C for a given nominal probability.
- [Video game loot boxes are linked to problem gambling: Results of a large-scale survey](https://doi.org/10.1371/journal.pone.0206767) — David Zendle, Paul Cairns, 2018. Survey evidence linking loot box spending to problem gambling, the ethical limit on paid random rewards.

**Engines**

- Unity: Tables as ScriptableObjects; Unity.Mathematics.Random or System.Random seeded per source; store pity counters in the save data.
- Unreal: Data Tables for entries, FRandomStream for seeded rolls, pity counters in the SaveGame or player state on the server for multiplayer.
- Godot: Resources for tables, RandomNumberGenerator with an explicit seed per source; RandomNumberGenerator.rand_weighted for simple weighted picks.

**VR:** Physical rewards (opening a chest with your hands, a weapon that visibly drops) have more impact in VR on Quest/standalone, PC VR and PSVR2, so streaks of nothing feel worse; use pity on wanted drops. Keep roll results server- or host-authoritative in multiplayer, never on the client that grabs the chest.

**Why it works (brain):** People expect even short sequences of random events to look like the long-run probability, a bias Tversky and Kahneman called the 'law of small numbers'. As a result, real streaks feel like evidence that something is broken or 'due'. *Caveat: The study used research psychologists judging sampling problems, not players looking at loot; it explains why streaks feel unfair, but gives no numbers for any particular drop rate.* — [Belief in the law of small numbers](https://doi.org/10.1037/h0031322), Amos Tversky, Daniel Kahneman, 1971


### Damage formulas and armor

*Subtract, divide or curve: armor math decides who survives*

**Spec:** Use damageTaken = rawDamage * K / (K + max(0, armor - penetration)) with K chosen so that 'typical mid-game armor' gives about 50% reduction. Apply other reductions multiplicatively. Clamp final damage to a minimum (e.g. 1 or 5% of raw) so nothing becomes immune. Show effective HP in the UI or dev tools and balance defenses by effective HP per cost. Keep the order of operations fixed and documented: raw damage, crit, attacker multipliers, armor, defender multipliers, flat reductions, minimum clamp.


**Symptoms:** some enemies take 0 damage from fast weapons; stacking defensive items makes a character immortal; players say armor is useless past a point (they are reading the percentage, not effective HP); tooltips show different numbers from what is dealt; one stat dominates every build

**References**

- ★ [Game Balance](https://doi.org/10.1201/9781315156422) — Ian Schreiber, Brenda Romero, 2021. The balance textbook covering combat math, numeric relationships and how to compare costs and benefits.
- [Level 2: Numeric Relationships](https://gamebalanceconcepts.wordpress.com/2010/07/14/level-2-numeric-relationships/) — Ian Schreiber, 2010. Comparing items by the HP they save, plus linear vs diminishing-returns relationships.
- [Level 3: Transitive Mechanics and Cost Curves](https://gamebalanceconcepts.wordpress.com/2010/07/21/level-3-transitive-mechanics-and-cost-curves/) — Ian Schreiber, 2010. Putting a defense stat on the same cost curve as offense.
- [Diablo 3 Damage Reduction Explained](https://maxroll.gg/d3/resources/damage-reduction-explained) — Northwar, 2020. A worked shipped example: multiplicative stacking of reduction sources and toughness as effective HP.
- [GASDocumentation: Gameplay Effect Execution Calculation](https://github.com/tranek/GASDocumentation) — Dan Kestranek (tranek), 2019. How damage is computed in Unreal's GAS with an execution calculation that reads attacker and target attributes.

**Engines**

- Unity: One static DamageCalculator used by every source; numbers from ScriptableObjects; unit tests that check expected outputs for a table of inputs.
- Unreal: UGameplayEffectExecutionCalculation in GAS for damage (captures attacker and target attributes), with a Damage meta-attribute applied in PostGameplayEffectExecute.
- Godot: A DamageInfo Resource or Dictionary passed through a single autoload or static function; Health nodes apply the result and emit signals.

**VR:** Physics-based melee and shooting in VR (on Quest/standalone, PC VR and PSVR2) produce hit strengths from swing speed and hit location, so damage inputs vary much more than button-press damage. Clamp and curve velocity-based damage, keep a minimum, and be careful with flat subtraction, which can make light but valid swings do nothing.


### Stat systems and modifiers

*Base, then adds, then multipliers: the order is the design*

**Spec:** Represent each stat as base value plus a list of modifiers {source, op (Add, AddPercent, Multiply, Override), value, stackGroup, priority}. Compute final = clamp(((base + sum(Add)) * (1 + sum(AddPercent)) * product(Multiply)), min, max); Override wins if present (highest priority). Stack rules per stackGroup: Stack, Refresh, HighestOnly. Mark stats dirty when modifiers change and recompute lazily. Removing a modifier removes it by source handle. Tooltips call the same function.


**Symptoms:** move speed slowly drifts after many buffs are applied and removed; tooltips disagree with actual numbers; one build hits damage numbers far beyond anything else because multipliers chain; the same buff from several sources stacks when it should not; removing an item leaves part of its bonus behind

**References**

- ★ [GASDocumentation: Modifiers and modifier aggregation](https://github.com/tranek/GASDocumentation) — Dan Kestranek (tranek), 2019. Documents Unreal GAS's aggregation, ((BaseValue + Additive) * Multiplicitive) / Division, plus Override, and that Multiply modifiers are summed before applying.
- [Gameplay Attributes and Attribute Sets for the Gameplay Ability System in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/gameplay-attributes-and-attribute-sets-for-the-gameplay-ability-system-in-unreal-engine) — Epic Games, 2024. Base value versus current value and how active effects change the current value.
- [Gameplay Effects for the Gameplay Ability System in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/gameplay-effects-for-the-gameplay-ability-system-in-unreal-engine) — Epic Games, 2024. Modifier operations, durations and stacking policies in a production system.
- [Game Balance](https://doi.org/10.1201/9781315156422) — Ian Schreiber, Brenda Romero, 2021. Covers how additive and multiplicative bonuses interact and how to keep stat growth in check.
- [Level 2: Numeric Relationships](https://gamebalanceconcepts.wordpress.com/2010/07/14/level-2-numeric-relationships/) — Ian Schreiber, 2010. Linear vs exponential relationships, the root of additive vs multiplicative stacking.
- [Type Object](https://gameprogrammingpatterns.com/type-object.html) — Robert Nystrom, 2014. Sharing base stats through type data while instances hold their own modifiers.

**Engines**

- Unity: No built-in stat system; write a Stat class with a modifier list and dirty flag, base values from ScriptableObjects. Keep it plain C# so it can be unit tested.
- Unreal: GAS attributes (FGameplayAttributeData) with Gameplay Effects for modifiers and stacking; use Modifier Magnitude Calculations or Execution Calculations when you need a custom order.
- Godot: A Stat Resource holding base and an Array of modifier Resources, emitting a changed signal after recompute; base values exported in data Resources.

**VR:** In VR some 'stats' are physical, such as weapon weight, grip strength or swing speed limits in physics-hand games on Quest/standalone, PC VR and PSVR2. Run them through the same modifier pipeline so a strength buff changes both damage and how heavy a weapon feels, and clamp physics-affecting stats tightly to avoid unstable joints.


### Balancing with spreadsheets and simulation

*Test thousands of fights in a spreadsheet before one playtest*

**Spec:** Keep all tuning numbers in a single source of truth (data assets exported to or imported from a spreadsheet). In the sheet compute DPS, time-to-kill against reference enemies, effective HP and value per cost, and flag rows more than 10-15% off the cost curve. Build a headless simulation of the core rules (no rendering) that can run 10,000 matches with simple bot policies in seconds. Report win rates per option, game length distributions and resource flows. Run it in CI on every balance change and fail if any option's win rate leaves a set band.


**Symptoms:** each balance patch introduces a new dominant option; nobody can say why an item costs what it costs; playtests spend hours finding math problems a sheet would catch in seconds; the spreadsheet and the game disagree on a weapon's damage; win rates for one class swing wildly between patches

**References**

- ★ [Game Balance](https://doi.org/10.1201/9781315156422) — Ian Schreiber, Brenda Romero, 2021. The standard textbook on game balance, with chapters on spreadsheets, cost curves, simulation and analytics.
- [Level 8: Metrics and Statistics](https://gamebalanceconcepts.wordpress.com/2010/08/25/level-8-metrics-and-statistics/) — Ian Schreiber, 2010. Using data from play and statistics to check balance.
- [Level 3: Transitive Mechanics and Cost Curves](https://gamebalanceconcepts.wordpress.com/2010/07/21/level-3-transitive-mechanics-and-cost-curves/) — Ian Schreiber, 2010. How to build and use a cost curve in a spreadsheet.
- [Evaluating Competitive Game Balance with Restricted Play](https://doi.org/10.1609/aiide.v8i1.12513) — Alexander Jaffe, Alex Miller, Erik Andersen, Yun-En Liu, Anna Karlin, Zoran Popovic, 2012. Measuring balance by how well automated agents do when restricted to one strategy.
- [Demonstrating the Feasibility of Automatic Game Balancing](https://doi.org/10.1145/2908812.2908913) — Vanessa Volz, Günter Rudolph, Boris Naujoks, 2016. Evolutionary search plus simulated play to tune card decks toward balance goals.
- [Simulating Mechanics to Study Emergence in Games](https://doi.org/10.1609/aiide.v7i3.12477) — Joris Dormans, 2011. Machinations used to simulate and balance a game design before it was built.
- [Game Balance](https://www.routledge.com/Game-Balance/Schreiber-Romero/p/book/9781498799577) — Ian Schreiber, Brenda Romero, 2021 — *Chapters 12–14, Probability, Spreadsheets & Monte Carlo Simulation*. Shows how to combine spreadsheet models and automated match simulations with human playtesting.

**Engines**

- Unity: Import/export ScriptableObject data to CSV or Google Sheets with an editor script; run the simulation as plain C# in an Edit Mode test or batch-mode build.
- Unreal: Data Tables and Curve Tables round-trip with CSV; run headless sims with a commandlet or automation tests; Gauntlet for larger automated runs.
- Godot: Resources exported to CSV/JSON; run simulations headless with godot --headless --script for CI.

**VR:** Simulations cannot model VR body mechanics well: reach, arm fatigue, tracking limits and how hard it is to aim while moving differ from flatscreen, and also between Quest/standalone, PC VR and PSVR2 controllers. Use the model for the math, then check time-to-kill and accuracy assumptions with in-headset telemetry on each target platform.


## Visual foundations


### Silhouette readability

*Can you recognize a pose with all the detail removed?*

**Spec:** Compare the same key pose as a solid shape at gameplay size and at thumbnail size. Keep a visible gap between the hand and the torso at the smallest size.


**Symptoms:** Character pose is hard to read; Arms disappear against the body

**References**

- ★ [Dota 2 Workshop — Character Art Guide](https://help.steampowered.com/en/faqs/view/0688-7692-4D5A-1935) — Valve,  — *Silhouette*. See how large shapes distinguish characters at game scale.
- [Illustrative rendering in Team Fortress 2](https://doi.org/10.1145/1281500.1281666) — Jason Mitchell, Moby Francke, Dhabih Eng, 2007 — *Section 2, Art direction & silhouette readability*. How Valve designed every class silhouette to read instantly across the map before color or detail.
- [The Illusion of Life: Disney Animation](https://en.wikipedia.org/wiki/The_Illusion_of_Life) — Frank Thomas, Ollie Johnston, 1981 — *Chapter 3, Staging*. Disney's classic rule of staging actions in clear silhouette so the eye reads intent in a fraction of a second.
- [The Animator's Survival Kit](https://en.wikipedia.org/wiki/The_Animator%27s_Survival_Kit) — Richard Williams, 2001 — *Poses & Silhouettes*. Practical breakdowns showing how pulling limbs clear of the torso turns muddy poses into readable action.

**Engines**

- Unity: Preview a solid SpriteRenderer silhouette with an unlit replacement material.
- Unreal: Use an unlit constant-color material in a test level.
- Godot: Use a CanvasItem shader that preserves alpha and replaces RGB.

**VR:** Check the pose from both eyes at typical encounter distance.

**Why it works (brain):** Recognition-by-Components theory demonstrated that humans identify objects rapidly from coarse outline parts and their spatial junctions — even when interior color, texture and fine detail are removed. — [Recognition-by-components: A theory of human image understanding.](https://doi.org/10.1037/0033-295x.94.2.115), Irving Biederman, 1987


### Value grouping

*Make the exit easy to spot even in grayscale*

**Spec:** Group scenery into dark, middle and light shapes. Give the exit the strongest local contrast and test the scene without color.


**Symptoms:** Exit blends into scenery; Players miss the objective

**References**

- ★ [Dota 2 Workshop — Character Art Guide](https://help.steampowered.com/en/faqs/view/0688-7692-4D5A-1935) — Valve,  — *Value and contrast*. Compare large value groups and areas of emphasis.
- [Color and Light: A Guide for the Realist Painter](https://gurneyjourney.blogspot.com/) — James Gurney, 2010 — *Chapter 2, Light and Form & Value Grouping*. James Gurney's classic demonstration that clear light/dark value masses carry readability before color.
- [Illustrative rendering in Team Fortress 2](https://doi.org/10.1145/1281500.1281666) — Jason Mitchell, Moby Francke, Dhabih Eng, 2007 — *Section 2, Value & luminance hierarchy*. Shows how keeping backgrounds in muted mid-values makes characters and objectives pop immediately.
- [Segregation of Form, Color, Movement, and Depth: Anatomy, Physiology, and Perception](https://doi.org/10.1126/science.3283936) — Margaret Livingstone, David Hubel, 1988 — *Magnocellular vs parvocellular pathways*. Explains why human vision reads depth, motion and figure-ground primarily from luminance contrast rather than hue.

**Engines**

- Unity: Preview with saturation reduced in a temporary Volume.
- Unreal: Set global saturation to zero in a preview Post Process Volume.
- Godot: Desaturate a viewport capture with a luminance dot product.

**VR:** Check contrast after headset exposure and tone mapping.

**Why it works (brain):** The primate visual system routes luminance contrast and color through largely separate pathways; the faster luminance channel carries depth, motion and figure-ground separation, so scenes with flat value contrast blur together even in vivid color. — [Segregation of Form, Color, Movement, and Depth: Anatomy, Physiology, and Perception](https://doi.org/10.1126/science.3283936), Margaret Livingstone, David Hubel, 1988


### Squash and stretch

*Change the shape to show speed and impact*

**Spec:** Scale the artwork, never the collider. Stretch along the direction of travel up to 1.3 at top speed, flatten it to 0.7 at touchdown and recover over about 0.15 s. In 2D, give the other axis one divided by the stretch. In 3D, give the other two axes one divided by its square root. Put the pivot at the feet.


**Symptoms:** landings feel stiff; fast objects look static; characters feel rigid

**References**

- ★ [The Illusion of Life: Disney Animation](https://en.wikipedia.org/wiki/The_Illusion_of_Life) — Frank Thomas, Ollie Johnston, 1981 — *Principle 1: Squash and Stretch*. Where the principle comes from: volume is preserved while the shape deforms with speed and impact.
- [Principles of Traditional Animation Applied to 3D Computer Animation](https://doi.org/10.1145/37402.37407) — John Lasseter, 1987. Shows how the 12 principles carry over to computer animation, with Luxo Jr. examples.
- [Juice It or Lose It](https://www.youtube.com/watch?v=Fy0aCDmgnxg) — Martin Jonasson, Petri Purho, 2012. Squash and stretch applied procedurally to game objects with tweens.
- [The Animator's Survival Kit](https://en.wikipedia.org/wiki/The_Animator%27s_Survival_Kit) — Richard Williams, 2001. Practical timing and spacing for bounces and impacts.

**Engines**

- Unity: Scale a child visual (pivot at the feet), never the collider root. Keep x·y·z ≈ 1 to preserve volume.
- Unreal: Scale a visual-only component, or use a squash bone/morph target; World Position Offset in the material for cheap squash.
- Godot: Tween the `scale` of a visual child node; Sprite2D offset so the pivot is at the feet.

**VR:** Avoid deforming objects the player holds: it breaks the match between hand and object. On enemies and props it works, but keep it subtle since stereo makes the deformation obvious.

**Why it works (brain):** Observers judge a ball's elasticity from how it bounces, and use that judgment to control their own throws. Squash and stretch exaggerate those deformation and timing cues so the viewer reads the material at a glance. — [The way the ball bounces: Visual and auditory perception of elasticity and control of the bounce pass](https://doi.org/10.1068/p160309), William H. Warren Jr., Elizabeth E. Kim, Robin Husney, 1987


## 2D game art


### Integer pixel scaling

*Keep every texel the same width on screen*

**Spec:** Use nearest sampling. For a viewport that fits the base image, take the floor of the smaller width and height ratios, then center the integer-scaled result.


**Symptoms:** Pixel art shimmers; Sprite outlines have uneven widths

**References**

- ★ [Multiple resolutions](https://docs.godotengine.org/en/stable/tutorials/rendering/multiple_resolutions.html) — Godot contributors,  — *Integer scaling*. See examples of uneven pixel sizes and integer scaling.
- [2D Pixel Perfect](https://docs.unity3d.com/Packages/com.unity.2d.pixel-perfect@latest) — Unity Technologies,  — *Overview & Assets Pixels Per Unit*. Walks through integer upscaling, snap-to-pixel cameras and avoiding sub-pixel shimmer.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) — Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018 — *Chapter 6, Magnification & Point Sampling*. Explains nearest-neighbour sampling and why non-integer ratios produce uneven texel footprints.

**Engines**

- Unity: Use a Pixel Perfect Camera and match the sprite pixels per unit.
- Unreal: Render to a fixed-size target and present with nearest sampling at whole multiples.
- Godot: Use viewport stretch mode and integer stretch scale mode.

**VR:** Check the final projected size. A tilted world-space panel cannot guarantee integer screen pixels.


### Sprite sheet animation

*Show drawings one after another from one image*

**Spec:** Keep the elapsed time and compute the cell as floor(time * rate) modulo the number of cells. Turn that into a column and a row, and draw that rectangle. Start at 12 drawings per second for a character. Store the rate, the loop setting and any events, such as a footstep, with the animation and not in code.


**Symptoms:** animation speed changes with frame rate; wrong frame shown at sheet edges; frames bleed into each other

**References**

- ★ [What is a sprite sheet?](https://www.codeandweb.com/what-is-a-sprite-sheet) — CodeAndWeb, 2024. Short visual explanation of sheets vs atlases, trimming and why sheets save memory and draw calls.
- [The Animator's Survival Kit](https://en.wikipedia.org/wiki/The_Animator%27s_Survival_Kit) — Richard Williams, 2001. Timing on ones and twos (24 vs 12 drawings per second): why 8–12 fps sprite animation still reads as smooth.
- [Unity Manual — Sprite Editor: slicing](https://docs.unity3d.com/Manual/sprite/sprite-editor/use-editor.html) — Unity, 2024. Grid and automatic slicing with pivot settings.
- [The Animator's Survival Kit](https://en.wikipedia.org/wiki/The_Animator%27s_Survival_Kit) — Richard Williams, 2001 — *Walks, Runs & Frame Timing*. Classic breakdown of contact, down, passing and up poses that make 8-frame sprite cycles read with weight.

**Engines**

- Unity: Slice in the Sprite Editor, build an AnimationClip (or a 2D Animation flipbook); in VFX/particles use Texture Sheet Animation.
- Unreal: Paper2D Flipbooks; for particles, Niagara SubUV with SubImage Index.
- Godot: AnimatedSprite2D + SpriteFrames, or Sprite2D hframes/vframes with frame driven by AnimationPlayer.

**VR:** Sprite characters look like cardboard in stereo. Flipbooks still work well for distant VFX (fire, smoke, explosions) on particles.


### Parallax layers

*Create depth by scrolling distant scenery more slowly*

**Spec:** Position each repeating strip at −cameraX × factor in screen space. Wrap by its drawn width and draw enough neighboring copies to cover the viewport.


**Symptoms:** Background looks flat; Scrolling backdrop jumps at the seam

**References**

- ★ [2D parallax](https://docs.godotengine.org/en/stable/tutorials/2d/2d_parallax.html) — Godot contributors,  — *Scroll scale and repeat size*. Connect relative motion with seamless repetition.
- [Motion Parallax as an Independent Cue for Depth Perception](https://doi.org/10.1068/p080125) — Brian Rogers, Maureen Graham, 1979 — *Experiments 1 & 2*. Classic vision study proving relative layer velocity alone generates a strong perception of 3D depth.
- [Color and Light: A Guide for the Realist Painter](https://gurneyjourney.blogspot.com/) — James Gurney, 2010 — *Atmospheric Perspective*. Shows how combining slower motion with reduced contrast and cooler haze separates far parallax planes.

**Engines**

- Unity: Update background offsets in LateUpdate after the camera moves.
- Unreal: Move background planes from the camera displacement or offset UVs in a material.
- Godot: Assign one Parallax2D per depth plane and set scroll_scale and repeat_size.

**VR:** For nearby scenery use real depth so both eyes and head movement agree.

**Why it works (brain):** Relative motion across depth layers (motion parallax) acts as a strong, independent monocular cue for 3D depth — producing convincing depth perception comparable to binocular stereopsis even on a flat screen. — [Motion Parallax as an Independent Cue for Depth Perception](https://doi.org/10.1068/p080125), Brian Rogers, Maureen Graham, 1979


## 3D modeling


### Modular environment kits

*Build a reusable wall kit that snaps together without seams*

**Spec:** Pick a grid unit and a consistent pivot corner. Make structural widths whole multiples of the unit. Test a straight run and a corner after import.


**Symptoms:** Seams between wall pieces; Modular tiles overlap

**References**

- ★ [Architectural Modeling Guidelines](https://dev.epicgames.com/documentation/fortnite/architectural-modeling-guidelines-in-unreal-editor-for-fortnite) — Epic Games,  — *Grid dimensions and pivots*. See how a production kit defines consistent building dimensions.
- [Skyrim's Modular Approach to Level Design](http://blog.joelburgess.com/2013/04/skyrims-modular-level-design-gdc-2013.html) — Joel Burgess, 2013 — *Grid footprints, pivots & kit discipline*. Bethesda's classic GDC breakdown of building hundreds of dungeons from disciplined modular kits.
- [Game Engine Architecture, 3rd ed.](https://www.gameenginebook.com/) — Jason Gregory (Naughty Dog), 2018 — *Chapter 16, World Editor & Level Assembly*. Explains how engine world builders snap, instance and stream modular environment pieces.

**Engines**

- Unity: Use grid snapping and inspect imported mesh bounds in world units.
- Unreal: Use translation snapping and check the imported pivot against the kit grid.
- Godot: Enable 3D transform snapping and align MeshInstance3D origins to a shared corner.

**VR:** Walk up to joints and inspect gaps at eye level.


### Beveled edges

*Give a hard corner a strip of surface that can catch light*

**Spec:** Compare a sharp copy and a beveled copy under a moving light. Choose the smallest width that reads at the target distance, then add segments only where the profile looks faceted.


**Symptoms:** Hard edges look razor sharp; Prop corners never catch highlights

**References**

- ★ [Bevel Modifier](https://docs.blender.org/manual/en/latest/modeling/modifiers/generate/bevel.html) — Blender Foundation,  — *Width and segments*. Compare the size of the cut with the number of faces across it.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) — Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018 — *Chapter 9, Microfacet Specular Highlights & Normal Curvature*. Explains why curved bevels catch continuous specular highlights whereas mathematical 90° edges vanish between samples.
- [Normals (Split & Weighted Normals)](https://docs.blender.org/manual/en/latest/modeling/meshes/editing/mesh/normals.html) — Blender Foundation,  — *Custom split & weighted normals*. Shows how a 1-segment bevel plus face-weighted normals gives clean rounded edges without baking a normal map.

**Engines**

- Unity: Import the beveled mesh and inspect highlights with a rotating light.
- Unreal: Inspect the static mesh silhouette and compare each LOD under side lighting.
- Godot: Compare imported meshes under a DirectionalLight3D with a low-roughness material.

**VR:** Inspect close handheld props at their intended physical size.


### Flat and smooth shading

*Change how light crosses a mesh without changing its outline*

**Spec:** Compare flat and interpolated normals on identical geometry. Inspect the contour against a plain background before increasing mesh density.


**Symptoms:** Round mesh looks faceted; Smooth shading still has angular outline

**References**

- ★ [Shading](https://docs.blender.org/manual/en/latest/modeling/meshes/editing/face/shading.html) — Blender Foundation,  — *Shade Smooth and Shade Flat*. See how normals affect shading while geometry stays fixed.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) — Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018 — *Chapter 5, Shading Basics (Gouraud & Phong Normal Interpolation)*. Explains why interpolated vertex normals smooth interior lighting while leaving the polygon silhouette unchanged.
- [Foundations of Game Engine Development, Volume 2: Rendering](https://foundationsofgameenginedev.com/) — Eric Lengyel, 2019 — *Chapter 7, Shading & Surface Normals*. Engine-level explanation of vertex splitting across hard edges and why hard seams duplicate vertex buffer entries.

**Engines**

- Unity: Compare imported normals with recalculated normals in Model Import Settings.
- Unreal: Inspect normal import settings and vertex normals in the Static Mesh Editor.
- Godot: Compare imported flat and smooth normals on MeshInstance3D copies.

**VR:** Check the silhouette from several head positions.


### UV mapping

*Which part of the picture goes where*

**Spec:** Cut seams where people will not look: under arms, along hard edges, on the underside. Keep the same number of texture pixels per meter across the model, so one part is not sharp and another blurry. Leave at least 4 pixels between islands in a 1024 texture. Use a second, non-overlapping set for lightmaps.


**Symptoms:** texture is stretched or blurry on some faces; visible seams; lightmap artifacts or bleeding

**References**

- ★ [Mesh Parameterization Methods and Their Applications](https://doi.org/10.1561/0600000011) — Alla Sheffer, Emil Praun, Kenneth Rose, 2006. Survey of how unwrapping works: distortion metrics, conformal vs area-preserving maps, cutting seams.
- [Least Squares Conformal Maps for Automatic Texture Atlas Generation](https://doi.org/10.1145/566654.566590) — Bruno Lévy, Sylvain Petitjean, Nicolas Ray, Jérome Maillot, 2002. LSCM, the algorithm behind Blender's 'Unwrap' and many auto-unwrappers.
- [xatlas](https://github.com/jpcy/xatlas) — Jonathan Young, 2024. Open-source auto-unwrap and chart packing library used by Godot and many tools for lightmap UVs.
- [UV Editing (Blender Manual)](https://docs.blender.org/manual/en/latest/modeling/meshes/uv/index.html) — Blender Foundation, 2024. Practical unwrapping workflow: seams, islands, packing, texel density.
- [Game Engine Black Book: DOOM](https://fabiensanglard.net/gebbdoom/) — Fabien Sanglard, 2018 — *Software chapter, §3D Renderer: Perspective-Correct Texture Mapping*. Why walls and floors could be textured cheaply: each has a constant depth along one screen axis.

**Engines**

- Unity: Mesh.uv (channel 0); Model import 'Generate Lightmap UVs' for uv2. Check with the UV Charts scene view mode.
- Unreal: UV channel 0 for textures, separate channel for lightmaps; Static Mesh Editor > Generate Lightmap UVs.
- Godot: Mesh import 'Lightmap UV' (uses xatlas) for UV2; UV in shaders via UV / UV2.

**VR:** Players inspect props at 20 cm in VR. Give hand-held items much higher texel density than world geometry, and hide seams away from the grip area.


## Audio


### Audio attenuation

*Quieter with distance, the right way*

**Spec:** Use inverse-distance (logarithmic) rolloff with a per-sound minimum distance matching its size (1 m footsteps, 5–10 m explosions) and a max distance where it is culled, add a distance-driven low-pass (from ~20 kHz near to ~2–5 kHz at max distance) and an occlusion low-pass when geometry blocks the line to the listener, use HRTF spatialisation in VR, and limit voices with priority by audibility.


**Symptoms:** far sounds are too loud then cut off suddenly; cannot tell how far away an enemy is by sound; sounds behind walls sound like they are in the room; too many sounds play at once and the mix turns to mush

**References**

- ★ [Steam Audio Unity integration](https://valvesoftware.github.io/steam-audio/doc/unity/index.html) — Valve, 2024. Physically based distance attenuation, air absorption and occlusion in a cross-engine spatialiser.
- [Sound Attenuation](https://dev.epicgames.com/documentation/en-us/unreal-engine/sound-attenuation-in-unreal-engine) — Epic Games, 2024. Attenuation shapes, falloff functions, low-pass by distance and occlusion settings.
- [Audio Source (3D Sound Settings)](https://docs.unity3d.com/Manual/class-AudioSource.html) — Unity, 2024. Logarithmic vs linear rolloff, min/max distance and spread.
- [The CIPIC HRTF Database](https://doi.org/10.1109/ASPAA.2001.969552) — V. Ralph Algazi, Richard O. Duda, Dennis M. Thompson, Carlos Avendano, 2001. The measured head-related transfer functions behind many spatialisers, and why HRTFs vary per listener.

**Engines**

- Unity: AudioSource: Volume Rolloff = Logarithmic, Min/Max Distance, Spatial Blend = 1; AudioLowPassFilter driven by distance or occlusion; Steam Audio / Meta XR Audio for HRTF.
- Unreal: Sound Attenuation assets (Natural Sound falloff, Attenuation Shape, Focus, Low Pass by distance, Occlusion); MetaSounds for custom curves.
- Godot: AudioStreamPlayer3D: attenuation_model = Inverse Distance, unit_size, max_distance, attenuation_filter_cutoff_hz (distance low-pass).

**VR:** Use HRTF spatialisation (Meta XR Audio, Steam Audio, PS5 Tempest 3D audio); put the listener on the head, and make close sounds near-field so a whisper at the ear sounds close.

**Why it works (brain):** Perceived loudness roughly doubles for every 10 dB increase. The inverse-square law's -6 dB per doubling of distance therefore sounds like a drop to about two-thirds loudness, not half, which is why games often use custom rolloff curves. — [The Measurement of Loudness](https://doi.org/10.1121/1.1908048), S. S. Stevens, 1955


### Sound occlusion and obstruction

*Walls should muffle, not just mute*

**Spec:** For each audible 3D voice, cast a few rays (center plus offsets) from listener to source a few times a second, turn the fraction blocked into an occlusion value, smooth it over about 100 to 200 ms, and map it to volume and low-pass cutoff (for example 20 kHz open to about 1 kHz fully occluded). Treat obstruction separately: muffle only the direct path and keep the reverb send. Use the middleware's occlusion parameter (Wwise, FMOD, MetaSounds) and per-material absorption, and route through door portals for room-to-room sound.


**Symptoms:** you hear enemies clearly through solid walls; a sound behind a pillar is as loud as one in plain view; audio jumps abruptly when walking around a corner; sounds in another room seem to come through the wall instead of the doorway; dozens of raycasts per sound every frame show up in the profiler

**References**

- ★ [Wwise Spatial Audio: Acoustics (Rooms and Portals, diffraction, obstruction and occlusion)](https://www.audiokinetic.com/en/library/edge/?source=SDK&id=spatial_audio.html) — Audiokinetic, 2024. The standard middleware model: rooms and portals for propagation, diffraction around edges, and how obstruction and occlusion map to volume and low-pass.
- [Steam Audio](https://valvesoftware.github.io/steam-audio/) — Valve, 2024. Free, open-source raycast occlusion, transmission through materials, reflections and pathing, with Unity, Unreal, FMOD and Wwise plugins.
- ['Gears of War 4', Project Triton: Pre-Computed Environmental Wave Acoustics](https://www.gdcvault.com/play/1024008/) — Nikunj Raghuvanshi, John Tennant (Microsoft Research, Microsoft), 2017. Shipped baked wave acoustics: sound bends around corners and through doorways instead of cutting off on a raycast hit.
- [Parametric wave field coding for precomputed sound propagation](https://doi.org/10.1145/2601097.2601184) — Nikunj Raghuvanshi, John Snyder, 2014. The research behind Triton: shows how to compress a baked wave simulation into a few parameters per position (occlusion, reverb, decay) that a game can use.
- [Sound Propagation in Hitman](https://www.gdcvault.com/play/1022774/contactUs) — Stepan Boev (IO Interactive), 2016. A shipped portal-based propagation system that routes sounds through openings across large sandbox levels.
- [Aural Immersion: Audio Technology in The Last of Us](https://www.gdcvault.com/play/1020444/Aural-Immersion-Audio-Technology-in) — Jonathan Lanier (Naughty Dog), 2014. How obstruction and occlusion were handled while keeping important dialogue audible, plus a mix that changes with game state.
- [Game Audio Programming: Principles and Practices](https://www.routledge.com/Game-Audio-Programming-Principles-and-Practices/Somberg/p/book/9781498746731) — Guy Somberg (ed.), 2016 — *Chapters on Geometry Occlusion & Obstruction*. Practical C++ raycast, portal and low-pass filtering setups for shipped 3D audio engines.

**Engines**

- Unity: No built-in occlusion: Physics.Raycast/Linecast toward the listener driving AudioLowPassFilter.cutoffFrequency and volume, or the Steam Audio / FMOD / Wwise integrations.
- Unreal: Sound Attenuation > Occlusion (Enable Occlusion, Occlusion Trace Channel, Low Pass Filter Frequency, Volume Attenuation, Interpolation Time); Audio Gameplay Volumes; Wwise Spatial Audio or Steam Audio plugins.
- Godot: AudioStreamPlayer3D attenuation_filter_cutoff_hz / attenuation_filter_db driven by RayCast3D or PhysicsDirectSpaceState3D.intersect_ray; Area3D reverb_bus for rooms.

**VR:** Head tracking makes players lean around corners and expect sound to follow, so smooth occlusion changes over 50–100 ms and use propagation through doorways rather than through walls. Spatializers (HRTF on Quest, PSVR2 3D audio, Steam Audio on PC) work best fed with direction and occlusion values that come from propagation.


### Voice limiting and priority

*Fifty explosions, eight you can hear*

**Spec:** Give every event a priority, a max instance count with a steal mode (oldest, quietest or furthest), and a minimum audible distance; cap total real voices per platform (e.g. 32 to 64), let the middleware virtualise inaudible voices instead of stopping them, and keep dialogue and player feedback in a protected high-priority bus. Duck music and ambience under dialogue with a side-chain. Profile voice counts in the worst battle, not in a quiet test scene.


**Symptoms:** sounds randomly drop out in big fights; an important line of dialogue gets cut by footsteps; a wall of identical gunshot or impact sounds clips the mix; audio CPU spikes when many emitters are in range; looping sounds restart from the beginning when you return to them

**References**

- ★ [Core API Managing Resources: Virtual Voice System](https://www.fmod.com/docs/2.03/api/managing-resources-in-the-core-api.html#virtual-voice-system) — Firelight Technologies, 2024. Real vs virtual channels, audibility calculation, priority, vol0 virtualization and what happens when channels get stolen.
- [Managing priority](https://www.audiokinetic.com/en/library/edge/?source=Help&id=managing_priority) — Audiokinetic, 2024. Playback limits, priority with distance offset, and virtual voice behaviors (continue, resume, play from elapsed time).
- [Sound Concurrency Reference Guide](https://dev.epicgames.com/documentation/en-us/unreal-engine/sound-concurrency-reference-guide) — Epic Games, 2024. Per-group voice caps and resolution rules (stop oldest, quietest, lowest priority, prevent new) plus volume scaling as a group fills.
- [How High Dynamic Range Audio Makes Battlefield: Bad Company Go BOOM](https://www.slideshare.net/slideshow/how-high-dynamic-range-audio-makes-battlefield-bad-company-go-boom-1292018/1292018) — DICE (Frostbite), 2009. HDR audio: a moving loudness window decides which sounds are heard and culls the quiet ones, so mixing and voice culling happen in one system.
- [Understanding HDR](https://www.audiokinetic.com/en/library/edge/?source=Help&id=understanding_hdr) — Audiokinetic, 2024. How middleware implements the HDR idea: loud sounds push the window up and quiet ones drop below it and can go virtual.
- [How Distance Has Shaped the Sound of Our Games](https://gdcvault.com/play/1027544/How-Distance-Has-Shaped-the) — Matthew Florianz (Frontier Developments), 2021. Managing huge numbers of emitters in management games like Planet Zoo, where thousands of things could make sound at once.
- [Game Audio Programming: Principles and Practices](https://www.routledge.com/Game-Audio-Programming-Principles-and-Practices/Somberg/p/book/9781498746731) — Guy Somberg (ed.), 2016 — *Virtual Voices & Priority Stealing*. How real audio engines rank, virtualise and steal voices cleanly under heavy combat.

**Engines**

- Unity: AudioSource.priority (0 = highest, 256 = lowest); Project Settings > Audio: Max Virtual Voices / Max Real Voices; AudioMixer Duck Volume effect and snapshots for ducking.
- Unreal: Sound Concurrency assets (Max Count, Resolution Rule, Volume Scale) on sounds/attenuation; Max Channels in Audio project settings; Virtualization Mode on Sound Wave/Cue; Submix and Sound Class Mix for ducking.
- Godot: AudioStreamPlayer/3D max_polyphony per player; Compressor bus effect with sidechain for ducking; no built-in global virtual voice system, so pool and cull players yourself.

**VR:** Each spatialized (HRTF) voice costs much more CPU than a plain stereo one, so set a much lower real-voice cap on Quest (often 16–32 spatialized). Keep the player's own hands, weapon and voice chat at top priority, since those dropping out is the most noticeable.


### Adaptive music

*The score follows the fight*

**Spec:** Drive music from a small set of smoothed game parameters (intensity 0 to 1, state such as explore/combat/victory). Use synced stems for intensity changes (fade layers over 1 to 4 s), and switch sections only on the next bar or beat with authored transitions and stingers. Add hold times and hysteresis (combat music stays at least 8 s after the last enemy). Build it in middleware (Wwise interactive music, FMOD transition markers, Unreal Quartz/MetaSounds, Godot AudioStreamInteractive) so the composer can tune it without code.


**Symptoms:** combat music cuts in mid-phrase with a jarring jump; the same loop repeats until players mute the music; music stays intense long after the fight ends; layers drift out of sync with each other; transitions land off the beat

**References**

- ★ [Horizontal Resequencing and Dynamic Transitions for Game Music Composers (From Spyder to Sackboy: GDC 2021)](https://www.gamedeveloper.com/audio/horizontal-resequencing-and-dynamic-transitions-for-game-music-composers-from-spyder-to-sackboy-gdc-2021-) — Winifred Phillips, 2021. Concrete shipped examples of segment-based scores and how to transition between them; the series also covers vertical layering and hybrids.
- [A Composer's Guide to Game Music](https://www.penguinrandomhouse.com/books/656968/a-composers-guide-to-game-music-by-winifred-phillips) — Winifred Phillips, 2014. The standard book on interactive scoring: vertical layering, horizontal resequencing, stingers and how composers deliver them.
- [Game Sound](https://doi.org/10.7551/mitpress/7909.001.0001) — Karen Collins, 2008. The academic base for adaptive vs interactive audio and the vocabulary used for dynamic music.
- [Understanding interactive music](https://www.audiokinetic.com/en/library/edge/?source=Help&id=understanding_interactive_music) — Audiokinetic, 2024. Music segments, playlists and switches, transitions synced to the next beat, bar, cue or exit point, and stingers.
- [Authoring Events (transitions and quantization)](https://www.fmod.com/docs/2.03/studio/authoring-events.html) — Firelight Technologies, 2024. Transition markers and regions, quantization to beat/bar, transition timelines and parameter-driven layers in FMOD Studio.
- [An In-Depth Look at the Sound Design Choices and Technical Solutions in Hitman: Absolution](https://gdcvault.com/play/1017967/An-In-Depth-Look-at) — Mikkel Christiansen, Frans Galschiot Quaade (IO Interactive), 2013. A shipped game where the music system reads AI and gameplay state to drive its transitions.
- [Game Audio Programming: Principles and Practices](https://www.routledge.com/Game-Audio-Programming-Principles-and-Practices/Somberg/p/book/9781498746731) — Guy Somberg (ed.), 2016 — *Interactive Music & Transition Matrices*. Vertical layering, horizontal beat-synced transitions and stinger design in engine code.

**Engines**

- Unity: AudioSource.PlayScheduled / SetScheduledEndTime with AudioSettings.dspTime for bar-aligned stitching; several synced AudioSources + AudioMixer snapshots for layers; or FMOD/Wwise.
- Unreal: Quartz subsystem (clock, quantized PlayQuantized on beat/bar) with MetaSounds for layers and crossfades; Wwise/FMOD plugins for larger scores.
- Godot: AudioStreamInteractive (clips + transition table with beat/bar sync), AudioStreamSynchronized (vertical layers) and AudioStreamPlaylist, all in Godot 4.3+.

**VR:** Many VR players turn music down, so use diegetic or spatialized sources and soft layers instead of loud stingers. Tie intensity to actual threat rather than to the player's head or hand speed, because VR players move constantly.


## Game loop & time


### Delta time

*Move by seconds, not by frames*

**Spec:** Write speeds in units per second and multiply by the frame's duration once, when adding them to a position. Apply one-time changes such as a jump as they are, without dt. For smoothing, use the blend factor 1 - exp(-rate * dt). Cap a very long frame at about 0.1 s, and accept that the game slows down for that moment.


**Symptoms:** game runs faster on faster machines; smoothing/follow speed changes with frame rate; objects teleport after a hitch

**References**

- ★ [Lerp smoothing is broken](https://www.youtube.com/watch?v=LSNQuFEDOyQ) — Freya Holmér, 2024. Shows why `lerp(a, b, k)` per frame depends on frame rate and derives the exact fix: `lerp(a, b, 1 - exp(-decay * dt))`.
- [Improved Lerp Smoothing](https://www.gamedeveloper.com/programming/improved-lerp-smoothing-) — Scott Lembcke (Howling Moon Software), 2018. Written version of the same derivation, with the 'fraction remaining after one second' parameterisation designers like.
- [Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/) — Glenn Fiedler, 2004. Explains why variable dt is fine for rendering and simple motion but not for physics, and leads into the fixed timestep.
- [Game Engine Architecture, 3rd ed.](https://www.gameenginebook.com/) — Jason Gregory (Naughty Dog), 2018 — *Chapter 'The Game Loop and Real-Time Simulation' (measuring and clamping time)*. How engines measure frame time, why dt is clamped after breakpoints and hitches, and time scaling.

**Engines**

- Unity: Time.deltaTime in Update (and it returns fixedDeltaTime inside FixedUpdate). Time.maximumDeltaTime clamps big frames. Time.unscaledDeltaTime ignores timeScale.
- Unreal: DeltaSeconds in Tick. FMath::FInterpTo/VInterpTo take dt but are not exactly frame-rate independent at low frame rates; for exact smoothing use the exp form.
- Godot: `delta` in _process / _physics_process. Use `lerp(a, b, 1.0 - exp(-k * delta))`.

**VR:** Headsets refresh at 72 to 144 Hz depending on the device and mode (Quest 72/90/120, Valve Index up to 144, PSVR2 90/120), and runtimes can drop to half rate with reprojection when frames are missed. Code that assumed 60 fps breaks in a VR port: tie every per-frame constant to delta time and test at the lowest and highest rate you ship.


### Fixed timestep

*Physics that ticks at a steady rate*

**Spec:** Add each frame's duration to an accumulator. While it holds at least one step, such as 1/60 s, save the previous state, simulate one step and subtract it. Draw a blend of the previous and current state using the leftover fraction. Limit the steps per frame to about five and drop the rest.


**Symptoms:** physics behaves differently at different frame rates; jumps reach different heights; objects jitter relative to the camera

**References**

- ★ [Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/) — Glenn Fiedler, 2004. The canonical article: accumulator loop, spiral of death, and interpolation between the last two states for smooth rendering.
- [Game Programming Patterns](https://gameprogrammingpatterns.com/game-loop.html) — Robert Nystrom, 2014 — *Game Loop chapter*. Compares the loop variants (variable, fixed, fixed update + variable render) with their trade-offs.
- [Integration Basics](https://gafferongames.com/post/integration_basics/) — Glenn Fiedler, 2004. Why the integrator (Euler vs semi-implicit vs RK4) matters, and why a fixed step makes it predictable.
- [Physics interpolation (introduction)](https://docs.godotengine.org/en/stable/tutorials/physics/interpolation/physics_interpolation_introduction.html) — Godot docs, 2024. Clear engine-side explanation of tick vs frame with diagrams.
- [DOOM source: g_game.c — demo record/playback](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/g_game.c) — id Software, 1997. Demos store only each tic's player input (ticcmd); playback feeds those inputs back into the same deterministic game loop.
- [DOOM source: d_net.c — lockstep netplay](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/d_net.c) — id Software, 1997. Peers swap only ticcmds; no game tic runs until every player's input for it has arrived.
- [Game Engine Black Book: Wolfenstein 3D, 2nd ed.](https://fabiensanglard.net/gebbwolf3d/) — Fabien Sanglard, 2018 — *Software chapter, §Action Phase: 3D Renderer (Life of a Frame)*. Variable tics made demo playback machine-dependent; the book compares this with DOOM's locked 35 Hz tic.
- [Game Engine Black Book: DOOM](https://fabiensanglard.net/gebbdoom/) — Fabien Sanglard, 2018 — *Software chapter, §Fixed Time Steps*. DOOM's 35 Hz game tic: why it made demos and netplay deterministic and what it cost.

**Engines**

- Unity: FixedUpdate + Time.fixedDeltaTime; set Rigidbody.interpolation = Interpolate on anything the camera follows.
- Unreal: Project Settings > Physics: Substepping (Max Substep Delta Time, Max Substeps), or Tick Async Physics for a true fixed step.
- Godot: _physics_process at physics/common/physics_ticks_per_second; enable physics_interpolation (4.3+).

**VR:** Hand-held objects driven at a 50 Hz physics rate on a 90/120 Hz display look jittery. Either run physics at the display rate (e.g. fixedDeltaTime = 1/90 or 1/120) or interpolate, and test with fast swings.


### Frame budget

*How much time one frame can spend*

**Spec:** Pick a target frame time and split it between systems, leaving about 10% free. Measure the CPU and the GPU separately on the slowest machine you support. Record the 99th percentile as well as the average. Fix the side that finishes last, change one thing, and measure the same scene again.


**Symptoms:** frame rate drops but you don't know why; optimizing something didn't help; CPU and GPU both look busy

**References**

- ★ [Game Engine Architecture, 3rd ed.](https://www.gameenginebook.com/) — Jason Gregory (Naughty Dog), 2018 — *Chapters on tools for debugging/development (profiling) and the game loop*. How a real engine splits a frame, measures it and budgets each subsystem.
- [Myths and Misconceptions of Frame Pacing](https://www.youtube.com/watch?v=n0zT8YSSFzw) — Alen Ladavac (Croteam), 2019. Why a steady average frame time can still stutter: present timing, frame pacing and what to measure. From Croteam, who studied it in depth.
- [Tracy Profiler](https://github.com/wolfpld/tracy) — Bartosz Taudul, 2025. Free frame profiler with CPU/GPU zones, used in many shipped engines; its manual is a good primer on instrumenting a frame.
- [Unity Manual — Profiler overview](https://docs.unity3d.com/Manual/Profiler.html) — Unity, 2024. Where to look first in Unity: CPU main/render thread, GPU module, ProfilerMarker for your own code.
- [Unreal Engine Game Optimization on a Budget](https://tomlooman.com/unreal-engine-optimization-talk/) — Tom Looman, 2022. Write-up of his JetBrains GameDev Day talk. Covers profiling setup (packaged build, vsync off, lighting built), finding the bottleneck thread, Unreal Insights trace channels and bookmarks, and `DumpTicks` / `memreport -full` for game-thread and memory cost.
- [Adding Counters & Traces to Unreal Insights & Stats System](https://tomlooman.com/unreal-engine-profiling-stat-commands/) — Tom Looman, 2026. How to make your own code show up in the budget: `DECLARE_CYCLE_STAT` + `SCOPE_CYCLE_COUNTER` for timings, `TRACE_COUNTER_SET` for counts (needs `-trace=counters`), and `SCOPED_NAMED_EVENT` to see which class ran the code.
- [The Road to 60 fps in The Witcher 4 Unreal Engine 5 Tech Demo](https://www.youtube.com/watch?v=ji0Hfiswcjo) — Epic Games / CD Projekt Red, 2025. Not by Looman (he links it from his 5.7 notes). Epic and CD Projekt Red on getting rendering, animation and streaming to a steady 60 fps on PS5: a concrete console frame-budget case.
- [GPU Gems: Programming Techniques, Tips, and Tricks for Real-Time Graphics](https://developer.nvidia.com/gpugems/gpugems/contributors) — Randima Fernando (ed.), 2004 — *Ch. 28 Graphics Pipeline Performance*. A step-by-step method to find which pipeline stage is the bottleneck before optimizing.

**Engines**

- Unity: Profiler + Frame Debugger; ProfilerMarker / ProfilerRecorder in code; FrameTimingManager for CPU/GPU frame times in builds.
- Unreal: `stat unit` / `stat unitgraph` (Game, Draw, GPU, RHIT), `stat gpu`, Unreal Insights with -trace=default,counters. `DumpTicks` lists every ticking actor and component. Add your own scopes with SCOPE_CYCLE_COUNTER or SCOPED_NAMED_EVENT. Profile a packaged build, not the editor.
- Godot: Debugger > Profiler and Visual Profiler; Performance.get_monitor() for in-game overlays.

**VR:** Budgets are 11.1 ms at 90 Hz and 8.3 ms at 120 Hz, for two views, and missing one triggers reprojection or judder that players feel. Budget with headroom (target ~80% of the frame) and profile on the device.

**Why it works (brain):** Classic flicker fusion is around 50-90 Hz, but with sharp edges and eye movements people saw flicker artifacts at over 500 Hz. The visual system is sensitive enough to timing that even occasional missed frames show up as judder. *Caveat: This measured flicker artifacts on a specially driven display, not frame drops in games; it shows temporal sensitivity, not a required frame rate.* — [Humans perceive flicker artifacts at 500 Hz](https://doi.org/10.1038/srep07861), James Davis, Yi-Hsuan Hsieh, Hung-Chi Lee, 2015


### Time slicing

*Spread heavy work over several frames*

**Spec:** Give each agent a fixed group number and process one group per frame. Keep movement, animation and collision running every frame for everyone. Size the groups so the largest one fits the budget, then check that the longest wait for a turn is still acceptable. Let urgent events, such as being shot, skip the queue.


**Symptoms:** spikes when many AI agents think on the same frame; pathfinding requests cause hitches; cost scales with agent count

**References**

- ★ [AI for Games, 3rd ed.](https://www.routledge.com/AI-for-Games-Third-Edition/Millington/p/book/9781138483972) — Ian Millington, 2019 — *Ch. 10 Execution Management (scheduling, anytime algorithms, level-of-detail AI)*. The most complete treatment of AI budgets: frequency and phase scheduling, priority schedulers, interruptible algorithms.
- [Programming Game AI by Example](https://www.oreilly.com/library/view/programming-game-ai/9781556220784/) — Mat Buckland, 2005 — *Chapter on path planning — time-sliced path planning*. Concrete C++ for an A* search that runs a few cycles per frame and resumes.
- [More AI in Less Processor Time: 'Egocentric' AI](https://www.gamedeveloper.com/programming/more-ai-in-less-processor-time-egocentric-ai) — James Marshall, 2000. Global per-frame AI budget with priority allocation across agents.
- [Beyond Framerate: Taming Your Timeslice Through Asynchrony](https://gdcvault.com/play/1024202/Beyond-Framerate-Taming-Your-Timeslice) — Ben Sunshine-Hill (Havok), 2017. Async task processing that guarantees an exact time limit for the AI step and uses idle cores.
- [Project Orion: C++ Co-op Action Roguelike in Unreal Engine 5](https://tomlooman.com/unreal-engine-sample-game-action-roguelike/) — Tom Looman, 2026. The sample's performance section shows several throttling tools in working C++: Significance Manager buckets, the Animation Budget Allocator (`a.Budget.BudgetMs`), deferred tasks for frame pacing, and `AsyncSweepByChannel` traces whose results arrive next frame.
- [Unreal Engine 5 C++ Timers: SetTimer, FTimerHandle & Delegates Guide](https://tomlooman.com/unreal-engine-cpp-timers/) — Tom Looman, 2015. Its frame pacing section warns that moving heavy work onto a low-frequency timer gives periodic spikes, and recommends time slicing or async work instead. A useful counterpoint for this concept.
- [Aggregating Ticks to Manage Scale in Sea of Thieves](https://www.youtube.com/watch?v=CBP5bpwkO54) — Jon Holmes (Rare), 2019. Not by Looman (linked from his timers article). Jon Holmes (Rare) on replacing thousands of individual actor/component ticks with batched manager updates.

**Engines**

- Unity: Bucket by `index % N == frame % N`; or async jobs (IJobParallelFor + Burst) for the heavy part. NavMeshAgent pathfinding is already spread by NavMesh.pathfindingIterationsPerFrame.
- Unreal: PrimaryActorTick.TickInterval per tier, chosen by the Significance Manager (`stat significancemanager`, `ShowDebug SignificanceManager`). Animation Budget Allocator plugin caps skeletal animation cost with `a.Budget.BudgetMs`. AsyncLineTraceByChannel / AsyncSweepByChannel return results next frame. `DumpTicks` to find what is ticking.
- Godot: Distribute work with `Engine.get_physics_frames() % N`; NavigationServer queries can run on threads.

**VR:** Spikes cost more in VR (dropped frame = reprojection artifacts). Time-slice everything that isn't tied to the player's hands or head; keep held-object physics every frame.


## Collisions & queries


### Hitbox and hurtbox

*One shape deals damage, another receives it*

**Spec:** Give each attack three phases counted in frames: startup, active and recovery. Enable the hitbox only while active. Test it against hurtboxes on the other team. Remember who was hit in this swing and skip them until the next one starts. Use a separate shape to keep bodies from overlapping.


**Symptoms:** attacks hit during wind-up or recovery; one swing hits the same enemy many times; hits register on sprite overlap that looks wrong

**References**

- ★ [SF Seminar, Hour 7: The Basics of Boxes](https://web.archive.org/web/20240531142536/https://game.capcom.com/cfn/sfv/column/131422?lang=en) — Capcom (Shadaloo C.R.I.), 2019. The Street Fighter team defines hurtboxes, hitboxes and collision (push) boxes and how they interact each frame. Archived copy, because the live site blocks automated access.
- [SF Seminar, Hour 9: The Basics of Attacking — Attack Composition](https://web.archive.org/web/20250315143813/https://game.capcom.com/cfn/sfv/column/131432?lang=en) — Capcom (Shadaloo C.R.I.), 2019. How an attack is built from startup, active and recovery frames, which decide when a hitbox exists. From the Street Fighter team.
- [Masahiro Sakurai on Creating Games (channel)](https://www.youtube.com/@sora_sakurai_en) — Masahiro Sakurai, 2023. Episodes on hit detection shape and generosity in action games.
- [Real-Time Collision Detection](https://realtimecollisiondetection.net/) — Christer Ericson, 2004 — *Ch. 4 Bounding Volumes*. Choosing capsule vs box vs sphere for hurtboxes and how to test them cheaply.

**Engines**

- Unity: Trigger colliders on a 'Hitbox' layer, enabled by animation events; keep a HashSet of victims per swing. Physics.OverlapCapsuleNonAlloc each active frame avoids missed triggers.
- Unreal: AnimNotifyState for active frames; inside it sweep between weapon sockets from last to current frame (SweepMultiByChannel) and track hit actors per swing.
- Godot: Area2D/Area3D hitbox with monitoring toggled from AnimationPlayer; Hurtbox Area with monitorable; check `area_entered`.

**VR:** Physics-driven melee (as in Blade & Sorcery) replaces active frames with velocity: the weapon is always 'out', and damage depends on impact speed and the part that hit. Gate hits by minimum relative velocity and by a per-target cooldown instead of animation frames.


### Raycasting

*Ask what lies along a line*

**Spec:** Cast from the origin along a normalized direction with a maximum distance and a filter that lists which layers count. Exclude the object that fires. Take the nearest hit and handle the case where there is none. For anything wider than a point, cast a sphere or a capsule.


**Symptoms:** hitscan hits the shooter; impact effects appear at the wrong spot; raycasts miss thin or fast targets

**References**

- ★ [Real-Time Collision Detection](https://realtimecollisiondetection.net/) — Christer Ericson, 2004 — *§5.3 Intersecting Lines, Rays, and (Directed) Segments*. Ray vs sphere, box (slab test), triangle, and the numerical-robustness notes that keep them from missing at edges.
- [Fast, Minimum Storage Ray-Triangle Intersection](https://doi.org/10.1080/10867651.1997.10487468) — Tomas Möller, Ben Trumbore, 1997. The ray-triangle test used almost everywhere.
- [A Fast Voxel Traversal Algorithm for Ray Tracing](http://www.cse.yorku.ca/~amana/research/grid.pdf) — John Amanatides, Andrew Woo, 1987. DDA grid walking: how to raycast through tile maps and voxel worlds cell by cell.
- [Ray Tracing Complex Scenes](https://doi.org/10.1145/15922.15916) — Timothy L. Kay, James T. Kajiya, 1986. Origin of the slab method for ray vs bounding box.
- [Project Orion: C++ Co-op Action Roguelike in Unreal Engine 5](https://tomlooman.com/unreal-engine-sample-game-action-roguelike/) — Tom Looman, 2026. Shows asynchronous traces: `ARoguePlayerCharacter::FindCrosshairTarget()` uses `AsyncSweepByChannel` so the query runs on a worker thread and the result is read next frame. Notes the trade-off: one frame of extra latency.
- [Game Engine Black Book: Wolfenstein 3D, 2nd ed.](https://fabiensanglard.net/gebbwolf3d/) — Fabien Sanglard, 2018 — *Software chapter, §Action Phase: 3D Renderer (Drawing Walls, Fisheye Effect Corrected)*. One ray per screen column, a grid walk to find the wall, and the distance fix that removes fisheye.
- [DOOM source: p_sight.c — REJECT and line of sight](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/p_sight.c) — id Software, 1997. Checks the precomputed REJECT table to skip impossible sector-to-sector sight tests before tracing through the BSP.
- [Ray Tracing Gems: High-Quality and Real-Time Rendering with DXR and Other APIs](https://link.springer.com/book/10.1007/978-1-4842-4427-2) — Eric Haines, Tomas Akenine-Möller (eds.), 2019 — *Ch. 2 What is a Ray?; Ch. 6 A Fast and Robust Method for Avoiding Self-Intersection*. How to define a ray and offset its origin so hit tests do not report the surface you started on.
- [Ray Tracing Gems II: Next Generation Real-Time Rendering with DXR, Vulkan, and OptiX](https://link.springer.com/book/10.1007/978-1-4842-7185-8) — Adam Marrs, Peter Shirley, Ingo Wald (eds.), 2021 — *Ch. 2 Ray Axis-Aligned Bounding Box Intersection; Ch. 34 Improving Numerical Precision in Intersection Programs*. The slab test written carefully, plus how to keep intersection results stable in floating point.
- [Foundations of Game Engine Development, Volume 1: Mathematics](https://foundationsofgameenginedev.com/) — Eric Lengyel, 2016 — *§3.3 Lines and Rays; §3.4 Planes*. The geometry behind ray-plane and distance tests.

**Engines**

- Unity: Physics.Raycast(origin, dir, out hit, maxDist, layerMask, QueryTriggerInteraction.Ignore). Batch many with RaycastCommand in a job.
- Unreal: World->LineTraceSingleByChannel with FCollisionQueryParams::AddIgnoredActor(shooter). Use a dedicated trace channel (e.g. Weapon).
- Godot: get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, to, mask, [self])).

**VR:** Controller laser pointers, hand-tracking pinch rays and eye-tracked gaze (PSVR2, Quest Pro, Vision Pro) are all raycasts. Smooth the ray direction, not the hit point, and cast from the runtime's aim (pointer) pose, not the grip pose; OpenXR exposes both.


### Tunneling

*A fast object skips through a thin wall*

**Spec:** Sweep fast objects instead of testing positions: cast a ray or shape from the previous position to the next one and stop at the first hit. Where a sweep is not possible, sub-step until each move is shorter than half the size of the object. Enable continuous collision detection on fast rigidbodies.


**Symptoms:** bullets or fast objects pass through walls; thin colliders are ignored at high speed; it only happens at low frame rates

**References**

- ★ [Continuous Collision](https://box2d.org/files/ErinCatto_ContinuousCollision_GDC2013.pdf) — Erin Catto (Box2D), 2013. The practical view from the Box2D author: time of impact (TOI), conservative advancement, sub-stepping, and the trade-offs each made in shipped games (Diablo 3).
- [Real-Time Collision Detection](https://realtimecollisiondetection.net/) — Christer Ericson, 2004 — *§5.5 Dynamic Intersection Tests (swept spheres, moving AABBs, interval halving)*. The exact tests behind a sweep: what to compute when the object moves between frames.
- [Continuous collision detection (CCD)](https://docs.unity3d.com/Manual/ContinuousCollisionDetection.html) — Unity Manual, 2024. Explains the difference between sweep-based and speculative CCD in PhysX and which body types each covers.
- [Speculative Contacts — a continuous collision engine approach](https://www.wildbunny.co.uk/blog/2011/03/25/speculative-contacts-an-continuous-collision-engine-approach-part-1/) — Paul Firth, 2011. Clear explanation of speculative contacts, the cheap CCD most engines now offer, with its ghost-collision failure mode.

**Engines**

- Unity: Rigidbody.collisionDetectionMode = ContinuousDynamic (sweep) or ContinuousSpeculative. For projectiles, Physics.Raycast/SphereCast from last to current position instead of a rigidbody.
- Unreal: BodyInstance > Use CCD (bUseCCD). For kinematic movement use SetActorLocation(..., bSweep=true) or a SweepSingleByChannel.
- Godot: RigidBody3D.continuous_cd = true; for bullets, use a RayCast3D or ShapeCast3D along the motion.

**VR:** Hand-held weapons reach 10+ m/s in a swing and move between frames by more than their own thickness. Enable CCD on held items and tracked hand colliders, and sweep blade edges between frames for slicing and stabbing.


### Spatial partitioning

*Only compare things that are close together*

**Spec:** Divide the world into square cells at least as wide as the largest object or search radius. Each step, put every object into its cell, then test each one against that cell and its eight neighbors. Skip pairs you have already tested. The grid only suggests pairs; run the real collision test on them.


**Symptoms:** collision or proximity checks scale as N²; 'find enemies near me' is slow; frame time grows with object count

**References**

- ★ [Real-Time Collision Detection](https://realtimecollisiondetection.net/) — Christer Ericson, 2004 — *Ch. 7 Spatial Partitioning (uniform grids, hashed grids, trees, sort and sweep)*. The reference chapter: how to pick a cell size, how to hash infinite grids, when trees beat grids.
- [Optimized Spatial Hashing for Collision Detection of Deformable Objects](https://matthias-research.github.io/pages/publications/tetraederCollision.pdf) — Matthias Teschner, Bruno Heidelberger, Matthias Müller, Danat Pomeranets, Markus Gross, 2003. The standard hash function and analysis of hash table size and cell size for a hashed uniform grid.
- [Game Programming Patterns](https://gameprogrammingpatterns.com/spatial-partition.html) — Robert Nystrom, 2014 — *Spatial Partition chapter*. Gentle intro with code; compares grids, quadtrees, BSPs and k-d trees.
- [Ten Minute Physics — Spatial hashing](https://matthias-research.github.io/pages/tenMinutePhysics/) — Matthias Müller, 2022. Short video plus source for a dense-array spatial hash (no linked lists), fast enough for thousands of particles.
- [On visible surface generation by a priori tree structures](https://doi.org/10.1145/965105.807481) — Henry Fuchs, Zvi M. Kedem, Bruce F. Naylor, 1980. The original BSP-tree paper: split space by planes once, offline, so any viewpoint can get a correct back-to-front (or front-to-back) order cheaply.
- [Michael Abrash's Graphics Programming Black Book, Special Edition](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-59.md) — Michael Abrash, 1997 — *Ch. 59: The Idea of BSP Trees*. A plain-language explanation of BSP trees and how walking them gives a visibility order, written by the Quake renderer's co-author.
- [Michael Abrash's Graphics Programming Black Book, Special Edition](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-60.md) — Michael Abrash, 1997 — *Ch. 60: Compiling BSP Trees*. How a BSP tree is built offline: choosing splitting planes and the trade-off between tree balance and number of splits.
- [DOOM source: r_bsp.c — BSP walk and solidsegs](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/r_bsp.c) — id Software, 1997. R_RenderBSPNode walks the tree front to back; the solidsegs array records screen columns already covered so hidden walls are skipped.
- [DOOM source: p_maputl.c — blockmap](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/p_maputl.c) — id Software, 1997. The blockmap grid buckets lines and things into 128-unit cells so collision only tests nearby objects.
- [GPU Gems 3](https://developer.nvidia.com/gpugems/gpugems3/contributors) — Hubert Nguyen (ed.), 2007 — *Ch. 32 Broad-Phase Collision Detection with CUDA*. Uniform grid broad phase with parallel sort, a data-parallel take on spatial hashing.
- [Game Engine Black Book: DOOM](https://fabiensanglard.net/gebbdoom/) — Fabien Sanglard, 2018 — *Software chapter, §3D Renderer: Binary Space Partitioning: Theory / Practice*. How a precomputed BSP tree gives front-to-back wall order with no depth buffer.
- [Michael Abrash's Graphics Programming Black Book, Special Edition](https://github.com/jagregory/abrash-black-book) — Michael Abrash, 1997 — *Ch. 59 The Idea of BSP Trees; Ch. 60 Compiling BSP Trees*. BSP trees explained from scratch, then built.

**Engines**

- Unity: Physics already has a broad phase; use Physics.OverlapSphereNonAlloc for physics objects. For non-physics queries (AI, boids) build your own grid, e.g. NativeParallelMultiHashMap in a Burst job.
- Unreal: Chaos already has a broad phase; use OverlapMultiByChannel. For gameplay queries without colliders, a hashed grid or the Mass/Smart Object spatial structures.
- Godot: PhysicsDirectSpaceState3D.intersect_shape for physics; your own Dictionary-keyed grid for logic-only entities.

**Technique family** (Every spatial index answers the same query (which objects are near this point or box?) with a different trade between rebuild speed, memory layout and handling mixed object sizes.)

- **Brute force (all pairs)** (Baseline): Check every object against every other object in a nested loop: N(N−1)/2 tests. Cost: O(N²). Good: zero setup, fastest under ~30 objects, cache-friendly. Watch out: explodes quadratically as entity counts grow.
- **Uniform grid / spatial hash** (1980s →): Divide space into fixed-size cells (or hash cell coordinates into a table) and check only the 3×3 neighborhood. Cost: O(1) insert & query. Good: blazing fast for uniform-sized bullets, particles and crowds; cheap full rebuild every frame. Watch out: cell size tuning breaks when giant and tiny objects mix.
- **Sweep and prune (SAP)** (1995, I-COLLIDE): Maintain sorted lists of AABB min/max endpoints along X, Y, Z; exploit frame-to-frame coherence with insertion sort. Cost: O(N) coherent, O(N²) worst. Good: handles mixed sizes cleanly; classic physics broad phase. Watch out: degrades if many objects cluster along one axis or teleport.
- **Quadtree / Octree** (1974 →): Recursively split space into 4 (2D) or 8 (3D) equal children wherever object density exceeds a threshold. Cost: O(log N) query. Good: adapts naturally to sparse open worlds with dense towns. Watch out: objects crossing split planes sit high in the tree; pointer chasing hurts cache.
- **Dynamic BVH (bounding volume hierarchy)** (2000s → (Box2D, Bullet, RT)): Binary tree of tight object-fitted bounding boxes; refit or incrementally rebalance as objects move. Cost: O(log N) query & raycast. Good: handles arbitrary sizes, supports both collision broad phase and fast raycasting. Watch out: more complex to build and maintain than a grid.

**VR:** Same as flat games. Useful for hand-proximity queries (what can I grab?) that run every frame for both hands.


## Gameplay systems


### Finite state machine

*Be in one state at a time*

**Spec:** Define the states, and for each one a table from event to next state. Change state through one function that runs the old state's exit code, switches and runs the new state's enter code. Ignore events with no entry. Put timers inside the state that owns them so they reset on entry. Log every change.


**Symptoms:** boolean flags like isJumping && !isAttacking everywhere; impossible state combinations; behavior bugs on transitions

**References**

- ★ [Game Programming Patterns](https://gameprogrammingpatterns.com/state.html) — Robert Nystrom, 2014 — *State chapter*. Walks from flag soup to an FSM, then to hierarchical and pushdown automata, with game examples.
- [Statecharts: A Visual Formalism for Complex Systems](https://doi.org/10.1016/0167-6423(87)90035-9) — David Harel, 1987. Hierarchical and parallel states, the answer when a flat FSM explodes in transitions.
- [Programming Game AI by Example](https://www.oreilly.com/library/view/programming-game-ai/9781556220784/) — Mat Buckland, 2005 — *Ch. 2 State-Driven Agent Design*. Enter/Execute/Exit states, global states and messaging in C++.
- [Three States and a Plan: The A.I. of F.E.A.R.](https://www.gamedevs.org/uploads/three-states-plan-ai-of-fear.pdf) — Jeff Orkin, 2006. Shows where a small FSM stops scaling and planning (GOAP) takes over; good for deciding what NOT to put in an FSM.
- [Half-Life SDK: schedule.cpp](https://github.com/ValveSoftware/halflife/blob/master/dlls/schedule.cpp) — Valve, 1999. Monsters run schedules (lists of tasks); condition bits such as 'hear sound' interrupt a schedule and let the AI pick a new one.

**Engines**

- Unity: Animator state machines are for animation, not gameplay logic. Write a small C# FSM (or use Unity Behavior / visual scripting state graphs).
- Unreal: StateTree for gameplay/AI logic; Animation Blueprint state machines for animation only.
- Godot: No built-in gameplay FSM; a node-per-state pattern is common. AnimationTree has an AnimationNodeStateMachine for animation.

**VR:** Player-hand interaction (empty, hovering, grabbing, holding, two-handed) is a classic place for an explicit FSM; most grab bugs are missing transitions.


### Ability systems: tags, costs, cooldowns

*One set of rules for every action*

**Spec:** Model every action as data: an ability with activation requirements (required and blocking tags, cost, cooldown), and effects that add or remove tags and change attributes over time. Check activation in one place, apply costs and cooldowns as effects, and let states such as Stunned or Dead block abilities through tags rather than through if-statements scattered across classes. Predict activation on the client in multiplayer and let the server confirm.


**Symptoms:** every new ability needs changes to the character class; cooldowns, costs and stuns are implemented slightly differently in each ability; abilities check each other with long chains of booleans or casts; buffs stack or expire wrongly when several apply at once; multiplayer abilities desync or feel laggy because prediction was added per ability

**References**

- ★ [Gameplay Ability System for Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/gameplay-ability-system-for-unreal-engine) — Epic Games, 2026. Official overview of GAS: abilities, attributes, gameplay effects, tags and the Ability System Component.
- [GASDocumentation](https://github.com/tranek/GASDocumentation) — Dan Kestranek (tranek), 2026. The community's detailed reference for GAS, including prediction, effect stacking and common pitfalls, with a multiplayer sample.
- [Type Object](https://gameprogrammingpatterns.com/type-object.html) — Robert Nystrom, 2014. The engine-neutral pattern under data-driven abilities: define kinds of things as data instead of as classes.
- [Project Orion: C++ Co-op Action Roguelike in Unreal Engine 5](https://tomlooman.com/unreal-engine-sample-game-action-roguelike/) — Tom Looman, 2026. A simpler custom 'Action System' (actions, action effects, attributes, gameplay tags) in readable C++: a good middle ground when full GAS is too heavy.
- [Why you should be using GameplayTags in Unreal Engine](https://tomlooman.com/unreal-engine-gameplaytags-data-driven-design/) — Tom Looman, 2021. Hierarchical tags as the shared state language between abilities, items and AI: starting abilities by tag, tag events, and replacing casts.

**Engines**

- Unity: No built-in equivalent; build abilities and effects as ScriptableObjects with a tag set per character. Community GAS-style packages exist; check maintenance before adopting.
- Unreal: Gameplay Ability System plugin (UAbilitySystemComponent, UGameplayAbility, UGameplayEffect, UAttributeSet) plus GameplayTags; Lyra shows a full setup. For smaller projects, a custom action component like Project Orion's.
- Godot: No built-in equivalent; use Resources for ability and effect definitions and a node component holding attributes and active effects. Community plugins exist.

**VR:** VR abilities are often triggered by physical gestures rather than buttons, so keep gesture recognition separate from the ability itself and let the ability system handle cost, cooldown and blocking. Give clear haptic and audio feedback when an ability is blocked or on cooldown.


### Animation blending and IK

*Feet that land on the ground*

**Spec:** Drive locomotion with a 1D or 2D blend space on speed (and direction), with clips that share foot timing (synchronized by normalized time); on top, run two-bone foot IK: raycast from above each foot to the ground, set the IK target to hit point + foot height and align to the hit normal, lower the pelvis by the larger foot offset, and fade IK weight out when the foot is in the air or the character is moving fast.


**Symptoms:** feet float or sink on stairs and slopes; character pops between walk and run; feet slide while walking; hands do not touch the weapon grip

**References**

- ★ [FABRIK: A fast, iterative solver for the Inverse Kinematics problem](https://doi.org/10.1016/j.gmod.2011.05.003) — Andreas Aristidou, Joan Lasenby, 2011. A simple, fast IK solver for chains, widely used for feet, hands and spines in games.
- [Motion Graphs](https://doi.org/10.1145/566654.566605) — Lucas Kovar, Michael Gleicher, Frédéric Pighin, 2002. Blending and transitioning between captured clips; the groundwork for blend trees and motion matching.
- [Motion Matching and The Road to Next-Gen Animation](https://gdcvault.com/play/1023280/Motion-Matching-and-The-Road) — Simon Clavet (Ubisoft), 2016. Where blend trees run out and how searching a pose database replaces them.
- [Blend Trees](https://docs.unity3d.com/Manual/class-BlendTree.html) — Unity, 2024. 1D and 2D blend trees, threshold setup and foot-timing considerations.
- [Half-Life SDK: StudioModelRenderer.cpp](https://github.com/ValveSoftware/halflife/blob/master/cl_dll/StudioModelRenderer.cpp) — Valve, 1999. Skeletal models: bones set up per frame, with StudioSlerpBones blending two animations by spherical interpolation of bone rotations.
- [Faceposer](https://developer.valvesoftware.com/wiki/Faceposer) — Valve, 2026. Valve's tool for authoring HL2's facial animation and choreographed scenes: phoneme-driven lip sync blended with FACS-style expressions.

**Engines**

- Unity: Animator blend trees; Animator IK pass (OnAnimatorIK, SetIKPosition) or the Animation Rigging package (Two Bone IK constraint).
- Unreal: Blend Spaces and the AnimGraph; Control Rig or Leg IK / Two Bone IK nodes; IK Rig for retargeting.
- Godot: AnimationTree with BlendSpace1D/2D; SkeletonIK3D or the newer IK modifiers (TwoBoneIK3D).

**VR:** Full-body avatars are driven by IK from the head and hands (and estimated legs); use the same foot IK for remote avatars, and never let IK move the local player's camera.


### Particle system

*Many small sprites from one set of rules*

**Spec:** Describe an effect with data: rate, lifetime range, starting speed and angle range, gravity, drag, and curves for size and opacity over life. Keep particles in a fixed array and reuse the dead ones. Carry the fraction of unspawned particles to the next frame, so the rate does not depend on frame rate. Set a maximum count for each effect.


**Symptoms:** effects allocate every frame; spawning many particles spikes the CPU; effects look uniform and fake

**References**

- ★ [Particle Systems — A Technique for Modeling a Class of Fuzzy Objects](https://doi.org/10.1145/357318.357320) — William T. Reeves, 1983. The original paper (Star Trek II Genesis effect): emitters, randomized initial attributes, lifetime, and the vocabulary every engine still uses.
- [High-Speed, Off-Screen Particles (GPU Gems 3, Ch. 23)](https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-23-high-speed-screen-particles) — Iain Cantlay (NVIDIA), 2007. Rendering particles at reduced resolution to cut fill cost, and how to upsample without halos.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) — Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018 — *§13.8 Particle Systems*. Sorting, soft particles, lighting particles, GPU simulation.
- [Niagara Data Channels for Projectile Impacts](https://tomlooman.com/unreal-engine-niagara-data-channels/) — Tom Looman, 2026. Uses Niagara Data Channels so one or a few Niagara components render thousands of burst effects (impacts, decals) instead of one component per effect. Code from Project Orion.

**Engines**

- Unity: Particle System (CPU) for small counts and collisions; VFX Graph (GPU, compute) for thousands. Set Max Particles to the real peak.
- Unreal: Niagara: CPU or GPU sim per emitter; Fixed Bounds on GPU emitters; Scalability settings per platform. For many short bursts, push events into a Niagara Data Channel instead of spawning a component per effect.
- Godot: GPUParticles3D (GPU) or CPUParticles3D; ParticleProcessMaterial curves for size/colour over life.

**VR:** Particles are flat quads; stereo makes that obvious when they are close. Use soft particles, mesh particles near the camera, and keep big translucent particles out of the player's face (fill cost x2).


### Object pooling

*Reuse objects to avoid creating new ones*

**Spec:** Create the expected maximum at load time. To spawn, take an inactive object, reset every field and activate it. To despawn, deactivate it and return it. Decide what happens when the pool is empty: skip the spawn, take over the oldest object, or grow and log a warning. Record the highest count used so you can size the pool.


**Symptoms:** GC spikes when many things spawn; Instantiate/Destroy shows in the profiler; frame hitches during combat

**References**

- ★ [Game Programming Patterns](https://gameprogrammingpatterns.com/object-pool.html) — Robert Nystrom, 2014 — *Object Pool chapter*. Free-list pools, fragmentation, what to do when the pool is empty, and when NOT to pool.
- [ObjectPool<T>](https://docs.unity3d.com/ScriptReference/Pool.ObjectPool_1.html) — Unity Scripting API, 2024. Built-in pool with create/get/release/destroy callbacks and a max size.
- [Game Engine Architecture, 3rd ed.](https://www.gameenginebook.com/) — Jason Gregory (Naughty Dog), 2018 — *Memory management chapter (pool allocators)*. Engine-level pool allocators and why fixed-size blocks avoid fragmentation.
- [Project Orion: C++ Co-op Action Roguelike in Unreal Engine 5](https://tomlooman.com/unreal-engine-sample-game-action-roguelike/) — Tom Looman, 2026. Working actor pool: monster corpses (`ARogueMonsterCorpse`) are pre-spawned during the load screen and parked, and game code asks the pool for one instead of spawning.
- [Taking back control of Garbage Collection in Unreal Engine](https://tomlooman.com/unreal-engine-garbage-collection-subsystem/) — Tom Looman, 2026. Explains why pooling matters in Unreal beyond spawn cost: every destroyed actor or temporary UObject is garbage the collector must later process, which shows up as a GC hitch.

**Engines**

- Unity: UnityEngine.Pool.ObjectPool<T>; reset state in actionOnGet; prefer SetActive over Destroy. Turn on Incremental GC as a second line of defense.
- Unreal: No generic actor pool; write one (hide, disable collision and tick, park at a fixed spot) and pre-spawn during loading. Project Orion has a reference implementation. Pooling also cuts garbage for the UObject GC. Niagara has its own component pooling (Pooling Method on spawn).
- Godot: Manual pools: remove_child / add_child or set process_mode = DISABLED and hide, instead of queue_free().

**VR:** A GC spike is a dropped frame in the headset. Pool projectiles, impact effects, decals and audio sources, and pre-warm pools during loading screens.


### Seeded noise

*The same number always builds the same world*

**Spec:** Build every value from the seed and the coordinates, not from a shared stream of random numbers. Add three to five octaves of 2D noise, doubling the frequency and halving the strength each time, and divide by the total strength. Save the seed and a version number for the generator. Give terrain, trees and loot their own seeds derived from the main one.


**Symptoms:** the same seed gives a different world; worlds look blobby or repetitive; generation differs between platforms

**References**

- ★ [Math for Game Programmers: Noise-Based RNG](https://gdcvault.com/play/1024365/Math-for-Game-Programmers-Noise) — Squirrel Eiserloh, 2017. Why stateless hash/noise functions beat stateful RNGs for procedural content (random access, order independence, reproducibility).
- [Improving Noise](https://doi.org/10.1145/566654.566636) — Ken Perlin, 2002. The fixed version of Perlin noise (quintic fade, gradient set) that libraries implement today.
- [An Image Synthesizer](https://doi.org/10.1145/325165.325247) — Ken Perlin, 1985. Original noise and the idea of summing octaves (fractal sums).
- [Simplex Noise Demystified](https://itn-web.it.liu.se/~stegu76/simplexnoise/simplexnoise.pdf) — Stefan Gustavson, 2005. Readable explanation and reference code for simplex noise.
- [Making maps with noise functions](https://www.redblobgames.com/maps/terrain-from-noise/) — Amit Patel (Red Blob Games), 2015. Octaves, redistribution, elevation + moisture biomes, interactive.
- [DOOM source: m_random.c — rndtable](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/m_random.c) — id Software, 1997. A fixed 256-entry random table indexed by a counter, so every machine and every demo playback gets the same 'random' numbers.
- [GPU Gems: Programming Techniques, Tips, and Tricks for Real-Time Graphics](https://developer.nvidia.com/gpugems/gpugems/contributors) — Randima Fernando (ed.), 2004 — *Ch. 5 Implementing Improved Perlin Noise*. Ken Perlin's own chapter on the improved noise function and how to evaluate it on the GPU.
- [GPU Gems 3](https://developer.nvidia.com/gpugems/gpugems3/contributors) — Hubert Nguyen (ed.), 2007 — *Ch. 1 Generating Complex Procedural Terrains Using the GPU*. Building terrain from layered noise octaves in a density function, with the tricks that keep it from looking like noise.
- [Procedural Generation in Game Design](https://www.routledge.com/Procedural-Generation-in-Game-Design/Short-Adams/p/book/9781498799195) — Tanya X. Short, Tarn Adams (eds.), 2017 — *Part I, Procedural Generation Foundations & Seeded Worlds*. Practitioner advice on pairing deterministic seeded noise with designer-authored constraints.

**Engines**

- Unity: Mathf.PerlinNoise has NO seed (offset the input instead). Prefer Unity.Mathematics noise.snoise/cnoise and Unity.Mathematics.Random(seed); avoid UnityEngine.Random for world gen.
- Unreal: FRandomStream(Seed) for deterministic randoms; FMath::PerlinNoise2D/3D (unseeded, offset input).
- Godot: FastNoiseLite with .seed, .fractal_octaves; RandomNumberGenerator with .seed (don't use the global randi()).

**VR:** No VR-specific concern, but deterministic generation also makes multiplayer and bug reproduction easier.


### Soft references and async loading

*Load it before you need it, off the main thread*

**Spec:** Reference big or optional assets (meshes, textures, sounds, ability VFX, other levels) with soft references or addressable keys, never hard ones from always-loaded objects. Request them asynchronously ahead of need (on entering a trigger, on menu hover, when an enemy type is about to spawn), show a placeholder or delay the feature until the handle completes, and release handles when done. Audit the dependency chain of your core classes with the engine's size map or reference viewer.


**Symptoms:** opening one menu or spawning one item freezes the game for a moment; memory use is far higher than what is on screen; the load screen gets longer every time content is added; an asset pops in late or appears untextured after being requested; deleting an unused asset breaks references in unrelated levels

**References**

- ★ [Asset Manager for Data Assets & Async Loading](https://tomlooman.com/unreal-engine-asset-manager-async-loading/) — Tom Looman, 2020. Practical guide to Primary Data Assets, soft references, async loading in C++ and Blueprint, Asset Bundles (load only the UI part of an item) and preloading. Updated 2026.
- [Asynchronous Asset Loading in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/asynchronous-asset-loading-in-unreal-engine) — Epic Games, 2026. Soft object pointers, FStreamableManager and the async load API.
- [Addressables package](https://docs.unity3d.com/Packages/com.unity.addressables@2.3/manual/index.html) — Unity, 2026. Unity's address-based async loading with reference counting and remote content.
- [Background loading](https://docs.godotengine.org/en/stable/tutorials/io/background_loading.html) — Godot Engine, 2026. ResourceLoader.load_threaded_request and polling for completion.
- [Asset Dependency Chains: The Hidden Danger](https://www.youtube.com/watch?v=4-oRyDLfo7M) — Mark Craig, 2022. How hard references chain together until loading one asset loads half the game, and how to find and break those chains.

**Engines**

- Unity: Addressables (LoadAssetAsync / Release, reference-counted) or AssetReference fields; Resources.LoadAsync for small projects; SceneManager.LoadSceneAsync for scenes.
- Unreal: TSoftObjectPtr / TSoftClassPtr plus UAssetManager::LoadPrimaryAsset or FStreamableManager::RequestAsyncLoad; keep the returned FStreamableHandle alive while in use; Asset Bundles, and the Size Map / Reference Viewer to audit hard references.
- Godot: ResourceLoader.load_threaded_request() then load_threaded_get_status() / load_threaded_get(); export a path string instead of a preload() when the resource is optional.

**VR:** Never load synchronously during gameplay in VR: the freeze becomes a frozen or reprojected view. Preload during fades or loading screens and keep a head-locked loading indicator responsive while background loads run.


### Chunk streaming

*Load the world around the player*

**Spec:** Split the world into equal chunks. Each time the player enters a new chunk, request every chunk inside the load radius, nearest first, and release those beyond a radius at least one chunk larger. Read files in the background, then spend at most 1 or 2 ms per frame adding finished chunks to the scene.


**Symptoms:** hitches when crossing area borders; memory grows the further the player travels; load/unload thrashing at a boundary

**References**

- ★ [Game Engine Architecture, 3rd ed.](https://www.gameenginebook.com/) — Jason Gregory (Naughty Dog), 2018 — *Chapter on resources and the file system (streaming, world chunks, memory management for streaming)*. How shipped engines lay out world chunks, async I/O and memory pools for streaming.
- [Streaming in Sunset Overdrive's Open World](https://gdcvault.com/play/1022268/Streaming-in-Sunset-Overdrive-s) — Elan Ruskin (Insomniac Games), 2015. A real move from levels to an open world: streaming layout, memory budgets and what went wrong.
- [Zen of Streaming: Building and Loading 'Ghost of Tsushima'](https://gdcvault.com/play/1027205/Zen-of-Streaming-Building-and) — Adrian Bentley (Sucker Punch Productions), 2021. Console streaming at scale: data layout, build pipeline and load prioritisation.
- [Half Tile Offset Streaming World Grids](https://blog.demofox.org/2017/09/30/half-tile-offset-streaming-world-grids/) — Alan Wolfe, 2017. A neat trick that reduces how many tiles you must keep loaded around the player.
- [Unreal Engine Game Optimization on a Budget](https://tomlooman.com/unreal-engine-optimization-talk/) — Tom Looman, 2022. The level streaming section argues for planning sublevels early and shows that hidden or unloaded levels cut occlusion cost as well as memory. Mentions `bShouldBeVisible` to keep a level loaded but out of rendering.

**Engines**

- Unity: Additive scenes with SceneManager.LoadSceneAsync / UnloadSceneAsync, or Addressables.LoadSceneAsync; set Application.backgroundLoadingPriority. Keep separate load and unload radii.
- Unreal: World Partition with streaming sources and per-grid Loading Range; Data Layers; HLOD for what is unloaded. Level Streaming Volumes for older setups.
- Godot: ResourceLoader.load_threaded_request() then load_threaded_get(); add/remove chunk scenes as children.

**VR:** A stall during a load is felt as the world freezing to the head. Loads must be fully async and leave headroom in the frame. For big transitions, fade to black or a static loading environment rather than hitching.


### Save games

*Versioned, atomic, and never corrupted*

**Spec:** Save an explicit, versioned data structure (not a dump of live objects): a version number, then only the state that matters, with stable IDs for world objects. Write to a temporary file and rename it over the old one (or keep two slots) so a crash or power loss mid-write never destroys the last good save; add a checksum. On load, migrate old versions step by step. Save asynchronously, and use the platform's save API on consoles.


**Symptoms:** opened chests or killed bosses reset after loading; a patch breaks existing saves; loading a save shows the default state for a frame before the saved state pops in; saving causes a visible hitch; a crash or power loss during save corrupts the file

**References**

- ★ [Unreal Engine C++ Save System](https://tomlooman.com/unreal-engine-cpp-save-system/) — Tom Looman, 2021. Full design and code for saving world and player state in Unreal: SaveGame-marked properties serialized to a byte array per actor, identifying actors by name, and loading before BeginPlay. Updated 2026.
- [Saving and Loading Your Game in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/saving-and-loading-your-game-in-unreal-engine) — Epic Games, 2026. The USaveGame object and the sync and async save/load functions.
- [Saving games](https://docs.godotengine.org/en/stable/tutorials/io/saving_games.html) — Godot Engine, 2026. Engine-neutral walk-through: a 'persist' group, each node serializes itself to a dictionary, JSON versus binary.
- [JSON serialization](https://docs.unity3d.com/Manual/JSONSerialization.html) — Unity, 2026. JsonUtility for turning save-data classes into JSON and back, with its limits.

**Engines**

- Unity: Plain C# save-data classes serialized with JsonUtility (or a JSON library) to Application.persistentDataPath; PlayerPrefs only for small settings. On consoles use the platform save-data API.
- Unreal: USaveGame subclass with UGameplayStatics::AsyncSaveGameToSlot / AsyncLoadGameFromSlot; mark actor properties with the SaveGame specifier and serialize them with FMemoryWriter plus FObjectAndNameAsStringProxyArchive (ArIsSaveGame = true).
- Godot: Group persistent nodes, have each return a Dictionary, write with FileAccess as JSON or with store_var for binary; ResourceSaver for Resource-based saves.

**VR:** Autosave at natural pauses rather than during action, and use async writes to avoid save hitches. Save the player's position and facing so loading does not drop them inside geometry or facing a wall. Each store has its own save service and rules (Steam Cloud on PC, Meta's cloud backup on Quest, the save-data library on PS5); test restoring a save on a second device.


### Fixed-point math

*Fractions stored in plain integers: fast on old CPUs, identical on every machine*

**Spec:** Introduce a Fixed type for all simulation state: int64 storage with 32 fractional bits (or int32 with 16 if range allows), operators +,-,* (128-bit or split multiply, then >> FRAC with rounding), / (pre-shift, check divide-by-zero), comparisons, saturating variants, and conversions from float only at load time or for display. Provide sin/cos via a 4096-entry table with interpolation, sqrt via integer Newton steps, and atan2 via table. Add unit tests that compare with double precision over the expected range and a fuzz test for overflow. Ban float in the simulation module with a lint rule.


**Symptoms:** objects teleport or wrap around when they go far from the origin; slow movement stops completely because small steps round to 0; replays diverge only between platforms or compiler settings; jittery rotation from a coarse sine table; audio crackles or clips after gain changes in integer DSP code

**References**

- ★ [DOOM source: m_fixed.c — 16.16 fixed point](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/m_fixed.c) — id Software, 1997. FixedMul and FixedDiv: 16.16 maths with FRACBITS 16, multiply through a 64-bit intermediate, and an overflow guard in FixedDiv.
- [DOOM source: tables.c — lookup tables](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/tables.c) — id Software, 1997. Precomputed finesine, finetangent and tantoangle tables replace sin and atan calls at runtime.
- [Graphics Programming Black Book, Ch. 63: Floating-Point for Real-Time 3-D](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-63.md) — Michael Abrash, 1997. Why 3D programmers used fixed point up through the 486, and why the Pentium's pipelined FPU made floating point the better choice for Quake.
- [Floating Point Determinism](https://gafferongames.com/post/floating_point_determinism/) — Glenn Fiedler, 2010. Collects what developers report about getting identical float results across machines: same compiler, same instruction set and controlled FPU settings, or switch to fixed point.
- [CMSIS-DSP](https://arm-software.github.io/CMSIS-DSP/latest/) — Arm, 2024. A widely used embedded DSP library with q7, q15 and q31 fixed-point versions of filters and transforms, the format family used in audio on chips without a fast FPU.

**Engines**

- Unity: No fixed-point type in the engine or Unity.Mathematics. Write or adopt a Fixed struct for simulation code, keep it in a separate assembly with no UnityEngine float maths, and convert to Vector3 only for rendering.
- Unreal: No engine fixed-point type. Implement one in a plain C++ module (int64 with operators), keep it out of Blueprint-exposed gameplay floats, and convert to FVector for display.
- Godot: No built-in fixed type, but GDScript ints are 64-bit, so a 32.32 or 48.16 scheme works in script; use C# or GDExtension for heavy maths and convert to Vector3 for nodes.

**VR:** Rendering in VR should stay in floats, but if a VR game uses lockstep or rollback, cross-play between Quest (ARM), PC VR (x86) and PSVR2 (x86) is exactly the case where float results can differ. Keep the shared simulation in fixed point and quantize tracked head and hand poses into it at a known precision.


## AI & navigation


### Behavior trees and utility AI

*How an NPC picks what to do next*

**Spec:** Use a behavior tree for authored, readable behavior (combat flow, bosses, scripted roles) with conditions as decorators that can abort lower-priority branches; use utility scoring where many needs compete (survival NPCs, squad tactics), with response curves per input, a bonus for the current action (~10–25 %) and a minimum time before re-deciding; log or visualize the active branch or the scores in a debug view.


**Symptoms:** NPC flips between two actions every frame; AI logic is a huge if/else nobody can change; cannot tell why the NPC chose an action; AI tick is expensive with many NPCs

**References**

- ★ [The Behavior Tree Starter Kit](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter06_The_Behavior_Tree_Starter_Kit.pdf) — Alex J. Champandard, Philip Dunstan, 2013. A practical implementation guide: node types, memory layout and event-driven ticking.
- [GDC 2005 Proceeding: Handling Complexity in the Halo 2 AI](https://www.gamedeveloper.com/programming/gdc-2005-proceeding-handling-complexity-in-the-i-halo-2-i-ai) — Damian Isla (Bungie), 2005. The talk that popularised behavior trees in games: prioritised behaviors, impulses and stimulus.
- [Improving AI Decision Modeling Through Utility Theory](https://gdcvault.com/play/1012410/Improving-AI-Decision-Modeling-Through) — Dave Mark, Kevin Dill, 2010. Response curves, scoring and normalization for utility-based AI.
- [Behavior Trees in Robotics and AI: An Introduction](https://arxiv.org/abs/1709.00084) — Michele Colledanchise, Petter Ögren, 2018. Formal treatment of behavior trees, their relation to state machines and how to design them.
- [AI for Games, 3rd ed.](https://www.routledge.com/AI-for-Games-Third-Edition/Millington/p/book/9781138483972) — Ian Millington, 2019 — *Ch. 5 Decision Making (behavior trees, utility)*. Textbook coverage of decision trees, state machines, behavior trees and goal-oriented approaches.
- [Unreal Engine AI Tutorial: Create AI with Behavior Trees](https://www.youtube.com/watch?v=tq-ULFuNyig) — Tom Looman, 2018. Practical introduction to Unreal's Behavior Tree, Blackboard, tasks and services. Skip to 3:37 for the behavior tree part.
- [Journey into Utility AI with Unreal Engine (Part 1)](https://tomlooman.com/unreal-engine-utility-ai-part1/) — Tom Looman, 2018. Why he moved from Unreal's Behavior Tree to utility scoring for some decisions, with an implementation outline. Good for the 'when a BT is the wrong tool' question.
- [Half-Life SDK: schedule.cpp](https://github.com/ValveSoftware/halflife/blob/master/dlls/schedule.cpp) — Valve, 1999. Monsters run schedules (lists of tasks); condition bits such as 'hear sound' interrupt a schedule and let the AI pick a new one.
- [Game AI Pro: Collected Wisdom of Game AI Professionals](http://www.gameaipro.com/) — Steve Rabin (ed.), 2013 — *Ch. 10 Building Utility Decisions into Your Existing Behavior Tree*. Adding utility scoring to a behavior tree instead of replacing it.

**Engines**

- Unity: Unity Behavior package (graph-based behavior trees); utility AI is usually custom code or an asset.
- Unreal: Behavior Trees + Blackboard with decorators and services; State Tree for newer projects; Utility AI via the experimental plugin or custom.
- Godot: No built-in BT; LimboAI and Beehave are the common addons.

**Technique family** (Game AI architectures trade strict designer predictability against reactive scoring and automatic multi-step planning.)

- **Finite State Machine (FSM)** (1980s →): Named states connected by explicit transition arrows; only one state runs at a time. Cost: negligible. Good: dead simple, rock-solid for animation controllers and small enemy loops. Watch out: transitions explode as states grow (spaghetti graphs).
- **Hierarchical FSM (HFSM)** (1990s →): Nest sub-states inside super-states so shared transitions (like TakeDamage) live in one parent. Cost: very low. Good: tames transition clutter while keeping FSM clarity. Watch out: still rigid when priorities change dynamically mid-action.
- **Behavior Tree (BT)** (2004 → (Halo 2)): Tree of Selector, Sequence, Decorator and Leaf tasks ticked from the root; tasks return Running, Success or Failure. Cost: low. Good: modular reusable subtrees, great visual editor debugging, industry standard. Watch out: rigid left-to-right priority can feel robotic without cooldowns or utility selectors.
- **Utility AI** (2000 → (The Sims)): Score every candidate action continuously via response curves (health, distance, ammo) and pick the highest. Cost: low–medium. Good: organic nuance and graceful trade-offs in open-ended sims and combat. Watch out: can oscillate between close scores without inertia/hysteresis bonuses.
- **GOAP / HTN Planners** (2005 → (F.E.A.R., Horizon)): Search forward/backward over preconditions and effects to assemble multi-step action plans at run time. Cost: medium. Good: emergent tactical improvisation (kick table for cover, flank, reload). Watch out: harder to author and debug when a designer wants exact scripted beats.

**VR:** In VR the player is close to NPCs and watches them for longer, so decision dithering and robotic switching are more visible; add commitment and blend animations between actions.


### Steering behaviors

*Small pushes that add up to natural movement*

**Spec:** Each step, compute the desired velocity for each behavior, subtract the current velocity, weight and add the results, and limit the total. Scale the desired speed down inside the arrival radius. Push away from neighbors closer than about two body widths. Limit the final speed, and turn the model toward its velocity slowly.


**Symptoms:** units overshoot and orbit their target; groups clump into one point; movement looks robotic on paths

**References**

- ★ [Steering Behaviors For Autonomous Characters](https://www.red3d.com/cwr/steer/gdc99/) — Craig W. Reynolds, 1999. The source: seek, flee, arrive, pursuit, evasion, wander, obstacle avoidance, path following, separation, cohesion, alignment, all from steering = desired - velocity.
- [Flocks, Herds, and Schools: A Distributed Behavioral Model](https://doi.org/10.1145/37401.37406) — Craig W. Reynolds, 1987. Boids: emergent group motion from three local rules.
- [Programming Game AI by Example](https://www.oreilly.com/library/view/programming-game-ai/9781556220784/) — Mat Buckland, 2005 — *Ch. 3 How to Create Autonomous Moving Game Agents*. Full C++ implementation of the Reynolds behaviors and how to combine them (weighted sum vs prioritised).
- [Reciprocal Velocity Obstacles for Real-Time Multi-Agent Navigation](https://doi.org/10.1109/ROBOT.2008.4543489) — Jur van den Berg, Ming Lin, Dinesh Manocha, 2008. RVO, the avoidance model behind engine crowd systems, for when separation alone causes jitter.
- [Game AI Pro: Collected Wisdom of Game AI Professionals](http://www.gameaipro.com/) — Steve Rabin (ed.), 2013 — *Ch. 21 Techniques for Formation Movement Using Steering Circles*. Steering groups in formation with turning limits.
- [The Nature of Code, 2nd ed.](https://natureofcode.com/autonomous-agents/) — Daniel Shiffman, 2024 — *Chapter 5 · Autonomous agents*. Compare desired velocity with current velocity to compute steering.

**Engines**

- Unity: NavMeshAgent handles path following and obstacle avoidance; add your own steering on top for flocking, or drive agents manually with agent.velocity.
- Unreal: UCrowdFollowingComponent (Detour Crowd) or RVO Avoidance on CharacterMovementComponent; Mass AI for large crowds.
- Godot: NavigationAgent3D with avoidance_enabled (RVO); use velocity_computed for the safe velocity.

**VR:** Enemies that steer into the player's personal space feel threatening in VR. Add a comfort radius (≈0.5–1 m) to separation from the player.


### A* pathfinding

*Find a short route around obstacles*

**Spec:** Keep the tiles to visit in a priority queue ordered by cost so far plus estimate. Use Manhattan distance for four directions and octile distance for eight. Store where each tile was reached from, stop when the goal comes out of the queue, and walk back through those links. Limit the number of searches per frame.


**Symptoms:** paths are slow to compute; units take ugly zig-zag paths; search explores the whole map

**References**

- ★ [Introduction to the A* Algorithm](https://www.redblobgames.com/pathfinding/a-star/introduction.html) — Amit Patel (Red Blob Games), 2014. Interactive build-up from BFS to Dijkstra to A*, with code. The best first read.
- [A Formal Basis for the Heuristic Determination of Minimum Cost Paths](https://doi.org/10.1109/TSSC.1968.300136) — Peter E. Hart, Nils J. Nilsson, Bertram Raphael, 1968. The original A* paper and the admissibility proof behind 'never overestimate'.
- [Heuristics (Amit's A* Pages)](http://theory.stanford.edu/~amitp/GameProgramming/Heuristics.html) — Amit Patel, 2024. Manhattan vs octile vs Euclidean, tie-breaking, and the speed vs optimality dial.
- [Online Graph Pruning for Pathfinding on Grid Maps (Jump Point Search)](https://ojs.aaai.org/index.php/AAAI/article/view/7994) — Daniel Harabor, Alban Grastien, 2011. An order of magnitude faster than A* on uniform-cost grids, with no preprocessing.
- [Game AI Pro: Collected Wisdom of Game AI Professionals](http://www.gameaipro.com/) — Steve Rabin (ed.), 2013 — *Ch. 17 Pathfinding Architecture Optimizations*. Practical speedups for A* in shipped games.

**Engines**

- Unity: AI Navigation package (NavMeshSurface, NavMeshAgent, NavMesh.CalculatePath). Grid games: your own A* with a binary heap.
- Unreal: Recast/Detour NavMesh (UNavigationSystemV1::FindPathToLocationSynchronously or async); Mass for crowds.
- Godot: NavigationServer3D / NavigationAgent3D for meshes; AStarGrid2D for grids, with diagonal_mode and heuristics built in.

**Technique family** (Graph search trades upfront precomputation and memory for faster routes across large maps or crowds.)

- **Dijkstra's algorithm** (1959): Expand the lowest-cost frontier node first until the goal is reached; no directional guess. Cost: O(E log V). Good: guaranteed shortest path; finds distances to every reachable tile at once. Watch out: explores equally away from the goal, wasting work on single-target queries.
- **A* (A-star)** (1968, SRI): Order frontier by cost-so-far g(n) plus an admissible heuristic h(n) toward the goal. Cost: far fewer nodes than Dijkstra. Good: optimal shortest path with a fraction of explored cells; standard game default. Watch out: grid A* still creates jagged paths and slows down on huge open maps. [A Formal Basis for the Heuristic Determination of Minimum Cost Paths](https://doi.org/10.1109/tssc.1968.300136)
- **Jump Point Search (JPS)** (2011): Skip symmetric empty-space grid steps by jumping straight along corridors until a forced neighbor appears. Cost: 10–30× faster than grid A*. Good: exact same shortest path as A* on uniform-cost grids with tiny open lists. Watch out: uniform-cost grids only; breaks with weighted terrain like mud or roads. [Online Graph Pruning for Pathfinding On Grid Maps](https://doi.org/10.1609/aaai.v25i1.7994)
- **NavMesh + Funnel smoothing** (2000s → (Recast/Detour)): Run A* on a coarse mesh of walkable convex polygons, then pull the path taut through portal edges. Cost: very low (hundreds vs millions of nodes). Good: smooth natural 3D routes across bridges, ramps and open rooms; modern 3D standard. Watch out: dynamic obstacles need local carving or tile rebuilds.
- **Flow fields (vector fields)** (2006 → (Supreme Commander 2)): Run one reverse Dijkstra from the goal and store a unit direction arrow in every cell for all agents to read. Cost: O(map) once, O(1) per agent. Good: scales to thousands of RTS or horde units sharing one destination. Watch out: memory grows with distinct goals; coarse around narrow doorways.

**VR:** Teleport locomotion can use the same NavMesh to validate targets, so players can't teleport into places the AI can't reach.


### Flow fields

*One map of arrows, a thousand units*

**Spec:** Use a flow field when many units share a goal: build a cost grid, compute an integration field with a Dijkstra or BFS from the goal, derive a direction per cell (pointing to the lowest-cost neighbor, with corner-cutting rules), and let each unit sample the direction with bilinear blending, combined with separation steering. Cache fields per goal, split large maps into sectors with a high-level portal graph, and update only dirty sectors.


**Symptoms:** hundreds of units each running A* stall the frame; units in a big group bunch up and get stuck on each other; a crowd follows one line in single file; pathfinding cost grows with unit count instead of with goal count; units jitter at junctions between path segments

**References**

- ★ [Crowd Pathfinding and Steering Using Flow Field Tiles](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter23_Crowd_Pathfinding_and_Steering_Using_Flow_Field_Tiles.pdf) — Elijah Emerson, 2013 — *Chapter 23*. The Supreme Commander 2 system: cost, integration and flow field tiles plus a portal graph, so thousands of units share one path solve.
- [Continuum crowds](https://doi.org/10.1145/1141911.1142008) — Adrien Treuille, Seth Cooper, Zoran Popović, 2006. The research that treats a crowd as a field: a dynamic potential field steers every agent toward its goal and around each other.
- [Flow Field Pathfinding for Tower Defense](https://www.redblobgames.com/pathfinding/tower-defense/) — Amit Patel, 2014. An interactive explanation of one breadth-first search from the goal turning into a direction for every tile.
- [Basic Flow Fields](https://howtorts.github.io/2014/01/04/basic-flow-fields.html) — How to RTS, 2014. A step-by-step Dijkstra grid, flow vectors and steering that combines with flocking, with runnable code.
- [Flow Field Pathfinding](https://leifnode.com/2013/12/flow-field-pathfinding/) — Leif Erkenbrach, 2013. Implements Emerson's cost, integration and flow pipeline and shows the integration field step by step.

**Engines**

- Unity: No built-in flow fields (NavMesh/NavMeshAgent solve per agent): build the grid with the C# Job System + Burst into a NativeArray and sample it from agents or ECS systems.
- Unreal: No built-in flow fields (Recast/Detour navmesh): compute a grid field yourself and drive agents with Mass Entity / Mass Crowd processors.
- Godot: No built-in flow fields: compute a Dijkstra/BFS integration field over a grid (TileMapLayer data or a PackedFloat32Array) and steer agents by sampling it; AStarGrid2D only solves single paths.

**VR:** Flow fields fit VR well because they keep the AI cost per frame low and steady, which matters at 72–120 Hz on Quest and PSVR2. Treat the player's play-space position as a moving goal and rebuild fields time-sliced across frames rather than all at once.


## Architecture


### Component composition over inheritance

*Build objects from small parts instead of a deep class tree*

**Spec:** Model game objects as a container plus attached components. Each component has a single responsibility, exposes a narrow interface, and finds siblings once at init (cache the reference, never search every frame). Prefer a shallow inheritance depth (at most 2 levels below the engine base class). Shared behaviors that cut across types (damageable, interactable, grabbable) are components or interfaces, not base classes. Configuration comes from data assets so designers can make variants without new classes.


**Symptoms:** a new enemy type needs copy-pasted code from two existing classes; base classes full of flags like canFly, isPickup, isDestructible; changing a base class breaks unrelated objects; one script file is thousands of lines and every bug fix touches it; designers wait on programmers for every new object variant

**References**

- ★ [Component](https://gameprogrammingpatterns.com/component.html) — Robert Nystrom, 2014. The chapter on splitting one monolithic class into independent components, with the communication options between them.
- [Evolve Your Hierarchy: Refactoring Game Entities with Components](https://cowboyprogramming.com/2007/01/05/evolve-your-heirachy/) — Mick West, 2007. First-hand account of moving Tony Hawk-era Neversoft code from a deep hierarchy to components.
- [A Data-Driven Game Object System](https://www.gamedevs.org/uploads/data-driven-game-object-system.pdf) — Scott Bilas, 2002. Dungeon Siege's component-based object system, an early shipped example of composition defined in data.
- [Introduction to components](https://docs.unity3d.com/6000.0/Documentation/Manual/Components.html) — Unity Technologies, 2024. Unity's GameObject as a container of components.
- [Components in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/components-in-unreal-engine) — Epic Games, 2024. ActorComponent, SceneComponent and PrimitiveComponent and how Actors are assembled from them.
- [Scene organization](https://docs.godotengine.org/en/stable/tutorials/best_practices/scene_organization.html) — Godot Engine contributors, 2024. Godot's guidance on composing scenes from child nodes and keeping them loosely coupled.

**Engines**

- Unity: GameObject + MonoBehaviour components. Cache GetComponent results in Awake, use [RequireComponent] for hard dependencies, and prefab variants for designer-made combinations.
- Unreal: Actor + UActorComponent/USceneComponent. Put reusable behavior (health, interaction, inventory) in components rather than deep AActor subclasses; GAS itself is delivered as a component.
- Godot: Nodes are the components: add child nodes (Area3D, a Health node with a script) and save combinations as scenes. Talk upward with signals and downward with direct calls.

**VR:** Interactables are a good fit for composition on every headset: a Grabbable, a Usable trigger action and a Haptic feedback component can be mixed onto any prop. Keep the hand/controller abstraction (Quest/standalone, PC VR runtimes via OpenXR, PSVR2) in one input component so props never ask which platform they run on.


### Event bus and observer

*Announce that something happened without knowing who cares*

**Spec:** Provide typed events (one struct per event, no string names). Local, object-owned events use direct observers (delegates/signals); cross-system events go through a typed event bus. Every subscription is tied to an owner and removed automatically when the owner is destroyed. Support both immediate dispatch and a queued mode drained once per frame at a fixed point; gameplay-to-UI/audio/analytics events default to queued. Guard against re-entrancy and log a warning if an event is raised while it is already dispatching. Add a debug window listing subscribers per event type and the last N events raised.


**Symptoms:** null reference errors from callbacks on objects that were already destroyed; a sound or achievement fires twice, or not at all, depending on load order; nobody can say what happens when the player dies without stepping through a debugger; stack overflow from an event handler that triggers the same event; memory keeps growing across level loads

**References**

- ★ [Observer](https://gameprogrammingpatterns.com/observer.html) — Robert Nystrom, 2014. The pattern, its real cost, the lapsed-listener problem and when synchronous notification hurts.
- [Event Queue](https://gameprogrammingpatterns.com/event-queue.html) — Robert Nystrom, 2014. Decoupling when an event is processed from when it is sent, plus the feedback-loop and stale-state pitfalls.
- [Unite Austin 2017 - Game Architecture with Scriptable Objects](https://www.youtube.com/watch?v=raQ3iHhE_Kk) — Ryan Hipple (Unity), 2017. Event channels as ScriptableObject assets so scenes and prefabs never reference each other.
- [Using signals](https://docs.godotengine.org/en/stable/getting_started/step_by_step/signals.html) — Godot Engine contributors, 2024. Godot's built-in observer: declaring, connecting and emitting signals.
- [Multicast Delegates in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/multicast-delegates-in-unreal-engine) — Epic Games, 2024. Unreal's one-to-many delegates, binding and broadcast.
- [Configure custom events in the Editor](https://docs.unity3d.com/6000.0/Documentation/Manual/unity-events.html) — Unity Technologies, 2024. UnityEvent: serialized, Inspector-wired callbacks.

**Engines**

- Unity: C# events/Action for code, UnityEvent for Inspector wiring, ScriptableObject event channels for cross-scene messages. Unsubscribe in OnDisable/OnDestroy; avoid anonymous lambdas you cannot remove.
- Unreal: DECLARE_DYNAMIC_MULTICAST_DELEGATE for Blueprint-visible events, native multicast delegates for C++. Gameplay Message Subsystem (Lyra) acts as a tag-based event bus. Use AddUObject/AddDynamic so bindings die with the object.
- Godot: Signals on nodes for local events; an autoload EventBus node with signals for global ones. Connections to freed objects are removed automatically, but use CONNECT_ONE_SHOT or disconnect explicitly for temporary listeners; call_deferred for queued behavior.

**VR:** Haptics, audio and UI feedback often listen to gameplay events; if they run a frame late through a queue, the delay is usually fine for UI but should stay inside about one frame for touch feedback (hand hits, grabs) on Quest/standalone, PC VR and PSVR2 alike. Route platform-specific feedback (controller haptics, PSVR2 headset rumble) through one listener so gameplay code stays platform-neutral.


### Command pattern

*Turn actions into data you can queue, undo, replay and send*

**Spec:** Route all gameplay-changing input through commands. A command is a small serializable struct with a type, target ID, parameters and the simulation tick it applies to. Input maps device actions to commands; AI and network produce the same commands. A command processor validates and executes them in tick order. For editor tools, each command implements Do and Undo (or stores a before-state) and is pushed on an undo stack; new commands clear the redo stack. Record the command stream plus initial state and RNG seed so a session can be replayed exactly.


**Symptoms:** replays slowly diverge from what happened; rebinding controls requires changing gameplay code; AI uses different code paths than the player and behaves inconsistently; undo leaves objects slightly off from where they started; network desyncs that cannot be reproduced locally

**References**

- ★ [Command](https://gameprogrammingpatterns.com/command.html) — Robert Nystrom, 2014. Input handling, actor commands, undo/redo and why commands are an object-oriented replacement for callbacks.
- [Developing Your Own Replay System](https://www.gamedeveloper.com/programming/developing-your-own-replay-system) — Cyrille Wagner, 2004. Recording inputs, delta time and RNG seeds for deterministic replays, versus saving full state.
- [Design Patterns: Elements of Reusable Object-Oriented Software](https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610) — Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides, 1994. The original catalog entry for Command (undoable operations, queuing, logging).
- [UndoRedo](https://docs.godotengine.org/en/stable/classes/class_undoredo.html) — Godot Engine contributors, 2024. A ready-made action-based undo/redo stack with do/undo methods and properties.
- [Undo](https://docs.unity3d.com/ScriptReference/Undo.html) — Unity Technologies, 2024. Editor undo by recording object state before changes, the store-the-old-value approach.

**Engines**

- Unity: Input System actions map to your own command structs; for editor tools use Undo.RecordObject. Netcode for Entities and Unity's input buffers use tick-stamped input commands (ICommandData).
- Unreal: Enhanced Input actions feed gameplay; GAS abilities act like commands with activation and cancel. Editor undo uses FScopedTransaction plus Modify(). Replays use the DemoNetDriver (records network traffic rather than commands).
- Godot: InputMap actions produce commands in _unhandled_input; UndoRedo (or EditorUndoRedoManager in plugins) for undo; store commands as Resources or Dictionaries for save and replay.

**VR:** VR input is continuous (6DoF hand poses every frame), so commands work best for discrete actions (grab, release, fire, teleport) while poses are streamed or sampled per tick. For replays and multiplayer on Quest/standalone, PC VR and PSVR2, record poses at a fixed tick rate alongside discrete commands, and keep one platform-neutral command set fed by each platform's input layer.


### Service locator and dependency injection

*How code finds audio, saves and analytics without global singletons*

**Spec:** Define each shared service as an interface (IAudio, ISaveStore, IAnalytics, IPlatform). Register concrete implementations at a single composition root at boot, chosen per platform and build type, with a null implementation as the fallback so a missing service logs once instead of crashing. Gameplay objects receive services through constructor or init injection; if the engine controls construction, resolve once in an init method and cache. No static Instance fields for gameplay services. Tests register fakes.


**Symptoms:** NullReferenceException on Instance because a scene loaded in a different order; a test or tool cannot run without starting the whole game; porting to a new platform means editing dozens of files that call platform APIs; state from the previous level leaks through a static manager; nobody knows which classes use the save system

**References**

- ★ [Service Locator](https://gameprogrammingpatterns.com/service-locator.html) — Robert Nystrom, 2014. The pattern for games, including the null service, logging decorators and scope choices.
- [Singleton](https://gameprogrammingpatterns.com/singleton.html) — Robert Nystrom, 2014. Why singletons are usually the wrong answer and what to use instead.
- [Inversion of Control Containers and the Dependency Injection pattern](https://martinfowler.com/articles/injection.html) — Martin Fowler, 2004. The article that named dependency injection and compared it directly to service locator.
- [Programming Subsystems in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/programming-subsystems-in-unreal-engine) — Epic Games, 2024. Engine-managed service objects with defined lifetimes (engine, game instance, world, local player).
- [Singletons (Autoload)](https://docs.godotengine.org/en/stable/tutorials/scripting/singletons_autoload.html) — Godot Engine contributors, 2024. Godot's global nodes, their uses and their trade-offs.
- [VContainer](https://vcontainer.hadashikick.jp/) — hadashiA, 2024. A lightweight Unity DI container built with IL2CPP and allocation cost in mind.

**Engines**

- Unity: A bootstrap scene or RuntimeInitializeOnLoadMethod as the composition root; VContainer or Zenject for DI; ScriptableObject-held services as a lighter option. Watch IL2CPP code stripping with reflection-based containers.
- Unreal: Use UGameInstanceSubsystem, UWorldSubsystem or ULocalPlayerSubsystem instead of static singletons; they are created and destroyed with their owner and fetched via GetSubsystem<T>(). Online services go through the Online Subsystem interfaces.
- Godot: Autoloads act as a service locator; keep them thin and hand references to scenes in an init method or via exported properties. Use platform checks (OS.has_feature) at the autoload to pick implementations.

**VR:** VR games target several runtimes and stores (Quest/standalone, PC VR via SteamVR/OpenXR, PSVR2), each with its own entitlement, achievements, save and haptics APIs. Put each behind an interface registered at boot so gameplay code is identical across platforms, and give every service a null version so the game still runs in the editor without a headset.


### Data-driven design

*Numbers and content live in data files, not in code*

**Spec:** Define each content type with a schema (fields, types, ranges, references) as an engine data asset or a typed record imported from a spreadsheet/JSON. Code reads only from these definitions; no tuning numbers in code. Runtime instances hold a reference to their definition plus their own mutable state; never write to shared definitions at runtime. Validate all data on import and in CI (ranges, missing references, duplicate IDs) and fail with the asset name and field. Support hot reload in development. Give every definition a stable ID used by saves and networking.


**Symptoms:** every balance change needs a programmer and a rebuild; the same numbers appear as magic constants in many scripts; a value tweaked in Play Mode is still changed after stopping (Unity); saves break when an item is renamed; a broken data row is found only when a player reaches that content

**References**

- ★ [Type Object](https://gameprogrammingpatterns.com/type-object.html) — Robert Nystrom, 2014. One class plus data records per breed; the core pattern behind data-driven content.
- [A Data-Driven Game Object System](https://www.gamedevs.org/uploads/data-driven-game-object-system.pdf) — Scott Bilas, 2002. Dungeon Siege's content defined in data templates, with lessons on tools and validation.
- [ScriptableObject](https://docs.unity3d.com/6000.1/Documentation/Manual/class-ScriptableObject.html) — Unity Technologies, 2025. Unity's data asset type and how changes persist in the editor versus at runtime.
- [Data Driven Gameplay Elements in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/data-driven-gameplay-elements-in-unreal-engine) — Epic Games, 2024. Data Tables and Curve Tables imported from CSV/JSON.
- [Resources](https://docs.godotengine.org/en/stable/tutorials/scripting/resources.html) — Godot Engine contributors, 2024. Custom Resource classes as typed, saveable data containers.
- [Unite Austin 2017 - Game Architecture with Scriptable Objects](https://www.youtube.com/watch?v=raQ3iHhE_Kk) — Ryan Hipple (Unity), 2017. Designer-editable variables and data assets in a shipped Unity project.

**Engines**

- Unity: ScriptableObjects for definitions, Addressables for loading them; OnValidate and editor tests for validation. Treat ScriptableObjects as read-only at runtime; copy into instance state.
- Unreal: UPrimaryDataAsset for definitions (works with the Asset Manager for async loading), Data Tables and Curve Tables from CSV/JSON for tabular numbers; IsDataValid for validation.
- Godot: Custom Resource scripts with @export fields, saved as .tres; resource_local_to_scene or duplicate() when an instance must change its copy.

**VR:** VR builds often need per-platform tuning: lower particle counts or draw distance on Quest/standalone than on PC VR or PSVR2, and comfort defaults (snap turn angles, vignette strength). Keep these in data per platform profile so the same gameplay code ships everywhere and testers can tune in-headset with hot reload instead of rebuilding.


### Update order and tick groups

*Who runs first each frame decides whether things lag a frame behind*

**Spec:** Define explicit update phases: Input, PreSimulation, FixedSimulation (physics, 0..n steps), Simulation, Animation/IK, PostAnimation (attachments, weapons on hands), Camera, UI, Render. Every system declares its phase and any dependency on other systems; the scheduler sorts by phase then dependency. Things that follow other things (cameras, held items, UI anchors) run after what they follow. Prefer a few manager-driven loops over thousands of per-object update callbacks. Add a debug overlay that prints the resolved order.


**Symptoms:** camera or held object jitters while moving even at high frame rate; a weapon visibly lags one frame behind the hand; behavior differs between editor and build, or between runs; physics objects stutter against a smoothly moving camera; the profiler shows many small Update calls taking a large share of the frame

**References**

- ★ [Update Method](https://gameprogrammingpatterns.com/update-method.html) — Robert Nystrom, 2014. Per-object update, its ordering pitfalls and modifying the object list during update.
- [Game Loop](https://gameprogrammingpatterns.com/game-loop.html) — Robert Nystrom, 2014. The frame structure that update phases live in, including fixed steps and interpolation.
- [Event function execution order](https://docs.unity3d.com/6000.0/Documentation/Manual/execution-order.html) — Unity Technologies, 2024. The full Unity frame order: FixedUpdate, Update, animation, LateUpdate, rendering.
- [Actor Ticking in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/actor-ticking-in-unreal-engine) — Epic Games, 2024. Tick groups, tick dependencies and what is safe to read in each group.
- [Idle and Physics Processing](https://docs.godotengine.org/en/stable/tutorials/scripting/idle_and_physics_processing.html) — Godot Engine contributors, 2024. _process vs _physics_process and when each runs.
- [10000 Update() calls](https://unity.com/blog/engine-platform/10000-update-calls) — Valentin Simonov, 2015. Measured overhead of engine-called Update methods versus one manager looping over objects.
- [System groups](https://docs.unity3d.com/Packages/com.unity.entities@1.3/manual/systems-update-order.html) — Unity Technologies, 2024. Explicit ECS ordering with system groups and UpdateBefore/UpdateAfter attributes.

**Engines**

- Unity: Movement in Update or FixedUpdate, cameras and attachments in LateUpdate; [DefaultExecutionOrder] for the few scripts that must run early; PlayerLoop API to insert custom phases; Entities uses system groups with [UpdateBefore]/[UpdateAfter].
- Unreal: Set PrimaryActorTick.TickGroup per actor/component and AddTickPrerequisiteActor/Component for dependencies. Cameras update after pawns in the player camera manager; disable ticking on actors that do not need it.
- Godot: Use _physics_process for movement and physics, _process for visuals; process_priority and process_physics_priority (lower runs first) to order nodes. Cameras that follow can use physics interpolation in Godot 4.

**VR:** In VR the headset and controller poses are updated late in the frame (late latching or a pre-render pose update) on Quest/standalone, PC VR and PSVR2. Anything attached to hands or head (held items, hand UI, laser pointers) must read the pose after that update, or it will visibly lag or swim against the hand. Keep physics-driven hands in the fixed step and rendering-only attachments after the final pose.


### Entity Component System (ECS)

*Entities are IDs, components are plain data, systems are loops*

**Spec:** Implement an archetype-style ECS: entities are 32-bit index + 32-bit generation IDs; each archetype owns a table with one tightly packed array per component type plus an entity array; a query caches the list of matching archetypes and iterates their arrays linearly. Structural changes (add/remove component, create/destroy) during iteration go into a command buffer that is played back at a sync point after the system finishes. Systems declare read/write access per component so a scheduler can run non-conflicting systems in parallel. Ship a debug view listing archetypes, entity counts and per-system time.


**Symptoms:** frame time grows linearly with unit count and the profiler shows cache misses in Update calls; thousands of near-identical objects each with their own script and Update; hitches when many entities change type at once (adding/removing components); crashes or skipped entities when systems destroy things while iterating; stale handle bugs: a dead enemy's ID now controls a newly spawned one

**References**

- ★ [ECS FAQ: Frequently asked questions about Entity Component Systems](https://github.com/SanderMertens/ecs-faq) — Sander Mertens, 2019. Clear definitions plus the archetype vs sparse-set vs bitset storage comparison, listing which engines use which.
- [Overwatch Gameplay Architecture and Netcode](https://www.gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and) — Timothy Ford, 2017. A shipped competitive shooter built on ECS; shows how systems, singleton components and netcode fit together.
- [Overwatch Gameplay Architecture and Netcode](https://www.youtube.com/watch?v=W3aieHjyNvw) — Timothy Ford (GDC), 2017. Free recording of the same talk.
- [Archetypes concepts](https://docs.unity3d.com/Packages/com.unity.entities@1.3/manual/concepts-archetypes.html) — Unity Technologies, 2024. How Unity stores entities with the same component set in 16 KiB chunks, and why structural changes cost a move.
- [Overview of Mass Entity in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/overview-of-mass-entity-in-unreal-engine) — Epic Games, 2024. Unreal's archetype-based ECS (fragments, processors) used for crowds and traffic.
- [ECS](https://bevy.org/learn/quick-start/getting-started/ecs/) — Bevy contributors, 2024. Short, readable introduction to entities, components, systems and queries in an engine that is ECS all the way down.
- [Data Locality](https://gameprogrammingpatterns.com/data-locality.html) — Robert Nystrom, 2014. Why contiguous arrays beat pointer chasing; the cache argument behind ECS.

**Engines**

- Unity: Unity Entities (DOTS) with Burst and the Job System; author in GameObjects and bake to entities via subscenes. Use IJobEntity or SystemAPI.Query; use EntityCommandBuffer for structural changes. Keep MonoBehaviours for one-off objects and UI.
- Unreal: Mass Entity plugin (MassEntity, MassGameplay): fragments are components, processors are systems, used by City Sample crowds and traffic. For gameplay actors, the regular Actor/Component model is still the default.
- Godot: No built-in ECS. Use servers directly (PhysicsServer3D, RenderingServer with MultiMesh) for thousands of things, or a GDExtension wrapper around flecs or EnTT. For most Godot games, nodes plus pooling are enough.

**VR:** VR has a hard frame budget (72-90 Hz on Quest/standalone, 90-144 Hz on PC VR, 90-120 Hz on PSVR2), so ECS is useful for crowds, debris and projectiles, especially on standalone mobile CPUs. Keep the player rig, hands and grabbed objects in the regular object model: they are few and need tight per-frame ordering with tracking data.


### Data-oriented design and ECS

*Lay out data the way the loop reads it*

**Spec:** When a system updates thousands of similar things per frame, store the fields it needs in contiguous arrays (or ECS components grouped by archetype), iterate linearly, keep hot and cold data apart, avoid per-element allocation and virtual dispatch, and use the engine's job system and burst/SIMD compilation for the loop. Profile cache misses and time per entity before and after; keep ordinary object code for one-off gameplay logic.


**Symptoms:** frame time grows linearly with entity count even when nothing happens; the profiler shows cache misses and pointer chasing in Update loops; thousands of MonoBehaviour/Actor ticks dominate the frame; hard to multithread because every object touches every other; adding a feature means deep inheritance changes

**References**

- ★ [Data-Oriented Design and C++](https://www.youtube.com/watch?v=rX0ItVEVjHc) — Mike Acton (Insomniac Games), 2014. The talk that popularized DOD: the data and its transforms are the program, so design for how the hardware reads memory.
- [Data-Oriented Design: Software Engineering for Limited Resources and Short Schedules](https://www.dataorienteddesign.com/dodbook/) — Richard Fabian, 2018 — *Whole book (free HTML edition)*. Already cited per concept; listed here so it shows in the library.
- [Data-Oriented Design (Or Why You Might Be Shooting Yourself in The Foot With OOP)](https://gamesfromwithin.com/data-oriented-design) — Noel Llopis, 2009. A short, early explanation of why object-per-thing code is slow on modern CPUs and how batching by data fixes it.
- ['Overwatch' Gameplay Architecture and Netcode](https://gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and) — Timothy Ford (Blizzard), 2017. A shipped ECS: components as pure data, systems as behavior, and how that made the netcode simpler.
- [Entities overview](https://docs.unity3d.com/Packages/com.unity.entities@1.3/manual/index.html) — Unity Technologies, 2024. Archetypes, chunks, components and systems: a production ECS with a cache-friendly layout you can try right away.
- [V Rising: Behind the vampire realm built on 1,600 ECS systems](https://unity.com/resources/stunlock-studios-v-rising) — Unity Technologies / Stunlock Studios, 2024. A shipped PC and PS5 game built on DOTS, with subscene baking and tools so non-programmers could work in the ECS codebase.
- [Project Orion: C++ Co-op Action Roguelike in Unreal Engine 5](https://tomlooman.com/unreal-engine-sample-game-action-roguelike/) — Tom Looman, 2026. Small, readable data-oriented examples inside an actor-based game: thousands of coin pickups stored as plain arrays and drawn with one InstancedStaticMeshComponent (`URoguePickupSubsystem`), and data-oriented projectiles updated in a subsystem tick instead of as actors.

**Engines**

- Unity: Entities (IComponentData, ISystem, SystemAPI.Query, archetype chunks), Burst compiler, C# Job System with NativeArray/NativeList.
- Unreal: Mass Entity framework (fragments, tags, UMassProcessor, archetypes); Mass Crowd/Mass AI for large agent counts.
- Godot: No ECS: go straight to servers (RenderingServer, PhysicsServer3D), MultiMeshInstance3D and Packed*Array buffers to process data in flat arrays instead of per-node _process.

**VR:** VR has to render two views at 72–120 Hz (11 ms or less per frame), so moving simulation (crowds, debris, physics props) into tight data-oriented jobs often decides whether a scene holds frame rate on Quest. Keep per-hand and per-eye data in flat arrays too, because the same transforms run twice.


## 3D graphics


### Normals

*The direction a surface points*

**Spec:** Read the normal from every ground and collision query. Treat a surface as walkable when the dot product of the normal and the up axis is at least the cosine of the steepest allowed slope, 0.71 for 45 degrees. Reflect velocity around the normal for bounces, and remove the part of the velocity that points into it for wall slides.


**Symptoms:** bounces go the wrong way; character can walk up walls or slides off gentle slopes; lighting looks faceted or inverted

**References**

- ★ [Mathematics for 3D Game Programming and Computer Graphics, 3rd ed.](https://mathfor3dgameprogramming.com/) — Eric Lengyel, 2011 — *Ch. 1–2 Vectors and transforms (normal transformation by the inverse transpose)*. Why normals transform differently from positions under non-uniform scale, the bug behind most broken lighting after scaling.
- [Illumination for Computer Generated Pictures](https://doi.org/10.1145/360825.360839) — Bui Tuong Phong, 1975. Interpolating normals across a face, the basis of smooth shading.
- [Weights for Computing Vertex Normals from Facet Normals](https://doi.org/10.1080/10867651.1999.10487501) — Nelson Max, 1999. How to weight face normals when building vertex normals, which is why some imported meshes shade badly.
- [Real-Time Collision Detection](https://realtimecollisiondetection.net/) — Christer Ericson, 2004 — *§3.6 Planes, §5.1 Closest-point computations*. Using plane normals for side tests, distances and response.
- [Foundations of Game Engine Development, Volume 1: Mathematics](https://foundationsofgameenginedev.com/) — Eric Lengyel, 2016 — *§3.2 Normal Vectors*. Why normals must be transformed by the inverse transpose, shown properly.

**Engines**

- Unity: RaycastHit.normal / ContactPoint.normal; Vector3.Reflect. CharacterController.slopeLimit (degrees) and Rigidbody ground checks: `Vector3.Dot(n, Vector3.up) > 0.7f`.
- Unreal: FHitResult::ImpactNormal (surface) vs Normal (of the swept shape). CharacterMovementComponent::SetWalkableFloorAngle (default ≈44.77°). FMath::GetReflectionVector.
- Godot: CharacterBody3D.floor_max_angle, is_on_floor(), get_floor_normal(). Vector3.bounce()/reflect().

**VR:** Walkable-slope rules matter for artificial locomotion and teleport targets: validate the teleport hit normal so players can't land on walls.


### Fragment shader

*A small program that colors one pixel at a time*

**Spec:** Write the effect as a function of the UV coordinate and a time value. Pass speed, scale and colors in as uniforms so an artist can change them without a recompile. Keep UVs in 0 to 1, animate by offsetting them, and use smoothstep where a hard edge would show jagged pixels.


**Symptoms:** effect needs per-pixel animation (dissolve, scrolling, tint); GPU time dominated by pixel cost; effect looks different at other resolutions

**References**

- ★ [The Book of Shaders](https://thebookofshaders.com/) — Patricio Gonzalez Vivo, Jen Lowe, 2015 — *Chapters 1–11 (Getting started → Noise)*. Best interactive way to learn to think per pixel: shaping functions, color, shapes, patterns, noise.
- [Inigo Quilez — Articles](https://iquilezles.org/articles/) — Inigo Quilez, 2024. Reference implementations of SDFs, smooth min, palettes, noise derivatives and other building blocks of procedural shaders.
- [Shade Trees](https://doi.org/10.1145/964965.808602) — Robert L. Cook, 1984. The paper that turned shading into a programmable expression tree, the ancestor of both shader languages and node graphs.
- [An Image Synthesizer](https://doi.org/10.1145/325165.325247) — Ken Perlin, 1985. Introduced per-pixel procedural shading languages and noise as an artistic primitive.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) — Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018 — *Ch. 3 The Graphics Processing Unit, Ch. 5 Shading Basics*. How fragments are generated, quad shading and derivatives, and why branches and texture reads cost what they do.

**Engines**

- Unity: Shader Graph (URP/HDRP) or hand-written HLSL `frag` in a ShaderLab pass. Expose tunables as Material properties.
- Unreal: Material Editor (pixel inputs) or a Custom node with HLSL. Use Material Instances to tune parameters without recompiling.
- Godot: `shader_type spatial;` or `canvas_item;` with a `fragment()` function; tunables are `uniform` with hints.

**VR:** Pixel cost is paid for two eyes at high resolution (panels of 2064×2208 per eye on Quest 3, 2000×2040 on PSVR2, 1440×1600 on Valve Index), on a mobile GPU in standalone headsets. Use fixed foveated rendering (Quest, most PC runtimes) or eye-tracked foveation where available (PSVR2, Quest Pro, Varjo), avoid screen-space UV effects (they don't line up in stereo), and profile on each target device.


### Quaternions

*Rotation without the strange detours*

**Spec:** Store orientation as a unit quaternion. Combine turns by multiplying, in the order your engine documents. Blend with slerp, and flip the sign of one side when the dot product is negative, or the object turns the long way round. Normalize after many small updates. Show angles to people and convert on the way in and out.


**Symptoms:** rotation flips or spins the long way when interpolating; gimbal lock at ±90° pitch; accumulated rotations drift and skew

**References**

- ★ [Visualizing quaternions (interactive explorable)](https://eater.net/quaternions) — Ben Eater, Grant Sanderson (3Blue1Brown), 2018. The quickest way to get an intuition for what a unit quaternion is and why multiplication composes rotations.
- [Animating Rotation with Quaternion Curves](https://doi.org/10.1145/325165.325242) — Ken Shoemake, 1985. Introduced quaternions to computer graphics and defined slerp.
- [Quaternions, Interpolation and Animation (DIKU-TR-98/5)](https://web.mit.edu/2.998/www/QuaternionReport1.pdf) — Erik B. Dam, Martin Koch, Martin Lillholm, 1998. Thorough free treatment of slerp, squad and the double-cover (q and -q) issue behind 'take the short way'.
- [Understanding Slerp, Then Not Using It](http://number-none.com/product/Understanding%20Slerp,%20Then%20Not%20Using%20It/) — Jonathan Blow, 2004. When normalized lerp (nlerp) is the better, cheaper choice, which it often is in animation blending.
- [Mathematics for 3D Game Programming and Computer Graphics, 3rd ed.](https://mathfor3dgameprogramming.com/) — Eric Lengyel, 2011 — *Ch. 4 Transforms — §4.6 Quaternions*. Derivations of conversion to/from matrices and Euler angles.
- [Foundations of Game Engine Development, Volume 1: Mathematics](https://foundationsofgameenginedev.com/) — Eric Lengyel, 2016 — *§2.7 Quaternions*. Quaternions derived and used for rotation, with conversion to and from matrices.

**Engines**

- Unity: Quaternion.Slerp/Lerp already take the short path. Quaternion.Angle, Quaternion.LookRotation. Avoid feeding back transform.eulerAngles each frame.
- Unreal: FQuat (math) vs FRotator (Euler, editor-facing). FQuat::Slerp, FQuat::FindBetweenNormals. Combine with `A * B` (applies B first).
- Godot: Quaternion.slerp(); Basis.get_rotation_quaternion(). Node3D.quaternion property.

**VR:** Every tracked pose (HMD, controllers) is a quaternion. Smooth or predict poses in quaternion space and never round-trip through Euler angles: the head goes past ±90° pitch more often than you would expect.


### Billboarding

*A flat picture that always turns to face you*

**Spec:** For labels, copy the camera's world rotation to the quad after the camera has moved this frame. For trees and character sprites, take the direction to the camera, remove its vertical part and turn around the up axis only. In VR, turn toward the head position and ignore head roll.


**Symptoms:** health bars or name tags unreadable from some angles; trees made of quads look flat or turn edge-on; sprites roll strangely

**References**

- ★ [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) — Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018 — *§13.6 Billboarding (screen-aligned, world-oriented, axial), §13.6.2 Impostors*. Defines each billboard type and when to use which; the axial case covers trees and the world-oriented case covers text.
- [Octahedral Impostors](https://shaderbits.com/blog/octahedral-impostors) — Ryan Brucks, 2018. The modern step beyond billboards for distant props: capture many views into an atlas and blend between them.
- [Billboard Renderer component](https://docs.unity3d.com/Manual/class-BillboardRenderer.html) — Unity, 2024. Engine-side billboarding used for SpeedTree-style distant trees.
- [DOOM source: r_things.c — sprite rotations](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/r_things.c) — id Software, 1997. Picks one of 8 sprite rotations from the angle between viewer and monster, faking 3D characters with 2D images.

**Engines**

- Unity: Simplest: `transform.rotation = cam.transform.rotation` in LateUpdate. Axial: rotate only around Y. Particles: Renderer > Render Mode = Billboard / Vertical Billboard.
- Unreal: MaterialBillboardComponent, or camera-facing via World Position Offset in the material. Niagara sprites have Facing Mode and Alignment options.
- Godot: BaseMaterial3D `billboard_mode` (Enabled / Y-Billboard / Particle). Label3D and Sprite3D have a `billboard` property.

**VR:** Face the camera POSITION (look-at), not the camera rotation, or labels roll when the player tilts their head. Stereo shows that billboards are flat within a few meters, so use real meshes or impostors for anything near.


### Z-fighting

*Flicker where two surfaces share the same depth*

**Spec:** Push the camera's near plane out until something close to the player gets clipped, then come back a little. Do this before shortening the far plane, which matters far less. Delete hidden duplicate faces. For decals, use the renderer's depth bias, or lift them a few millimeters along the surface normal. For very large worlds, use a reversed floating-point depth buffer.


**Symptoms:** two surfaces flicker where they overlap; decals or coplanar faces flicker in stripes; distant geometry shimmers when the camera moves; flicker gets worse far from the camera

**References**

- ★ [Depth Precision Visualized](https://developer.nvidia.com/content/depth-precision-visualized) — Nathan Reed (NVIDIA), 2015. Graphs showing where float/int depth precision goes, and why reversed-Z with a float depth buffer nearly removes the problem. Read this before touching near/far planes.
- [Tightening the Precision of Perspective Rendering](https://doi.org/10.1080/2151237X.2012.649987) — Paul Upchurch, Mathieu Desbrun, 2012. The formal analysis behind reversed-Z and infinite far planes; shows which matrix forms lose bits.
- [Optimal Depth Buffer for Low-Cost Graphics Hardware](https://doi.org/10.1145/311534.311579) — Eugene Lapidous, Guofang Jiao, 1999. Origin of the complementary (reversed) depth idea for floating-point buffers.
- [Maximizing Depth Buffer Range and Precision](https://outerra.blogspot.com/2012/11/maximizing-depth-buffer-range-and.html) — Brano Kemen (Outerra), 2012. Logarithmic depth versus reversed float depth for planet-scale scenes, with shader code.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) — Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018 — *§4.7.2 Perspective Projection, §23.7 Depth Culling, Testing, and Buffers*. How the projection matrix maps z, and how hardware stores and compresses depth.
- [Foundations of Game Engine Development, Volume 2: Rendering](https://foundationsofgameenginedev.com/) — Eric Lengyel, 2019 — *§6.3 Projection Matrices*. Infinite and reversed projection matrices and their effect on depth precision.

**Engines**

- Unity: URP/HDRP already use reversed-Z on D3D11/12, Vulkan, Metal and consoles. Raise Camera.nearClipPlane first. For decals use the Decal Projector, or `Offset -1, -1` in a custom shader.
- Unreal: Reversed-Z with an infinite far plane is the default. Near plane is Project Settings > Engine > General > Near Clip Plane (r.SetNearClipPlane). Use Deferred Decals or DBuffer decals, not coplanar meshes.
- Godot: Camera3D.near/far. Godot 4.3+ uses reversed-Z. For coplanar meshes, use Decal nodes or `render_priority` with depth tests off for overlays.

**VR:** Each eye can flicker differently, so z-fighting reads as shimmer and eye strain, not as a stripe pattern. Keep near ≈ 0.05–0.1 m (hands still need to render close up), rely on reversed-Z, and never ship coplanar trim in a play space.


### Anti-aliasing

*Smooth edges without blurring everything*

**Spec:** In VR use 4× MSAA (forward rendering) and keep thin geometry and specular highlights under control; on flat screens with deferred rendering use TAA or the engine's temporal upscaler with a sharpening pass and motion vectors on everything that moves; never stack several AA methods; check thin geometry (fences, wires, foliage) in motion, not in screenshots.


**Symptoms:** jagged, crawling edges when the camera moves; thin wires and fences flicker; image is blurry or ghosts behind moving objects; foliage shimmers

**References**

- ★ [SMAA: Enhanced Subpixel Morphological Antialiasing](https://doi.org/10.1111/j.1467-8659.2012.03014.x) — Jorge Jimenez, Jose I. Echevarria, Tiago Sousa, Diego Gutierrez, 2012. Morphological AA done well, and how it combines with MSAA and temporal supersampling.
- [A Survey of Temporal Antialiasing Techniques](https://doi.org/10.1111/cgf.14018) — Lei Yang, Shiqiu Liu, Marco Salvi, 2020. How TAA works, why it ghosts and blurs, and the fixes used in shipped engines.
- [High Quality Temporal Supersampling](https://advances.realtimerendering.com/s2014/index.html) — Brian Karis (Epic Games), 2014. Unreal's TAA: jitter, history reprojection and neighborhood clamping.
- [FXAA](https://developer.download.nvidia.com/assets/gamedev/files/sdk/11/FXAA_WhitePaper.pdf) — Timothy Lottes (NVIDIA), 2009. The cheap post-process filter that made AA possible on deferred renderers.
- [Nvidia DLSS 2.0 vs. TAA In Unreal Engine 4](https://www.youtube.com/watch?v=JSub3PQz76M) — Tom Looman, 2021. Short visual comparison of temporal AA against DLSS in motion; companion video to his DLSS article.
- [Improved Alpha-Tested Magnification for Vector Textures and Special Effects](https://cdn.fastly.steamstatic.com/apps/valve/2007/SIGGRAPH2007_AlphaTestedMagnification.pdf) — Chris Green, 2007. Store a distance field in a low-res texture's alpha, then alpha-test it: sharp text and decals from tiny textures, plus cheap outlines and glows.
- [Filtering Approaches for Real-Time Anti-Aliasing](http://www.iryoku.com/aacourse/) — Jorge Jimenez, Diego Gutierrez, Jason Yang, Alexander Reshetov, Timothy Lottes, Tiago Sousa et al., 2011. Slides from the authors of MLAA, FXAA, SMAA, DLAA and the console AA variants, side by side with costs.

**Engines**

- Unity: URP: MSAA on the pipeline asset (forward), FXAA/SMAA/TAA on the camera; Unity 6 STP for temporal upscaling + AA.
- Unreal: r.AntiAliasingMethod: 4 TSR (default), 2 TAA, 1 FXAA, 3 MSAA (forward renderer only, typical for VR), 5 SMAA (experimental since UE 5.7; r.Mobile.AntiAliasing=5 on mobile).
- Godot: Project Settings → Rendering → Anti Aliasing: MSAA 2D/3D, Screen Space AA (FXAA/SMAA), TAA.

**Technique family** (Anti-aliasing methods differ in where they find the missing detail: more samples, smarter edge filters, or previous frames.)

- **SSAA (supersampling)** (always available): Render at a higher resolution and average down. Cost: very high (4× pixels for 2×2). Good: fixes every kind of aliasing, the reference. Watch out: rarely affordable. [A Survey of Temporal Antialiasing Techniques](https://doi.org/10.1111/cgf.14018)
- **MSAA** (1990s hardware →): Several coverage samples per pixel at triangle edges, shaded once per pixel. Cost: medium on forward renderers, high with deferred. Good: clean, stable geometry edges; cheap on tile-based mobile GPUs (the VR default). Watch out: does nothing for shader or texture aliasing; awkward with deferred G-buffers. [RealityEngine graphics](https://doi.org/10.1145/166117.166131)
- **FXAA** (2009, NVIDIA): One post-process pass that finds high-contrast edges in the final image and blurs along them. Cost: very low. Good: drop-in, works on any renderer. Watch out: softens textures and text; edges still crawl in motion. [FXAA](https://developer.download.nvidia.com/assets/gamedev/files/sdk/11/FXAA_WhitePaper.pdf)
- **SMAA** (2012): Morphological edge detection that recognizes edge shapes (L, Z, U patterns) and blends with precomputed areas; optional temporal and MSAA modes. Cost: low. Good: sharper than FXAA, keeps text crisp. Watch out: single-frame modes still shimmer on sub-pixel detail. [SMAA: Enhanced Subpixel Morphological Antialiasing](https://doi.org/10.1111/j.1467-8659.2012.03014.x)
- **TAA** (2014 →): Jitter the camera by a sub-pixel offset every frame and blend with the reprojected history, clamping history to the current neighborhood. Cost: low. Good: handles shader and specular aliasing; the base for upscalers. Watch out: blur, ghosting on moving and disoccluded pixels, needs motion vectors. [High Quality Temporal Supersampling](https://advances.realtimerendering.com/s2014/index.html)
- **ML upscalers (DLSS, FSR, XeSS)** (2020 →): Temporal accumulation at a lower internal resolution, with a trained network (DLSS, XeSS) or hand-tuned heuristics (FSR 2/3) deciding what history to keep. Cost: low, and saves cost through lower internal resolution. Good: anti-aliasing and upscaling in one pass. Watch out: vendor and hardware support differ; artifacts on particles and fast motion. [Nvidia DLSS 2.0 vs. TAA In Unreal Engine 4](https://www.youtube.com/watch?v=JSub3PQz76M)

**VR:** VR uses forward rendering with 4× MSAA (Quest, PSVR2) because temporal AA blurs and ghosts with head motion; tile-based mobile GPUs resolve MSAA almost for free.

**Why it works (brain):** People can detect misalignments of a few arcseconds (hyperacuity), much finer than the spacing of foveal cones. The stair steps on an aliased edge are therefore visible even when individual pixels are too small to see. — [Spatial configurations for visual hyperacuity](https://doi.org/10.1016/0042-6989(77)90069-4), Gerald Westheimer, Suzanne P. McKee, 1977


### Shadow maps

*A depth picture from the light*

**Spec:** Use cascaded shadow maps for the sun (3–4 cascades fitted to the view, stabilised against camera rotation), a small constant depth bias plus slope-scaled bias and a normal offset of ~1 texel, PCF or a similar soft filter, and tune bias against the worst case: grazing light on flat ground and thin objects touching the floor.


**Symptoms:** stripes or moiré on lit surfaces (shadow acne); shadows float away from objects (peter-panning); blocky, jagged shadow edges; shadow edges shimmer when the camera turns

**References**

- ★ [Casting Curved Shadows on Curved Surfaces](https://doi.org/10.1145/965139.807402) — Lance Williams, 1978. The original shadow-map paper: render depth from the light and compare.
- [Common Techniques to Improve Shadow Depth Maps](https://learn.microsoft.com/en-us/windows/win32/dxtecharts/common-techniques-to-improve-shadow-depth-maps) — Microsoft, 2020. Acne, peter-panning, slope-scaled bias, fitting the light frustum and filtering, with diagrams.
- [Cascaded Shadow Maps](https://learn.microsoft.com/en-us/windows/win32/dxtecharts/cascaded-shadow-maps) — Microsoft, 2020. Splitting the view into cascades, fitting and stabilising them.
- [Shadow Mapping](https://learnopengl.com/Advanced-Lighting/Shadows/Shadow-Mapping) — Joey de Vries, 2016. A step-by-step implementation that shows acne, bias, peter-panning and PCF in pictures.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) — Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018 — *Ch. 7 Shadows*. Shadow maps, biasing, filtering (PCF, PCSS, VSM) and cascades.
- [Real-World UE5 Optimization: Lighting & Shadows](https://www.youtube.com/watch?v=1uFR9lXrpyQ) — Tom Looman, 2026. Production audit of lighting and shadows in Far Far West (UE 5.8): Virtual Shadow Map invalidations, the Shadow Casters view mode, light draw distance and scalability.
- [GPU Profiling & Optimization in Unreal Engine 5 “Far Far West”](https://tomlooman.com/unreal-engine-optimization-farfarwest/) — Tom Looman, 2026. Written companion: GPU profiling CVars, Nanite masked foliage, WPO disable distance, and why distance-field shadows were turned off where Virtual Shadow Maps already cover distant shadows (`r.DistanceFieldShadowing 0`).
- [GPU Gems: Programming Techniques, Tips, and Tricks for Real-Time Graphics](https://developer.nvidia.com/gpugems/gpugems/contributors) — Randima Fernando (ed.), 2004 — *Ch. 11 Shadow Map Antialiasing; Ch. 12 Omnidirectional Shadow Mapping*. Percentage-closer filtering for soft edges and cube shadow maps for point lights.
- [GPU Gems 3](https://developer.nvidia.com/gpugems/gpugems3/contributors) — Hubert Nguyen (ed.), 2007 — *Ch. 10 Parallel-Split Shadow Maps on Programmable GPUs; Ch. 8 Summed-Area Variance Shadow Maps*. Splitting the view frustum into cascades, and filterable shadow maps for soft edges.
- [Foundations of Game Engine Development, Volume 2: Rendering](https://foundationsofgameenginedev.com/) — Eric Lengyel, 2019 — *§8.3 Shadow Maps (2D, cube, cascaded, depth offset)*. All three common shadow-map types plus depth offset to fight acne.
- [Real-Time Shadows](https://www.routledge.com/Real-Time-Shadows/Eisemann-Schwarz-Assarsson-Wimmer/p/book/9781568814384) — Elmar Eisemann, Michael Schwarz, Ulf Assarsson, Michael Wimmer, 2011 — *Ch. Shadow Map Aliasing; Ch. Shadow Map Sampling; Ch. Filtered Hard Shadows*. Why shadow maps alias, how to place samples (cascades, warping) and how to filter edges.

**Engines**

- Unity: Light → Shadows: Depth Bias, Normal Bias; URP asset: Cascade Count, Shadow Resolution, Soft Shadows.
- Unreal: Virtual Shadow Maps (default with Nanite) or cascaded shadow maps; Shadow Bias / Shadow Slope Bias per light. For VSM cost, find invalidations with the Shadow Casters view mode and cut moving casters and WPO (World Position Offset Disable Distance).
- Godot: DirectionalLight3D: shadow_bias, shadow_normal_bias, directional_shadow_mode (PSSM 2/4 splits).

**Technique family** (All of these start from Williams' depth map; the variants fight the same two problems, aliasing and hard edges.)

- **Basic shadow map** (1978): Render depth from the light, then compare each pixel's distance to the light against it. Cost: one extra depth pass per light. Good: simple, works with any geometry. Watch out: jagged edges, acne and peter-panning without bias tuning. [Casting Curved Shadows on Curved Surfaces](https://doi.org/10.1145/965139.807402)
- **PCF** (1987): Do the depth comparison at several nearby texels and average the results, not the depths. Cost: low per extra tap. Good: soft-looking, anti-aliased edges. Watch out: uniform softness: contact points are as blurry as far edges. [Rendering antialiased shadows with depth maps](https://doi.org/10.1145/37402.37435)
- **Cascaded shadow maps** (2006 →): Split the view frustum by distance and give each slice its own shadow map, so texel density follows the camera. Cost: one depth pass per cascade. Good: sharp shadows near the camera over large outdoor views. Watch out: visible seams between cascades; shimmering unless snapped to texels. [Cascaded Shadow Maps](https://learn.microsoft.com/en-us/windows/win32/dxtecharts/cascaded-shadow-maps)
- **Variance shadow maps** (2006): Store depth and depth², and use Chebyshev's inequality to estimate how much of a filtered region is lit, so the map itself can be blurred and mip-mapped. Cost: low to filter. Good: cheap wide blurs, hardware filtering. Watch out: light bleeding where shadows overlap. [Variance shadow maps](https://doi.org/10.1145/1111411.1111440)
- **PCSS (contact-hardening)** (2005, NVIDIA): Search the shadow map for blockers to estimate the penumbra width, then run PCF with that width. Cost: medium. Good: hard at contact, soft far away, like real area lights. Watch out: the blocker search is costly and noisy at large sizes. [Percentage-closer soft shadows](https://doi.org/10.1145/1187112.1187153)
- **Virtual shadow maps** (2021, Unreal Engine 5): One huge virtual shadow map (16k × 16k per light) split into pages that are only rendered where the screen needs them, and cached between frames. Cost: medium, scales with what changes. Good: consistent high resolution, pairs with dense Nanite geometry. Watch out: invalidations from moving lights or geometry are expensive. [Virtual Shadow Maps](https://dev.epicgames.com/documentation/en-us/unreal-engine/virtual-shadow-maps-in-unreal-engine)
- **Ray-traced shadows** (2018 →): Cast a ray from each pixel toward the light (several, for area lights) and denoise. Cost: high. Good: exact contact hardening, no bias or resolution problems. Watch out: needs RT hardware and a denoiser. [Ray Tracing Gems](https://doi.org/10.1007/978-1-4842-4427-2)

**VR:** Shadow passes render once for both eyes (they depend on the light, not the eye), but on Quest each cascade is expensive: use one or two cascades, short shadow distance and baked shadows for static geometry.


### BSP trees

*Split the level by its own walls once, and every view gets a free draw order*

**Spec:** Build a 2D BSP tree from a set of wall segments offline: pick a splitter (score = splits*8 + |front-back|), split any segment that straddles it, recurse until each leaf is convex. Store per node the plane and a bounding box per child. At runtime, traverse from the camera: visit the near child first, test the far child's box against the view frustum and a 1D 'covered columns' array, and stop once every screen column is covered. Use the same tree for point-in-leaf queries and segment-vs-world collision. Keep moving objects in a separate BVH or grid. Show a debug view of leaf ids and traversal order.


**Symptoms:** level compile takes minutes and the polygon count doubles after building; thin cracks or 'hall of mirrors' smearing where walls meet; moving doors or platforms need special-case code to draw and collide; the camera sees through walls at certain angles (leaks); editing one wall forces a full rebuild of the level

**References**

- ★ [On visible surface generation by a priori tree structures](https://doi.org/10.1145/965105.807481) — Henry Fuchs, Zvi M. Kedem, Bruce F. Naylor, 1980. The original BSP-tree paper: split space by planes once, offline, so any viewpoint gets a correct back-to-front (or front-to-back) order cheaply.
- [Graphics Programming Black Book, Ch. 59: The Idea of BSP Trees](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-59.md) — Michael Abrash, 1997. Plain-language explanation of BSP trees and how walking them gives a visibility order, by the Quake renderer's co-author.
- [Graphics Programming Black Book, Ch. 60: Compiling BSP Trees](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-60.md) — Michael Abrash, 1997. How a tree is built offline: choosing splitting planes and the trade-off between tree balance and number of splits.
- [DOOM source: r_bsp.c — BSP walk and solidsegs](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/r_bsp.c) — id Software, 1997. R_RenderBSPNode walks the tree front to back, R_CheckBBox skips whole subtrees whose bounding box is hidden, and the solidsegs array records screen columns already covered.
- [Doom Engine source code review](https://fabiensanglard.net/doomIphone/doomClassicRenderer.php) — Fabien Sanglard, 2010. Step-by-step pictures of DOOM's renderer: walk the BSP front to back, clip wall segs against an occlusion array, then fill floors and ceilings from visplanes.
- [Thinking Parallel, Part III: Tree Construction on the GPU](https://developer.nvidia.com/blog/thinking-parallel-part-iii-tree-construction-gpu/) — Tero Karras, 2012. How a BVH can be rebuilt from scratch every frame in parallel on the GPU, which is why dynamic scenes moved to BVHs instead of BSP trees.

**Engines**

- Unity: No BSP in the renderer or physics. For brush-style blockouts use ProBuilder, then rely on baked occlusion culling and the physics engine's own acceleration structures. A BSP is only worth writing yourself for a custom software renderer or level tool.
- Unreal: Geometry (BSP) brushes still exist for blocking out levels with additive and subtractive CSG. Convert them to Static Meshes before shipping; meshes get proper LODs, lightmap UVs, Nanite and better culling.
- Godot: CSG nodes (CSGBox3D, CSGCombiner3D and friends) cover brush-style blockouts; bake them to a mesh for final levels. Visibility uses frustum and occlusion culling, not a BSP.

**VR:** A BSP itself is cheap, but its main gift, exact back-to-front order, matters less with a depth buffer. In VR the useful parts are leaf queries (which room is each hand or head in) and the visibility data built from the tree. Keep any runtime traversal stable between the two eyes, or objects can pop in one eye only. This holds on Quest, PC VR and PSVR2.


## Textures & materials


### Texture atlas

*Pack many small pictures into one*

**Spec:** Pack sprites that appear together into one texture of up to 2048 or 4096 pixels. Save each sprite's rectangle and its original size. Repeat the edge pixels of each sprite outward by 2 pixels or more, and by more if you use mipmaps. Draw everything that shares the atlas, the shader and the blend mode in one batch.


**Symptoms:** hundreds of draw calls for sprites or UI; batches break between sprites; edges bleed neighboring sprites

**References**

- ★ [Improve Batching Using Texture Atlases](https://download.nvidia.com/developer/NVTextureSuite/Atlas_Tools/Texture_Atlas_Whitepaper.pdf) — NVIDIA, 2004. Why atlases cut state changes, plus the mip-bleed and wrap-mode pitfalls and how padding solves them.
- [A Thousand Ways to Pack the Bin — A Practical Approach to Two-Dimensional Rectangle Bin Packing](https://github.com/juj/RectangleBinPack/blob/master/RectangleBinPack.pdf) — Jukka Jylänki, 2010. Benchmarks of packing heuristics (MaxRects, Skyline, Guillotine); the algorithms behind TexturePacker-style tools.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) — Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018 — *§6.2.5 Texture Atlases and Arrays*. Atlas vs texture array trade-offs (arrays avoid bleeding and wrap problems).

**Engines**

- Unity: Sprite Atlas asset (V2); check batches in the Frame Debugger. Texture2DArray for 3D tiling textures.
- Unreal: Paper2D Sprite Sheets / atlas groups; for 3D, Texture2DArray or virtual textures.
- Godot: AtlasTexture, or import a sprite sheet and use Sprite2D region; TileSet atlases for tiles.

**VR:** Atlases are fine; prefer texture arrays for tiling 3D materials because atlas padding still bleeds at the low mips that distant VR surfaces use.


### Texture filtering

*How a picture looks when it changes size*

**Spec:** Choose the filter per texture. For pixel art use nearest, no mipmaps, no compression, and scale by whole numbers. For painted or photographed textures use linear with mipmaps. When pixel art must scale by a fraction, draw it at the whole number below with nearest, then stretch the result with linear.


**Symptoms:** pixel art looks blurry; textures look blocky up close; floors smear at grazing angles

**References**

- ★ [Fundamentals of Texture Mapping and Image Warping](https://www.cs.cmu.edu/~ph/texfund/texfund.pdf) — Paul S. Heckbert, 1989. Why texture sampling is a resampling problem, and how point, bilinear and elliptical filters (the basis of anisotropic filtering) relate.
- [Survey of Texture Mapping](https://doi.org/10.1109/MCG.1986.276672) — Paul S. Heckbert, 1986. Short overview of the mapping and filtering choices.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) — Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018 — *§6.2.1 Magnification, §6.2.2 Minification*. Nearest, bilinear, trilinear and anisotropic filtering, with images.
- [Physically Based Rendering, 4th ed.](https://pbr-book.org/) — Pharr, Jakob, Humphreys, 2023 — *Texture sampling and antialiasing (Ch. 10 Textures and Materials)*. Rigorous treatment of filter footprints and ray differentials.
- [Improved Alpha-Tested Magnification for Vector Textures and Special Effects](https://cdn.fastly.steamstatic.com/apps/valve/2007/SIGGRAPH2007_AlphaTestedMagnification.pdf) — Chris Green, 2007. Store a distance field in a low-res texture's alpha, then alpha-test it: sharp text and decals from tiny textures, plus cheap outlines and glows.

**Engines**

- Unity: Texture import: Filter Mode Point / Bilinear / Trilinear, Aniso Level; for pixel art also Compression None and mips off.
- Unreal: Texture Group '2D Pixels (unfiltered)' or Filter = Nearest; anisotropy via r.MaxAnisotropy and the sampler.
- Godot: CanvasItem.texture_filter = NEAREST (project default under rendering/textures/canvas_textures); 3D: BaseMaterial3D.texture_filter.

**VR:** Floors and walls are seen at grazing angles all the time in VR; use anisotropic filtering (8x–16x) on them. Nearest filtering shimmers badly with head motion.


### Mipmaps

*Smaller copies for distant surfaces*

**Spec:** Generate mipmaps for every texture on a 3D surface. Blend between levels with trilinear filtering. Turn on anisotropic filtering, 4x or 8x, for floors, roads and walls seen at an angle. Average color textures in linear light, and renormalize the normal maps at each level.


**Symptoms:** distant textures sparkle or shimmer; moire patterns on fences or tiles; UI looks blurry (mips on by mistake)

**References**

- ★ [Pyramidal Parametrics](https://doi.org/10.1145/964967.801126) — Lance Williams, 1983. The paper that introduced mipmaps ('multum in parvo') and trilinear interpolation between levels.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) — Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018 — *§6.2.2 Minification (mipmapping, anisotropic filtering)*. How the GPU picks a mip level from screen-space derivatives and what anisotropic filtering adds.
- [Computing Alpha Mipmaps](http://the-witness.net/news/2010/09/computing-alpha-mipmaps/) — Ignacio Castaño, 2010. Why foliage and fences disappear in the distance and how to preserve alpha coverage per mip.
- [Ray Tracing Gems: High-Quality and Real-Time Rendering with DXR and Other APIs](https://link.springer.com/book/10.1007/978-1-4842-4427-2) — Eric Haines, Tomas Akenine-Möller (eds.), 2019 — *Ch. 20 Texture Level of Detail Strategies for Real-Time Ray Tracing*. Ray cones and ray differentials pick a mip level when there are no screen-space derivatives.
- [Ray Tracing Gems II: Next Generation Real-Time Rendering with DXR, Vulkan, and OptiX](https://link.springer.com/book/10.1007/978-1-4842-7185-8) — Adam Marrs, Peter Shirley, Ingo Wald (eds.), 2021 — *Ch. 7 Texture Coordinate Gradients Estimation for Ray Cones; Ch. 10 Refraction Ray Cones for Texture Level of Detail*. Getting texture gradients, and so a mip level, for rays that do not come from the camera.
- [GPU Gems 2: Programming Techniques for High-Performance Graphics and General-Purpose Computation](https://developer.nvidia.com/gpugems/gpugems2/copyright) — Matt Pharr (ed.), 2005 — *Ch. 28 Mipmap-Level Measurement*. A way to measure which mip levels are actually sampled, so you can size textures to what is seen.

**Engines**

- Unity: Import: Generate Mip Maps, Mip Maps Preserve Coverage for alpha-tested, Aniso Level; Mipmap Streaming to save memory.
- Unreal: Mip Gen Settings per texture; Texture Streaming pool (r.Streaming.PoolSize); 'Required Texture Resolution' view mode.
- Godot: Import > Mipmaps > Generate; Texture filter *_MIPMAPS_ANISOTROPIC on the material.

**VR:** Aliasing and shimmer are far more noticeable in a headset because the head never stops moving. Always mip world textures, preserve alpha coverage for foliage, and use a slight negative mip bias only if you also have MSAA/TAA.

**Why it works (brain):** The visual system analyzes images through channels tuned to bands of spatial frequency, and contrast sensitivity is highest at middle frequencies. Detail too fine for the screen aliases into lower-frequency moiré and shimmer, which lands where the eye is most sensitive. Mipmaps remove that detail before it can alias. — [Application of Fourier analysis to the visibility of gratings](https://doi.org/10.1113/jphysiol.1968.sp008574), F. W. Campbell, J. G. Robson, 1968


### Gamma and linear color

*Do the light math on light, not on pixel values*

**Spec:** Use the engine's linear color space; mark albedo, emissive and UI color textures as sRGB and every data texture (normal, roughness, metallic, AO, masks, flow) as linear; light, blend and filter in linear; output through tonemapping and the sRGB transfer once at the end; and pick colors in the color picker's sRGB but feed them to shaders as linear.


**Symptoms:** colors look washed out or too dark; lighting looks harsh with dark midtones and blown highlights; overlapping lights make a bright ring; normal maps look wrong (imported as sRGB); colors look different from the mockup

**References**

- ★ [Linear-Space Lighting (i.e. Gamma)](http://filmicworlds.com/blog/linear-space-lighting-i-e-gamma/) — John Hable, 2010. The clearest explanation of why lighting must happen in linear space, with side-by-side images.
- [The Importance of Being Linear](https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-24-importance-being-linear) — Larry Gritz, Eugene d'Eon, 2007. Where gamma errors creep into a renderer (textures, lighting, mipmaps, blending) and how to fix each.
- [Linear or gamma workflow](https://docs.unity3d.com/Manual/LinearLighting.html) — Unity, 2024. Color space setting, sRGB texture flags and what changes when switching.
- [Gamma Correction](https://learnopengl.com/Advanced-Lighting/Gamma-Correction) — Joey de Vries, 2016. sRGB textures and framebuffers in practice.
- [HDR in Valve's Source Engine (slides)](https://cdn.fastly.steamstatic.com/apps/valve/2006/SIGGRAPH06_Course_HDRInValvesSourceEngine_Slides.pdf) — Gary McTaggart, 2006. How HDR shipped in Lost Coast on 2004-era GPUs: tone mapping, auto-exposure from a luminance histogram, and the compromises taken.
- [Foundations of Game Engine Development, Volume 2: Rendering](https://foundationsofgameenginedev.com/) — Eric Lengyel, 2019 — *§5.2 Color Science; §5.3 Gamma Correction*. What sRGB encoding is and where to convert so lighting math stays linear.

**Engines**

- Unity: Player Settings → Color Space = Linear; texture import 'sRGB (Color Texture)' on for color, off for data.
- Unreal: Linear by default; texture sRGB checkbox (off for masks, normal maps use the Normalmap compression).
- Godot: Linear lighting by default in 3D; import flags for sRGB vs normal/roughness maps.

**VR:** Same rules; on Quest make sure the eye buffers use an sRGB format so the compositor does not apply the curve twice.

**Why it works (brain):** Perceived brightness follows a power law of luminance with an exponent around 0.33-0.5, so we are far more sensitive to differences between dark tones than bright ones. Gamma encoding spends more of the 8-bit codes on dark values for that reason, while lighting maths must be done in linear space. — [On the psychophysical law](https://doi.org/10.1037/h0046162), S. S. Stevens, 1957


### PBR maps

*Describe the material, and let light do the rest*

**Spec:** Make a base color map with no shadows or highlights, a roughness map, a metalness map with hardly any values between 0 and 1, and a normal map. Mark the base color as sRGB and the rest as linear data. Store the grayscale maps together, one per color channel. Always give the scene something to reflect, from an environment map or a probe.


**Symptoms:** metal looks like plastic; materials look different under each light; baked shadows in textures

**References**

- ★ [Real Shading in Unreal Engine 4](https://cdn2.unrealengine.com/Resources/files/2013SiggraphPresentationsNotes-26915738.pdf) — Brian Karis (Epic Games), 2013. The metallic/roughness model most engines adopted, including the split-sum image-based lighting approximation.
- [Physically-Based Shading at Disney](https://media.disneyanimation.com/uploads/production/publication_asset/48/asset/s2012_pbs_disney_brdf_notes_v3.pdf) — Brent Burley, 2012. Where the artist-friendly base color/metallic/roughness parameterisation comes from.
- [Moving Frostbite to Physically Based Rendering 3.0](https://seblagarde.files.wordpress.com/2015/07/course_notes_moving_frostbite_to_pbr_v32.pdf) — Sébastien Lagarde, Charles de Rousiers, 2014. The production side: valid albedo ranges, units for lights, and validation tools for artists.
- [A Reflectance Model for Computer Graphics](https://doi.org/10.1145/357290.357293) — Robert L. Cook, Kenneth E. Torrance, 1982. The microfacet specular model underneath every modern PBR shader.
- [LearnOpenGL — PBR Theory](https://learnopengl.com/PBR/Theory) — Joey de Vries, 2017. Approachable walkthrough of the BRDF terms with code.

**Engines**

- Unity: URP/HDRP Lit use SMOOTHNESS (1 − roughness), usually in the metallic map's alpha (URP) or the Mask Map's alpha (HDRP: R metallic, G AO, B detail mask, A smoothness).
- Unreal: Roughness directly; pack ORM (R AO, G roughness, B metallic) with sRGB off.
- Godot: StandardMaterial3D with ORM texture (R occlusion, G roughness, B metallic).

**VR:** Specular aliasing (sparkling highlights on bumpy shiny surfaces) is very visible in VR. Use geometric specular anti-aliasing (HDRP and URP have options) or raise roughness slightly at distance.


### Normal map

*Painted light that makes a flat wall look rough*

**Spec:** Use a tangent-space normal map for detail smaller than a few centimeters. Import it as data, not as an sRGB color. Convert each pixel from 0 to 1 into -1 to 1, normalize it, and rotate it by the surface's tangent, bitangent and normal. Check which way green points, since OpenGL and DirectX disagree.


**Symptoms:** bumps look inverted; seams visible on mirrored UVs; lighting looks wrong after baking

**References**

- ★ [MikkTSpace](http://www.mikktspace.com/) — Morten S. Mikkelsen, 2011. Defines MikkTSpace, the tangent basis Blender, Substance, Unity and Unreal agree on, with the reference implementation. Baker and renderer must match or seams appear on mirrored UVs.
- [Simulation of Wrinkled Surfaces](https://doi.org/10.1145/965139.507101) — James F. Blinn, 1978. Bump mapping: perturbing the normal to fake detail without geometry.
- [Appearance-Preserving Simplification](https://doi.org/10.1145/280814.280832) — Jonathan Cohen, Marc Olano, Dinesh Manocha, 1998. Baking a high-poly model's normals into a map for a low-poly mesh, the workflow every game uses.
- [Simulation of Wrinkled Surfaces Revisited](https://scholar.google.com/scholar?q=%22Simulation+of+Wrinkled+Surfaces+Revisited%22+Mikkelsen) — Morten S. Mikkelsen, 2008. The thesis behind MikkTSpace (the original university link is offline; this searches for a current copy). Baker and renderer must use the same tangent basis or seams appear.
- [Shading in Valve's Source Engine](https://cdn.fastly.steamstatic.com/apps/valve/2006/SIGGRAPH06_Course_ShadingInValvesSourceEngine.pdf) — Jason L. Mitchell, Gary McTaggart, Chris Green, 2006. Radiosity normal mapping (baked light stored in three basis directions so normal maps still respond to it), the ambient cube for characters, HDR and color correction.
- [Half-Life 2 / Valve Source Shading](https://cdn.fastly.steamstatic.com/apps/valve/2004/GDC2004_Half-Life2_Shading.pdf) — Gary McTaggart, 2004. The original slides for radiosity normal mapping, the lighting equation for models, shader permutations and water reflection/refraction.
- [Foundations of Game Engine Development, Volume 2: Rendering](https://foundationsofgameenginedev.com/) — Eric Lengyel, 2019 — *§7.5 Tangent Space; §7.6 Bump Mapping*. Building the tangent frame and using it to apply normal maps.

**Engines**

- Unity: Texture Type = Normal map (sets linear and the right packing). Unity expects OpenGL-style (Y+, green up).
- Unreal: Compression = Normalmap. Unreal expects DirectX-style (Y−); tick 'Flip Green Channel' for Y+ maps.
- Godot: Imports as normal map automatically when used in normal_texture; expects OpenGL-style (Y+).

**VR:** Normal maps look flat up close in stereo because the parallax is missing. Use real geometry or parallax occlusion for big depth on things the player can approach; keep normal maps for fine detail.


### Height maps

*One gray image, a whole landscape*

**Spec:** Store terrain heights as 16-bit (R16 or RAW) at a power-of-two-plus-one resolution, build the mesh from a grid with distance-based LOD and skirts or stitching between levels, compute normals from the height differences (central differences or Sobel) rather than from the triangles, and use the same height data for collision. For surface detail use a normal map first, add POM only on hero surfaces with a sample count that grows at grazing angles, and clamp its depth.


**Symptoms:** terrain looks like stair steps or terraces up close; lighting on terrain is flat or faceted along the triangle grid; bricks and cobbles look painted on at grazing angles; parallax surfaces swim or flatten when seen edge-on; terrain uses too much memory or too many triangles in the distance

**References**

- ★ [Parallax Mapping](https://learnopengl.com/Advanced-Lighting/Parallax-Mapping) — Joey de Vries, 2015. Builds up from simple parallax to steep parallax and parallax occlusion mapping with working shader code and the artifacts of each.
- [Dynamic parallax occlusion mapping with approximate soft shadows](https://doi.org/10.1145/1111411.1111423) — Natalya Tatarchuk, 2006. The standard POM technique: ray-march the height field per pixel, add self-shadowing, and pick the sample count from the view angle.
- [Real-time relief mapping on arbitrary polygonal surfaces](https://doi.org/10.1145/1053427.1053453) — Fábio Policarpo, Manuel M. Oliveira, João L. D. Comba, 2005. Linear-then-binary search through a height map: the base that most relief and POM shaders still use.
- [Relaxed Cone Stepping for Relief Mapping](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-18-relaxed-cone-stepping-relief-mapping) — Fábio Policarpo, Manuel M. Oliveira, 2007 — *Chapter 18*. Precomputes cone maps so the height-field ray march takes far fewer steps without missing thin features.
- [Terrain Rendering in 'Far Cry 5'](https://gdcvault.com/play/1025480/Terrain-Rendering-in-Far-Cry) — Jeremy Moore (Ubisoft), 2018. A shipped GPU pipeline for height-field terrain: quadtree LOD, culling, stitching, and procedural cliffs and displacement.
- [Terrain in Battlefield 3: A modern, complete and scalable system](https://media.contentapi.ea.com/content/dam/eacom/frostbite/files/gdc12-terrain-in-battlefield3.pdf) — Mattias Widmark (DICE), 2012. Height-map hierarchies, streaming, in-game editing and procedural virtual texturing for big Frostbite terrains.

**Engines**

- Unity: Terrain component + TerrainData (heightmapResolution, SetHeights/GetHeights, Import Raw); URP/HDRP Lit Height Map (parallax; HDRP Pixel/Vertex Displacement).
- Unreal: Landscape (import 16-bit PNG/RAW heightmap, Landscape LOD); material BumpOffset and ParallaxOcclusionMapping nodes; Nanite tessellation displacement in UE 5.3+.
- Godot: HeightMapShape3D for terrain collision; StandardMaterial3D Height (heightmap_enabled, heightmap_deep_parallax); terrain meshes via a vertex shader or an addon such as Terrain3D.

**Technique family** (A height map can fake depth in the pixel shader, displace real geometry, or drive a whole terrain. Each step up costs more but holds up at more angles.)

- **Normal map from height** (1978 → (bump mapping)): Turn height differences into normals and only change the lighting; the surface stays flat. Cost: lowest. Good: cheap, works everywhere. Watch out: no parallax: silhouettes and grazing angles give it away. [Simulation of wrinkled surfaces](https://doi.org/10.1145/965139.507101)
- **Parallax mapping** (2001): Shift the texture lookup once along the view direction by the height at that pixel. Cost: low. Good: one extra texture read, convincing at steep viewing angles. Watch out: swims and smears at grazing angles; no self-occlusion. [Parallax Mapping](https://learnopengl.com/Advanced-Lighting/Parallax-Mapping)
- **Parallax occlusion mapping (POM)** (2006, ATI): Ray-march through layers of the height field until the ray dips under the surface; bumps hide each other, and a second march gives soft self-shadows. Cost: medium (scales with steps). Good: self-occlusion and shadows from a flat quad. Watch out: flat silhouettes; stair-stepping with too few steps; costly at high step counts. [Dynamic parallax occlusion mapping with approximate soft shadows](https://doi.org/10.1145/1111411.1111423)
- **Relief mapping** (2005): Linear search to find the first step under the surface, then a binary search to refine the hit. Cost: medium. Good: sharper intersections than plain layer stepping. Watch out: linear search can still skip thin features. [Real-time relief mapping on arbitrary polygonal surfaces](https://doi.org/10.1145/1053427.1053453)
- **Cone step mapping** (2007): Precompute, per texel, the widest empty cone above it; the ray can jump that far safely in one step. Cost: low–medium per pixel, plus an offline bake. Good: far fewer steps for the same quality. Watch out: needs a preprocessing pass and an extra texture channel. [Relaxed Cone Stepping for Relief Mapping](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-18-relaxed-cone-stepping-relief-mapping)
- **Tessellation / displacement** (2009 → (Direct3D 11)): Subdivide the mesh on the GPU and move the new vertices by the height: real geometry with real silhouettes. Cost: high triangle counts. Good: correct silhouettes, shadows and collisions can match. Watch out: small triangles are inefficient on GPUs; needs careful LOD. [Tessellation Stages](https://learn.microsoft.com/en-us/windows/win32/direct3d11/direct3d-11-advanced-stages-tessellation)
- **Terrain height fields** (2004 → (geometry clipmaps)): A grid mesh displaced by a 16-bit height map, with rings of detail around the camera streamed and refined as it moves. Cost: scales with view distance. Good: huge worlds from compact data; cheap collision against the same grid. Watch out: no caves or overhangs without extra meshes; 8-bit maps terrace. [Geometry clipmaps: terrain rendering using nested regular grids](https://doi.org/10.1145/1015706.1015799)

**VR:** Parallax and POM look flat in stereo up close because both eyes see the same fake offset, so use real displaced geometry for anything within arm's reach. Keep POM for distant or grazing surfaces only, since per-pixel ray marching at VR resolutions costs a lot.


### Signed distance fields

*Store how far each pixel is from the edge, and the edge stays sharp at any size*

**Spec:** Render UI text and icons with multi-channel SDF atlases: generate MSDF glyphs offline (e.g. msdfgen, 32-48 px per em, distance range 4-8 px), pack an atlas with padding equal to the range, and in the shader compute sd = median(r, g, b) - 0.5, screenPxRange = range * (screen size of one atlas texel), alpha = clamp(sd * screenPxRange + 0.5, 0, 1). Support outline (second threshold), soft shadow (offset sample) and glow as material parameters. Fall back to single-channel SDF for effects that need true distance far from the edge.


**Symptoms:** text looks blurry or blocky when the camera gets close; rounded corners on letters and icons that should be sharp; outlines that are cut off or uneven; shimmering text edges on world-space UI as it moves; neighboring glyphs leak into each other as faint lines

**References**

- ★ [Improved Alpha-Tested Magnification for Vector Textures and Special Effects](https://cdn.fastly.steamstatic.com/apps/valve/2007/SIGGRAPH2007_AlphaTestedMagnification.pdf) — Chris Green, 2007. Store a distance field in a low-res texture's alpha and alpha-test it at 0.5: sharp text and decals from a 64x64 or 128x128 texture, plus soft edges, outlines, glows and drop shadows from the same data.
- [Sphere tracing: a geometric method for the antialiased ray tracing of implicit surfaces](https://doi.org/10.1007/s003710050084) — John C. Hart, 1996. Ray marching by distance: step along a ray by the distance-field value, which can never overshoot a surface. The basis of SDF ray marching in shaders.
- [Adaptively sampled distance fields](https://doi.org/10.1145/344779.344899) — Sarah F. Frisken, Ronald N. Perry, Alyn P. Rockwood, Thouis R. Jones, 2000. Distance fields sampled more densely only where detail needs it, so sharp features do not cost a uniformly fine grid.
- [Shape Decomposition for Multi-channel Distance Fields](https://github.com/Chlumsky/msdfgen/files/3050967/thesis.pdf) — Viktor Chlumský, 2015. The multi-channel SDF method behind msdfgen: three distance channels and a median keep sharp corners that single-channel SDFs round off.
- [Distance functions](https://iquilezles.org/articles/distfunctions/) — Inigo Quilez, 2011. The standard reference list of SDFs for 3D primitives plus union, subtraction, smooth blending and repetition operators used for ray-marched scenes.
- [About SDF fonts](https://docs.unity3d.com/Packages/com.unity.ugui@2.0/manual/TextMeshPro/FontAssetsSDF.html) — Unity Technologies, 2024. How TextMesh Pro font assets store contour distance as grayscale gradients so text stays crisp when scaled and supports outlines and shadows.
- [Mesh Distance Fields in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/mesh-distance-fields-in-unreal-engine) — Epic Games, 2025. Baked per-mesh distance fields used for dynamic soft shadows and ambient occlusion by tracing against distance instead of triangles.

**Engines**

- Unity: TextMesh Pro (and UI Toolkit text) use SDF font atlases; set atlas size and padding on the font asset and tune outline and softness in the material. For custom shapes write an SDF in Shader Graph or HLSL.
- Unreal: Enable Generate Mesh Distance Fields for distance field shadows and AO, and use the DistanceToNearestSurface material node for effects. Material functions can draw 2D SDF shapes for UI.
- Godot: Fonts can be imported with Multichannel Signed Distance Field enabled for crisp scalable text. SDFGI builds a scene distance field for GI, and custom SDF shapes are easy in a canvas or spatial shader.

**VR:** VR text is viewed at changing distances and angles, with the headset's lenses magnifying it, so bitmap fonts blur or shimmer quickly. SDF or MSDF text keeps edges sharp with one small atlas, which also saves memory on standalone headsets like Quest. Use fwidth-based edges to limit shimmer, and keep text in world space large enough to read on every headset, including PC VR and PSVR2.


## Lighting & ray tracing


### Forward, deferred and clustered shading

*How many lights can touch one pixel before the frame dies*

**Spec:** Use clustered forward shading: split the view frustum into a grid (e.g. 16x9 screen tiles x 24 exponential depth slices), run a compute pass each frame that tests every visible light's bounding sphere against each cluster and writes a compact light-index list, then in the pixel shader find the cluster from screen position and view depth and loop only over its lights. Give every light a finite range so culling works, keep a per-cluster cap (e.g. 64) and show a heatmap debug view of lights per cluster.


**Symptoms:** frame time jumps when a few more point lights are added; lights pop on and off as objects move between them; objects only receive the 4-8 nearest lights; MSAA does not work with the deferred path; high GPU bandwidth even with simple materials

**References**

- ★ [Clustered Deferred and Forward Shading](https://doi.org/10.2312/EGGH/HPG12/087-096) — Ola Olsson, Markus Billeter, Ulf Assarsson, 2012. The paper that introduced clustered shading: 3D clusters in view space, light lists per cluster, and why it scales better than 2D tiles when depth varies.
- [Comprehensible rendering of 3-D shapes](https://doi.org/10.1145/97880.97901) — Takafumi Saito, Tokiichiro Takahashi, 1990. Origin of the G-buffer: storing per-pixel geometric attributes and shading them in a later pass.
- [The devil is in the details: idTech 666](https://advances.realtimerendering.com/s2016/index.html) — Tiago Sousa, Jean Geffroy, 2016. Production use of clustered forward shading in DOOM (2016): lights, decals and probes binned into one cluster structure at 60 fps.
- [Real-time many-light management and shadows with clustered shading](https://doi.org/10.1145/2776880.2792712) — Ola Olsson, Emil Persson, Markus Billeter, 2015. Course notes covering tiled vs clustered culling in practice, plus how to give hundreds of lights shadows.
- [Forward and Forward+ rendering paths in URP](https://docs.unity3d.com/6000.0/Documentation/Manual/urp/rendering/forward-plus-rendering-path.html) — Unity Technologies, 2024. How URP's per-object light limit in Forward differs from clustered Forward+, and when to pick each.
- [Overview of renderers](https://docs.godotengine.org/en/stable/tutorials/rendering/renderers.html) — Godot Engine contributors, 2024. Compares Godot's Forward+ (clustered), Mobile and Compatibility renderers and which lighting features each supports.
- [DOOM source: r_main.c — light tables](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/r_main.c) — id Software, 1997. scalelight and zlight pick a darker COLORMAP row the farther a wall or floor is, giving DOOM's distance fog-like light diminishing.
- [Michael Abrash's Graphics Programming Black Book, Special Edition](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-68.md) — Michael Abrash, 1997 — *Ch. 68: Quake's Lighting Model*. Precomputed lightmaps combined with textures in a surface cache: the baked-lighting approach Half-Life later inherited.

**Engines**

- Unity: URP: choose Forward, Forward+ or Deferred on the Universal Renderer asset; Forward+ removes the per-object light cap. HDRP is tiled/clustered with deferred or forward lit materials. Check light counts with the Rendering Debugger.
- Unreal: Deferred by default with tiled/clustered light culling; the Forward Shading project setting exists mainly for VR and MSAA. Use the Light Complexity view mode to see overlap.
- Godot: Forward+ is clustered forward; Mobile is a simpler forward renderer with per-object light limits; Compatibility targets old GPUs and WebGL. Lights per cluster are visible in the Cluster debug draw modes.

**Technique family** (Shading architectures decide when geometry, materials and lights meet — trading transparency and MSAA support against scaling to hundreds of dynamic lights.)

- **Classic Forward** (1990s →): Shade each mesh triangle directly against active lights as it rasterises. Cost: O(pixels × lights) + overdraw. Good: trivial transparency, full MSAA, arbitrary per-material BRDFs. Watch out: light count per draw is tightly capped; occluded pixels waste shading.
- **Deferred Shading** (2004 →): First write albedo, normal, roughness and depth to a G-buffer; then shade screen pixels once per light volume. Cost: high bandwidth, O(lit pixels). Good: decouples geometry from light count; scales cleanly to many lights. Watch out: transparent surfaces need a separate forward pass; heavy G-buffer bandwidth; poor MSAA.
- **Forward+ (Tiled Forward)** (2012, AMD): Z-prepass, compute-cull lights into 2D screen tiles, then run a forward pass looping only over each tile's list. Cost: low overdraw, scales to ~1000 lights. Good: keeps MSAA, custom materials and transparency while handling many lights. Watch out: depth discontinuities inside a tile inflate its light list.
- **Clustered Shading** (2012 → (DOOM 2016)): Extend screen tiles into 3D frustum clusters sliced exponentially by depth, binning lights, decals and probes. Cost: fast & predictable. Good: tight light lists even across silhouettes; works for opaque and transparent surfaces. Watch out: cluster assignment compute pass and 3D index table management. [Tiled and clustered forward shading](https://doi.org/10.1145/2343045.2343095)
- **Visibility Buffer** (2013 → (UE5 Nanite)): Rasterise only triangle ID + instance ID into a tiny buffer, then reconstruct attributes and shade in compute. Cost: minimal raster bandwidth. Good: eliminates quad overshading on micro-triangles and shrinks G-buffer memory dramatically. Watch out: requires bindless mesh/material buffers and manual derivative math.

**VR:** VR usually favors forward (or clustered forward): MSAA is the cheapest clean anti-aliasing for stereo, and tile-based mobile GPUs on standalone headsets pay heavily for G-buffer bandwidth. Keep dynamic light counts low and ranges short; at 90 Hz the whole frame is 11.1 ms for two eyes.


### Ambient occlusion

*Darkening the corners light cannot reach*

**Spec:** Implement GTAO at half resolution: for each pixel, take 2-4 slice directions (rotated per pixel with blue noise and per frame), march up to a fixed world radius (~1 m, clamped in pixels) in both directions to find the max horizon angles, integrate the cosine-weighted visible arc analytically, apply the multi-bounce albedo fit, then denoise with a depth-aware spatial blur and temporal accumulation. Multiply AO only into indirect diffuse and specular occlusion, not direct lights.


**Symptoms:** objects look like they float above the ground; dark halos around characters against the sky or distant walls; corner darkening appears and disappears as the camera turns; AO gets much stronger when the camera moves close; sunlit surfaces look dirty

**References**

- ★ [Practical Real-Time Strategies for Accurate Indirect Occlusion](https://research.activision.com/publications/archives/practical-real-time-strategies-for-accurate-indirect-occlusion) — Jorge Jimenez, Xian-Chun Wu, Angelo Pesce, Adrian Jarabo, 2016. GTAO: horizon-based AO that matches ray-traced ground truth, a multi-bounce fit, and specular occlusion, all within a console budget.
- [Finding next gen: CryEngine 2](https://doi.org/10.1145/1281500.1281671) — Martin Mittring, 2007. Introduced screen-space ambient occlusion as shipped in Crysis.
- [Image-space horizon-based ambient occlusion](https://doi.org/10.1145/1401032.1401061) — Louis Bavoil, Miguel Sainz, Rouslan Dimitrov, 2008. HBAO: marching the depth buffer to find horizon angles, the step between SSAO and GTAO.
- [An ambient light illumination model](https://doi.org/10.1007/978-3-7091-6453-2_5) — S. Zhukov, A. Iones, G. Kronin, 1998. The 'obscurance' model that ambient occlusion grew from: ambient light reduced by nearby geometry within a distance.
- [Ray Tracing Gems](https://doi.org/10.1007/978-1-4842-4427-2) — Eric Haines, Tomas Akenine-Moller (eds.), 2019. Free book on real-time ray tracing with DXR; the place to start before replacing screen-space AO with traced rays plus a denoiser.
- [Hardware Ray Tracing in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/hardware-ray-tracing-in-unreal-engine) — Epic Games, 2024. What ray-traced effects (shadows, AO, reflections, translucency) cost and how they are configured in a shipping engine.

**Engines**

- Unity: URP: Screen Space Ambient Occlusion renderer feature. HDRP: Ambient Occlusion override (GTAO-based) with an optional ray-traced mode. Bake AO into lightmaps for static scenes.
- Unreal: Screen-space AO in the post-process volume; Lumen provides its own short-range occlusion when enabled. Hardware ray-traced AO exists but is mostly replaced by Lumen.
- Godot: SSAO and SSIL in the Environment resource (Forward+ only); LightmapGI can bake AO for static meshes.

**Technique family** (Every AO method answers the same question (how much of the sky above this point is blocked?) with a different trade between cost, stability and what it can see.)

- **Baked AO** (1998 →): Computed offline by tracing rays, stored in lightmaps or in a texture channel of each asset. Cost: free at run time. Good: exact, noise-free. Watch out: static only: moving objects neither receive nor cast it. [An ambient light illumination model](https://doi.org/10.1007/978-3-7091-6453-2_5)
- **SSAO** (2007, Crytek): For each pixel, test a handful of random points in a sphere around it against the depth buffer; the fraction behind the depth is the occlusion. Cost: low. Good: any scene, no precomputation. Watch out: gray self-occlusion on flat walls, dark halos around objects, only sees what is on screen. [Finding next gen: CryEngine 2](https://doi.org/10.1145/1281500.1281671)
- **HBAO / HBAO+** (2008, NVIDIA): March the depth buffer in several directions to find the horizon angle in each; the sky above the horizons is open. Cost: medium. Good: far fewer artifacts than sphere sampling, crisper contact shadows. Watch out: still screen-space; HBAO+ trades some quality for speed with interleaved sampling. [Image-space horizon-based ambient occlusion](https://doi.org/10.1145/1401032.1401061)
- **SAO (scalable AO)** (2012, NVIDIA): Alchemy-style obscurance that reads a mip-mapped depth buffer, so wide radii cost the same as small ones. Cost: low–medium. Good: large radius at a fixed cost. Watch out: an obscurance approximation, not a physically weighted integral. [Scalable Ambient Obscurance](https://research.nvidia.com/publication/2012-06_scalable-ambient-obscurance)
- **GTAO** (2016, Activision): Horizon-based, but the inner integral is solved analytically and cosine-weighted, so it matches a ray-traced reference; spread over frames with temporal and spatial filtering. Adds a multi-bounce fit and specular occlusion. Cost: medium. Good: close to ground truth, stable, the current default in many engines. Watch out: screen-space: off-screen and hidden occluders are still missing. [Practical Real-Time Strategies for Accurate Indirect Occlusion](https://research.activision.com/publications/archives/practical-real-time-strategies-for-accurate-indirect-occlusion)
- **XeGTAO** (2021, Intel): An open-source, documented GTAO implementation with bent normals and a denoiser, ready to drop into an engine. Cost: medium. Good: readable reference code with tuning notes. Watch out: same screen-space limits as GTAO. [XeGTAO](https://github.com/GameTechDev/XeGTAO)
- **Distance-field AO** (2014, Unreal Engine 4): Cone-trace precomputed signed distance fields of meshes instead of the depth buffer, so occluders behind the camera still count. Cost: medium. Good: sees off-screen geometry, soft large-scale occlusion. Watch out: only static, rigid meshes; small details are lost at distance-field resolution. [Distance Field Ambient Occlusion](https://dev.epicgames.com/documentation/en-us/unreal-engine/distance-field-ambient-occlusion-in-unreal-engine)
- **Ray-traced AO** (2018 →): Short rays against the scene's BVH, one or a few per pixel, then a denoiser. Cost: high. Good: correct for off-screen and hidden geometry, moving objects included. Watch out: needs RT hardware and a denoiser; noise and ghosting if under-sampled. [Ray Tracing Gems](https://doi.org/10.1007/978-1-4842-4427-2)

**VR:** Screen-space AO can differ between the two eyes because each eye sees different depth edges, which shows up as shimmer; use a stable world-space radius, temporal filtering and keep it subtle. Standalone VR usually relies on AO baked into textures or lightmaps.

**Why it works (brain):** Under diffuse lighting, like an overcast sky, people judge depth partly with a 'dark means deep' rule: in experiments, depth judgments on rendered surfaces correlated with brightness judgments of the same images. Darkening creases and cavities, which is what AO does, feeds this cue directly. *Caveat: Observers did better than dark-means-deep alone predicts, so they also use other cues; the study used rendered terrain, not game scenes.* — [Depth Discrimination from Shading under Diffuse Lighting](https://doi.org/10.1068/p3060), Michael S. Langer, Heinrich H. Bulthoff, 2000


### Reflections

*Probes, screen space or rays: pick where it breaks*

**Spec:** Layer reflections: per-room box-projected reflection probes as the base, SSR (hierarchical depth march, max ~64 steps, thickness test, fade near screen edges and for rays pointing at the camera) blended over them, and ray-traced reflections only on surfaces with roughness below ~0.4, traced at half resolution and denoised. Normalize probe brightness against the local lighting so reflections do not glow in dark corners.


**Symptoms:** reflections in puddles disappear when looking down; reflections cut off at the edge of the screen; indoor floors reflect the bright sky; a reflection slides across the floor as the player walks; a mirror shows nothing behind the player

**References**

- ★ [Efficient GPU Screen-Space Ray Tracing](https://jcgt.org/published/0003/04/04/) — Morgan McGuire, Michael Mara, 2014. Clear explanation of marching the depth buffer in screen space (DDA), thickness, and why rays fail. Free, with code.
- [Stochastic Screen-Space Reflections](https://advances.realtimerendering.com/s2015/index.html) — Tomasz Stachowiak, 2015. Frostbite's SSR for glossy surfaces: importance-sampled rays, ray reuse between neighbors and temporal filtering.
- [Image-based Lighting approaches and parallax-corrected cubemap](https://seblagarde.wordpress.com/2012/09/29/image-based-lighting-approaches-and-parallax-corrected-cubemap/) — Sebastien Lagarde, 2012. How local cube maps with box proxies fix the 'reflection slides across the floor' problem, with shader code.
- [Texture and reflection in computer generated images](https://doi.org/10.1145/360349.360353) — James F. Blinn, Martin E. Newell, 1976. The origin of environment (reflection) mapping.
- [Environment Mapping and Other Applications of World Projections](https://doi.org/10.1109/MCG.1986.276658) — Ned Greene, 1986. Introduced cube maps as the projection for environment maps, still the format of every reflection probe.
- [Hybrid Rendering for Real-Time Ray Tracing](https://media.contentapi.ea.com/content/dam/ea/seed/presentations/2019-ray-tracing-gems-chapter-25-barre-brisebois-et-al.pdf) — Colin Barre-Brisebois, Henrik Halen, Graham Wihlidal, Andrew Lauritzen, Jasper Bekkers, Tomasz Stachowiak, Johan Andersson, 2019. PICA PICA's ray-traced reflections at half resolution with spatiotemporal reconstruction, inside a raster pipeline.
- [Reflection probes](https://docs.godotengine.org/en/stable/tutorials/3d/global_illumination/reflection_probes.html) — Godot Engine contributors, 2024. Box projection, update modes and blending between probes in practice.
- [Oblique View Frustum Depth Projection and Clipping](https://terathon.com/lengyel/Lengyel-Oblique.pdf) — Eric Lengyel, 2005. Turn the near plane into the mirror or portal plane by editing the projection matrix, so nothing behind the portal leaks into the view; also covers the depth-precision cost.
- [Half-Life 2 / Valve Source Shading](https://cdn.fastly.steamstatic.com/apps/valve/2004/GDC2004_Half-Life2_Shading.pdf) — Gary McTaggart, 2004. The original slides for radiosity normal mapping, the lighting equation for models, shader permutations and water reflection/refraction.

**Engines**

- Unity: Reflection Probes (baked, realtime or custom) with Box Projection; HDRP adds SSR and ray-traced reflections in the Screen Space Reflection override.
- Unreal: Lumen Reflections by default (screen traces, then distance-field or hardware RT, Hit Lighting for highest quality); Sphere/Box Reflection Captures and SSR when Lumen is off.
- Godot: ReflectionProbe nodes with box projection and Once/Always update; SSR in the Environment (Forward+); VoxelGI and SDFGI also feed rough reflections.

**Technique family** (Reflection methods trade correctness for cost; shipped games layer several and fall back from one to the next.)

- **Environment / cube maps** (1976): Look up a pre-rendered image of the surroundings by the reflected direction. Cost: very low. Good: cheap, stable, works on rough surfaces with prefiltered mips. Watch out: assumes the environment is infinitely far: reflections slide and do not line up. [Texture and reflection in computer generated images](https://doi.org/10.1145/360349.360353)
- **Parallax-corrected probes** (2012): Intersect the reflected ray with a proxy box around the probe before the lookup, so the reflection lines up with the room. Cost: low. Good: convincing interiors from baked probes. Watch out: only correct for box-like rooms; static content. [Image-based Lighting approaches and parallax-corrected cubemap](https://seblagarde.wordpress.com/2012/09/29/image-based-lighting-approaches-and-parallax-corrected-cubemap/)
- **Planar reflections** (1990s →): Render the scene a second time from a camera mirrored in the plane. Cost: high (a second scene render). Good: exact for one flat surface such as water or a mirror. Watch out: one plane per extra render; doubles draw calls.
- **Screen-space reflections** (2011 →): March the reflected ray through the depth buffer and reuse the color where it hits. Cost: medium. Good: dynamic, contact-correct reflections of what is on screen. Watch out: anything off screen or hidden is missing; needs a probe fallback. [Efficient GPU Screen-Space Ray Tracing](https://jcgt.org/published/0003/04/04/)
- **Stochastic SSR** (2015, Frostbite): Importance-sample rough reflections with a few rays per pixel, reuse neighbors' rays and filter over time. Cost: medium. Good: glossy reflections that match the material roughness. Watch out: screen-space limits remain; temporal noise. [Stochastic Screen-Space Reflections](https://advances.realtimerendering.com/s2015/index.html)
- **Ray-traced reflections** (2018 →): Trace reflection rays against the BVH, shade the hits, and denoise; often hybrid with SSR first. Cost: high. Good: off-screen and hidden objects reflect correctly. Watch out: shading the hit points is expensive; needs simplified materials and a denoiser. [Hybrid Rendering for Real-Time Ray Tracing](https://media.contentapi.ea.com/content/dam/ea/seed/presentations/2019-ray-tracing-gems-chapter-25-barre-brisebois-et-al.pdf)

**VR:** SSR is risky in VR: each eye sees different on-screen content, so reflections can differ between eyes and break stereo fusion. Prefer parallax-corrected probes and baked reflections; on standalone, a few low-resolution probes are the realistic budget. Planar or ray-traced mirrors cost a full extra view per eye.

**Why it works (brain):** People judge gloss and lightness of a surface reliably without context as long as the reflected illumination has realistic statistics, such as bright light sources and edges. Matching got worse when the environment did not look like real-world light, even if the surface was unchanged. *Caveat: It shows plausible environment statistics matter more than recognizable objects in the reflection; it does not measure tolerance to SSR artifacts in motion.* — [Real-world illumination and the perception of surface reflectance properties](https://doi.org/10.1167/3.5.3), Roland W. Fleming, Ron O. Dror, Edward H. Adelson, 2003


### Global illumination

*Light that bounces before it reaches the eye*

**Spec:** Bake GI for static geometry into lightmaps (texel density ~10-20 texels/m for walls, less for distant terrain), place light probes on a grid in playable space (denser near light transitions, ~1-2 m apart) so dynamic objects receive bounce light, and only use a dynamic GI system (DDGI probes with distance-based visibility, Lumen or SDFGI) if lights or geometry change at runtime. Budget dynamic GI at a fixed ms cost, update a subset of probes per frame, and hide the multi-frame lag with hysteresis around 0.95-0.98.


**Symptoms:** shadowed areas are flat, uniformly dark or a single ambient color; characters look pasted on top of a nicely baked level; light leaks through walls into a dark room; turning a light off leaves a glow that fades over a second; lightmap bakes take hours and every change needs a rebake

**References**

- ★ [Dynamic Diffuse Global Illumination with Ray-Traced Irradiance Fields](https://jcgt.org/published/0008/02/01/) — Zander Majercik, Jean-Philippe Guertin, Derek Nowrouzezahrai, Morgan McGuire, 2019. DDGI: ray-traced probe grid with irradiance and distance in octahedral maps, visibility tests to stop leaks, and hysteresis to spread cost over frames. The basis of RTXGI.
- [The irradiance volume](https://doi.org/10.1109/38.656788) — G. Greger, P. Shirley, P. M. Hubbard, D. P. Greenberg, 1998. The original idea behind light probes: precompute incoming light at points in a volume so moving objects can be lit by it.
- [An efficient representation for irradiance environment maps](https://doi.org/10.1145/383259.383317) — Ravi Ramamoorthi, Pat Hanrahan, 2001. Shows diffuse lighting can be stored with 9 spherical harmonic coefficients, which is what most engines store per probe.
- [Lumen: Real-time Global Illumination in Unreal Engine 5](https://advances.realtimerendering.com/s2022/index.html) — Daniel Wright, Krzysztof Narkowicz, Patrick Kelly, 2022. How Lumen combines screen traces, distance-field traces, a surface cache and hardware RT to hit console budgets.
- [Exploring Raytraced Future in Metro Exodus](https://developer.download.nvidia.com/video/gputechconf/gtc/2019/presentation/s9985-exploring-ray-traced-future-in-metro-exodus.pdf) — Oles Shyshkovtsov, Sergei Karmalsky, Benjamin Archard, Dmitry Zhdan, 2019. A shipped one-bounce ray-traced GI: screen-space pre-trace, ray tracing and a two-pass denoiser.
- [Interactive Indirect Illumination Using Voxel Cone Tracing](https://doi.org/10.1111/j.1467-8659.2011.02063.x) — Cyril Crassin, Fabrice Neyret, Miguel Sainz, Simon Green, Elmar Eisemann, 2011. Voxel cone tracing, the approach behind Godot's VoxelGI and several pre-RT dynamic GI systems.
- [Introduction to global illumination](https://docs.godotengine.org/en/stable/tutorials/3d/global_illumination/introduction_to_global_illumination.html) — Godot Engine contributors, 2024. Side-by-side comparison of LightmapGI, VoxelGI, SDFGI and ReflectionProbe: quality, cost, and what each supports.
- [Shading in Valve's Source Engine](https://cdn.fastly.steamstatic.com/apps/valve/2006/SIGGRAPH06_Course_ShadingInValvesSourceEngine.pdf) — Jason L. Mitchell, Gary McTaggart, Chris Green, 2006. Radiosity normal mapping (baked light stored in three basis directions so normal maps still respond to it), the ambient cube for characters, HDR and color correction.
- [Michael Abrash's Graphics Programming Black Book, Special Edition](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-68.md) — Michael Abrash, 1997 — *Ch. 68: Quake's Lighting Model*. Precomputed lightmaps combined with textures in a surface cache: the baked-lighting approach Half-Life later inherited.

**Engines**

- Unity: Bake with the Progressive Lightmapper; use Light Probe Groups or Adaptive Probe Volumes (URP/HDRP) for dynamic objects. HDRP adds ray-traced GI and screen-space GI on supported hardware.
- Unreal: Lumen is the default dynamic GI (software RT via mesh distance fields, or hardware RT); Lightmass bakes static lighting when Lumen is off, e.g. for mobile and VR.
- Godot: LightmapGI for static scenes (no GI from dynamic lights), VoxelGI for medium-sized dynamic scenes, SDFGI for large open worlds; VoxelGI and SDFGI are Forward+ only.

**Technique family** (GI methods range from fully baked to fully traced; most games mix a baked base with a cheaper dynamic layer.)

- **Lightmaps (radiosity / baked)** (1984 →): Solve light bouncing offline and store the result in textures on static surfaces. Cost: free at run time, long bakes. Good: high quality, cheap to display, the VR and mobile default. Watch out: static lights and geometry; memory for the maps. [Modeling the interaction of light between diffuse surfaces](https://doi.org/10.1145/964965.808601)
- **Irradiance volumes / light probes** (1998 →): Store incoming light at points in space so moving objects can pick up baked bounce light. Cost: low. Good: dynamic objects match the baked world. Watch out: leaks through thin walls, coarse. [The irradiance volume](https://doi.org/10.1109/38.656788)
- **Spherical-harmonic probes** (2001): Compress each probe's lighting into 9 spherical-harmonic coefficients that are cheap to evaluate per pixel. Cost: very low. Good: smooth, tiny storage. Watch out: only low-frequency light; no sharp bounces. [An efficient representation for irradiance environment maps](https://doi.org/10.1145/383259.383317)
- **Voxel cone tracing** (2011): Voxelize the scene into a mip-mapped 3D texture and trace a few wide cones through it per pixel. Cost: high memory and voxelization cost. Good: fully dynamic diffuse and glossy bounce. Watch out: light leaks, voxel resolution limits. [Interactive Indirect Illumination Using Voxel Cone Tracing](https://doi.org/10.1111/j.1467-8659.2011.02063.x)
- **DDGI (ray-traced probes)** (2019, NVIDIA): A probe grid updated every frame with a few rays per probe, storing distance too so probes behind walls are ignored. Cost: medium. Good: dynamic, leak-resistant, scalable. Watch out: still low-frequency; needs probe placement care. [Dynamic Diffuse Global Illumination with Ray-Traced Irradiance Fields](https://jcgt.org/published/0008/02/01/)
- **Lumen** (2022, Unreal Engine 5): A hybrid: screen traces first, then signed distance fields or hardware rays, with a surface cache and radiance caching. Cost: high, scalable. Good: dynamic GI and reflections without baking. Watch out: noise and lag after fast lighting changes; heavy on low-end hardware. [Lumen: Real-time Global Illumination in Unreal Engine 5](https://advances.realtimerendering.com/s2022/index.html)
- **Path-traced GI** (2023 → (e.g. Cyberpunk 2077 RT Overdrive)): Trace full light paths per pixel with resampling (ReSTIR) and heavy denoising. Cost: very high. Good: closest to ground truth, unified lighting. Watch out: top-end GPUs only; relies on upscaling and frame generation. [RT: Overdrive in Cyberpunk 2077 Ultimate Edition - Pushing Path Tracing One Step Further](https://www.nvidia.com/en-us/on-demand/session/gdc24-gdc1002/)

**VR:** On standalone headsets bake everything: lightmaps plus probes are the only GI that fits a mobile GPU at 72-90 Hz. On PC VR or PSVR2, dynamic GI must be rendered for both eyes at high resolution; prefer baked lighting and reserve dynamic GI for low-frequency probe updates spread over many frames.

**Why it works (brain):** People are surprisingly bad at spotting lighting that is inconsistent across a scene. In tests with natural-looking scenes and altered photographs, an object lit from the wrong direction was very hard to find when that was the only cue, which suggests the visual system does not check that local lighting estimates agree globally. *Caveat: This is about lighting direction on objects, not about color bleeding or overall brightness; missing GI often reads as flat, dark corners, which people do notice.* — [Perceiving Illumination Inconsistencies in Scenes](https://doi.org/10.1068/p5418), Yuri Ostrovsky, Patrick Cavanagh, Pawan Sinha, 2005


### Lightmaps (baked lighting)

*Pay for bounce light once at build time, read it back as a texture forever*

**Spec:** Bake indirect lighting for static geometry: generate a second UV set per mesh (non-overlapping, charts padded by at least 2 texels at the target resolution, texel density matched within 2x across the scene), pack into atlases, path-trace each texel with N bounces and denoise. At runtime sample the lightmap with UV2 for static objects and add realtime direct light only where needed. Light dynamic objects from baked light probes. Provide a texel-density checker view and a seam/overlap validator, and fail the build on overlapping lightmap UVs.


**Symptoms:** dark lines or light leaks along mesh seams and corners; blocky or blurry shadows that vary from wall to wall; moving characters look too bright or too dark against the level; shadows remain where a moved object used to be; bake times of hours for a small edit

**References**

- ★ [Graphics Programming Black Book, Ch. 68: Quake's Lighting Model](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-68.md) — Michael Abrash, 1997. Precomputed lightmaps combined with textures in a surface cache: the baked-lighting approach Half-Life later inherited.
- [Shading in Valve's Source Engine](https://cdn.fastly.steamstatic.com/apps/valve/2006/SIGGRAPH06_Course_ShadingInValvesSourceEngine.pdf) — Jason L. Mitchell, Gary McTaggart, Chris Green, 2006. Radiosity normal mapping: baked light stored for three basis directions so normal maps still respond to it; plus the ambient cube that lights moving characters from the bake.
- [VRAD](https://developer.valvesoftware.com/wiki/VRAD) — Valve, 2026. Source's lighting compiler: bounces light through the compiled BSP with radiosity and writes lightmaps, ambient samples and per-vertex prop lighting.
- [Generate lightmap UVs](https://docs.unity3d.com/6000.0/Documentation/Manual/LightingGiUvs-GeneratingLightmappingUVs.html) — Unity Technologies, 2024. Rules for a good lightmap UV set (inside 0-1, no overlaps, enough margin, even texel density) and Unity's automatic generation settings.
- [Understanding Lightmapping in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/understanding-lightmapping-in-unreal-engine) — Epic Games, 2025. Why every face needs unique, padded lightmap UV space and how Unreal generates lightmap UVs on import.
- [GPU Lightmass Global Illumination in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/gpu-lightmass-global-illumination-in-unreal-engine) — Epic Games, 2025. Unreal's GPU path-traced lightmap baker, the faster replacement for CPU Lightmass.
- [Using Lightmap global illumination](https://docs.godotengine.org/en/stable/tutorials/3d/global_illumination/using_lightmap_gi.html) — Godot Engine contributors, 2024. Godot's LightmapGI: GPU baking, the UV2 slot it reserves, and how it compares with VoxelGI and SDFGI.

**Engines**

- Unity: Mark objects Contribute GI, enable Generate Lightmap UVs on import (or author UV2), set lights to Baked or Mixed and bake with the Progressive Lightmapper on CPU or GPU. Add Light Probes (or APV in URP/HDRP) for dynamic objects.
- Unreal: Static and Stationary lights bake with Lightmass or GPU Lightmass; lightmap UVs go in a separate UV channel, generated on import by default. Set Lightmap Resolution per mesh and check the Lightmap Density view mode.
- Godot: Add a LightmapGI node, set meshes to static bake mode with UV2 (generate it on import), and bake on the GPU. Lightmaps also store probes for dynamic objects.

**VR:** Baked lighting is the main reason standalone VR scenes look good: on Quest-class GPUs one lightmap fetch replaces realtime shadows and GI. Watch atlas memory and use compressed formats. Lightmap resolution is more visible in VR because players walk up to walls, so spend texels where they can get close. PC VR and PSVR2 have more headroom but the same trade-offs apply.


### Real-time ray tracing

*Rays are cheap to cast, expensive to shade*

**Spec:** Add hybrid ray-traced shadows: keep rasterised G-buffer, build one BLAS per static mesh at load (prefer fast trace), refit skinned meshes each frame with full rebuilds every N frames, rebuild the TLAS each frame, and in a compute pass use inline ray queries (RayQuery) from each pixel toward one jittered point on the light with ACCEPT_FIRST_HIT_AND_END_SEARCH. Trace at 1 ray per pixel, mark alpha-tested geometry non-opaque only where needed, then denoise. Log BLAS build time, TLAS build time and trace time separately.


**Symptoms:** GPU frame time spikes when many skinned characters appear; ray-traced shadows look noisy or speckled; frame time scales with how many rough reflective surfaces are on screen; foliage makes ray tracing much slower; acne or dark speckles on surfaces with RT shadows

**References**

- ★ [Ray Tracing Gems](https://doi.org/10.1007/978-1-4842-4427-2) — Eric Haines, Tomas Akenine-Moller (eds.), 2019. Free collection on DXR basics, ray offsets, BVH use, hybrid rendering and denoising from people who shipped RT games.
- [Hybrid Rendering for Real-Time Ray Tracing](https://media.contentapi.ea.com/content/dam/ea/seed/presentations/2019-ray-tracing-gems-chapter-25-barre-brisebois-et-al.pdf) — Colin Barre-Brisebois, Henrik Halen, Graham Wihlidal, Andrew Lauritzen, Jasper Bekkers, Tomasz Stachowiak, Johan Andersson, 2019. PICA PICA: which effects to rasterise, compute or trace, with budgets for shadows, reflections, AO and GI.
- [DirectX Raytracing (DXR) Functional Spec](https://microsoft.github.io/DirectX-Specs/d3d/Raytracing.html) — Microsoft, 2024. Authoritative definitions of BLAS/TLAS, shader tables, ray flags, and the inline raytracing (RayQuery) model.
- [Maximizing Parallelism in the Construction of BVHs, Octrees, and k-d Trees](https://doi.org/10.2312/EGGH/HPG12/033-037) — Tero Karras, 2012. Fast parallel BVH builds on the GPU, the kind of build behind per-frame acceleration structure updates.
- [An improved illumination model for shaded display](https://doi.org/10.1145/358876.358882) — Turner Whitted, 1980. The classic recursive ray tracer: shadow, reflection and refraction rays.
- [Video Series: Shiny Pixels and Beyond: Real-Time Ray Tracing at SEED](https://developer.nvidia.com/blog/video-series-shiny-pixels-and-beyond-real-time-raytracing-at-seed/) — NVIDIA, 2018. The GDC 2018 SEED talk in video form: early hybrid RT with half-resolution reflections and spatiotemporal filtering.
- [Hardware Ray Tracing in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/hardware-ray-tracing-in-unreal-engine) — Epic Games, 2024. Which effects use hardware RT in UE5, project settings and performance notes.
- [Ray Tracing in One Weekend](https://raytracing.github.io/books/RayTracingInOneWeekend.html) — Peter Shirley, Trevor David Black & Steve Hollasch, 2025 — *Rays, a Simple Camera, and Background*. Follow a primary ray from a pixel through a virtual camera into the scene.

**Engines**

- Unity: HDRP only: enable DXR in the HDRP asset and use ray-traced shadows, reflections, AO and GI overrides; the RayTracingAccelerationStructure API is available for custom passes.
- Unreal: Enable Support Hardware Ray Tracing; Lumen can use it for GI and reflections, plus ray-traced shadows and translucency. Use ProfileGPU and ray tracing debug views to find costly instances.
- Godot: No built-in hardware ray tracing in the stable release at time of writing; SDFGI and VoxelGI give ray-traced-style effects through software tracing of distance fields and voxels.

**VR:** Not practical on standalone headsets (no RT hardware, strict thermal budgets). On PC VR and PSVR2-class hardware, two eyes at high resolution and 90-120 Hz leave very little for rays; if used at all, keep it to low-resolution, low-ray-count effects like soft shadows for a few lights, and keep the denoiser stable between eyes.


### Path tracing

*Random paths, averaged until the noise goes away*

**Spec:** Write a path tracer for the reference/photo mode: per pixel, trace a camera ray, at each hit do next-event estimation to one light chosen by power (with MIS against BRDF sampling), sample the next direction from the BRDF, apply Russian roulette after 3 bounces, accumulate progressively while the camera is still, and reset on any change. For real-time, use ReSTIR DI for direct lighting with temporal and spatial reuse at 1 spp, and feed the result plus albedo, normal, depth and motion vectors to a denoiser.


**Symptoms:** image is grainy and only clears up when the camera stops; bright single-pixel fireflies sparkle; small bright lights are lost in noise; frame time is fine but the denoised image is blurry or smeared; scenes with many lights are much noisier than scenes with one

**References**

- ★ [Physically Based Rendering: From Theory to Implementation (4th ed.)](https://pbr-book.org/4ed/contents) — Matt Pharr, Wenzel Jakob, Greg Humphreys, 2023. The standard reference on Monte Carlo integration, importance sampling, MIS and path tracing, with full source code. Free online.
- [Spatiotemporal reservoir resampling for real-time ray tracing with dynamic direct lighting](https://doi.org/10.1145/3386569.3392481) — Benedikt Bitterli, Chris Wyman, Matt Pharr, Peter Shirley, Aaron Lefohn, Wojciech Jarosz, 2020. ReSTIR: reservoir-based resampling with temporal and spatial reuse, making scenes with millions of dynamic lights feasible at 1 spp.
- [ReSTIR GI: Path Resampling for Real-Time Path Tracing](https://doi.org/10.1111/cgf.14378) — Y. Ouyang, S. Liu, M. Kettunen, M. Pharr, J. Pantaleoni, 2021. Extends ReSTIR from direct light to indirect bounces by reusing secondary path samples.
- [The rendering equation](https://doi.org/10.1145/15886.15902) — James T. Kajiya, 1986. Defines the integral every path tracer estimates, and introduces path tracing itself.
- [Optimally combining sampling techniques for Monte Carlo rendering](https://doi.org/10.1145/218380.218498) — Eric Veach, Leonidas J. Guibas, 1995. Multiple importance sampling: the balance and power heuristics used in nearly every path tracer.
- [Ray Tracing: The Rest of Your Life](https://raytracing.github.io/books/RayTracingTheRestOfYourLife.html) — Peter Shirley, Trevor David Black, Steve Hollasch, 2025. Short, hands-on introduction to Monte Carlo, PDFs and importance sampling in a toy path tracer.
- [RT: Overdrive in Cyberpunk 2077 Ultimate Edition - Pushing Path Tracing One Step Further](https://www.nvidia.com/en-us/on-demand/session/gdc24-gdc1002/) — NVIDIA, CD PROJEKT RED, 2024. A shipped real-time path tracer: ReSTIR GI, radiance caching and DLSS Ray Reconstruction in an open-world game.

**Engines**

- Unity: HDRP Path Tracing override: progressive, accumulates while the camera is still; intended for reference and cinematics, with the OptiX/OIDN denoisers available.
- Unreal: The Path Tracer viewport/MRQ mode is an offline-quality reference that accumulates samples; real-time games instead use Lumen or RTXDI/ReSTIR via the NVIDIA plugins.
- Godot: No built-in path tracer; bake references with LightmapGI or an external renderer, and compare screenshots.

**VR:** Real-time path tracing is out of reach for standalone VR and impractical for PC VR and PSVR2 at 90-120 Hz stereo. Use a path tracer offline to bake lightmaps and probes, or as a reference to check that baked VR lighting matches.


### Ray tracing denoisers

*Reuse last frame's samples without dragging its ghosts*

**Spec:** Denoise ray-traced diffuse GI per frame: demodulate albedo, reproject history with motion vectors, reject history where depth or normal differ beyond thresholds, accumulate with alpha = max(1/historyLength, 0.05) and track history length per pixel; estimate variance from temporal luminance moments (spatially for pixels with fewer than 4 frames of history); run 5 à-trous iterations with depth, normal and variance-scaled luminance edge-stopping; clamp history to the neighborhood color box to limit ghosting; remodulate albedo. Feed separate signals (diffuse, specular, shadow) to separate denoisers.


**Symptoms:** ghost trails behind moving characters in reflections or GI; a light switches off but the room fades to dark over a second; noisy halos appear around objects as they move (disocclusion); blotchy, crawling patterns on flat walls; textures look smeared on surfaces with ray-traced lighting

**References**

- ★ [Spatiotemporal variance-guided filtering: real-time reconstruction for path-traced global illumination](https://doi.org/10.1145/3105762.3105770) — Christoph Schied, Anton Kaplanyan, Chris Wyman, Anjul Patney, Chakravarty R. Alla Chaitanya, John Burgess, Shiqiu Liu, Carsten Dachsbacher, Aaron Lefohn, Marco Salvi, 2017. SVGF: temporal accumulation, variance estimation and an edge-aware à-trous filter. The template most game denoisers still follow.
- [Gradient Estimation for Real-time Adaptive Temporal Filtering](https://doi.org/10.1145/3233301) — Christoph Schied, Christoph Peters, Carsten Dachsbacher, 2018. A-SVGF: detects where lighting changed and drops history there, fixing the lag and ghosting of plain temporal accumulation.
- [NVIDIA Real-time Denoising (NRD) library](https://github.com/NVIDIA-RTX/NRD) — NVIDIA, 2024. Production denoisers: REBLUR (recurrent blur), RELAX (à-trous, designed for RTXDI) and SIGMA (shadows), with integration notes on inputs and motion vectors.
- [Generate Groundbreaking Ray-Traced Images with Next-Generation NVIDIA DLSS](https://developer.nvidia.com/blog/?p=69920) — NVIDIA, 2023. DLSS 3.5 Ray Reconstruction: a single network replacing hand-tuned denoisers, and what inputs it needs.
- [Q2VKPT](http://brechpunkt.de/q2vkpt/) — Christoph Schied, 2019. A fully path-traced Quake II using A-SVGF-style denoising; the code base that became Quake II RTX. Good for seeing a full denoiser in a real game.
- [Q2RTX](https://github.com/NVIDIA/Q2RTX) — NVIDIA, 2019. NVIDIA's Quake II RTX source: path tracing plus denoising in a complete, playable game.

**Engines**

- Unity: HDRP has built-in denoisers on each ray-traced effect (and temporal accumulation for path tracing); the NVIDIA DLSS package exposes Ray Reconstruction in recent HDRP versions on supported GPUs.
- Unreal: Lumen and ray-traced effects have built-in denoisers; the NVIDIA DLSS plugin adds Ray Reconstruction, and the NRD/RTXDI branches and plugins expose NVIDIA's denoisers.
- Godot: No ray-traced denoiser is needed for its built-in GI; SDFGI and VoxelGI use temporal and spatial filtering internally, and TAA/FSR2 handle general temporal noise.

**VR:** Temporal denoisers are dangerous in VR: head motion causes constant disocclusion, ghosting is very visible, and differences between the two eyes' denoised results break stereo. If you trace anything in VR, denoise both eyes consistently, keep history short and prefer signals that are already low-noise (baked or probe-based).


## Performance


### Profiling and instrumentation

*Measure first, then name what you measured*

**Spec:** Profile a packaged development build on the target device with vsync off and a repeatable capture path (a flythrough or a replay). First find the bound thread (game, render, GPU) with the frame-time overview, then add named scopes around every game system (AI, abilities, UI, spawning) and counters for the things that scale (active AI, projectiles, draw calls). Track the worst frames and the 99th percentile, not the average, and keep the captures so before/after comparisons are real.


**Symptoms:** frame drops but nobody can say which system causes them; the profiler shows one large Tick or Update block with nothing named inside; an optimization 'helped' in the editor but changed nothing on device; numbers differ wildly between runs because vsync or editor overhead is still on; memory grows over a session and there is no per-system breakdown

**References**

- ★ [Unreal Insights in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/unreal-insights-in-unreal-engine) — Epic Games, 2026. Official overview of the trace-based profiler: timing, counters, memory and networking views, and trace channels.
- [ProfilerMarker](https://docs.unity3d.com/ScriptReference/Unity.Profiling.ProfilerMarker.html) — Unity, 2026. Unity's low-overhead way to add named scopes to C# code so they appear in the Profiler timeline.
- [The Profiler](https://docs.godotengine.org/en/stable/tutorials/scripting/debug/the_profiler.html) — Godot Engine, 2026. Godot's built-in profiler: frame, physics and script function times, and how to read them.
- [Tracy: Frame profiler](https://github.com/wolfpld/tracy) — Bartosz Taudul, 2026. Engine-agnostic open-source frame profiler with CPU/GPU zones, locks and memory; the usual choice for custom engines, with community integrations for Godot and Unity.
- [Adding Counters & Traces to Unreal Insights & Stats System](https://tomlooman.com/unreal-engine-profiling-stat-commands/) — Tom Looman, 2026. Concrete macros for instrumenting game code in Unreal: SCOPE_CYCLE_COUNTER, TRACE_COUNTER_SET, SCOPED_NAMED_EVENT, and custom `stat` groups shown in the viewport.
- [Unreal Engine Game Optimization on a Budget](https://tomlooman.com/unreal-engine-optimization-talk/) — Tom Looman, 2022. Profiling checklist (packaged build, vsync off, lighting built), finding the bottleneck, Insights trace channels and bookmarks, `memreport -full` and `DumpTicks`.

**Engines**

- Unity: Profiler window (CPU, GPU, Memory modules) attached to a development build; ProfilerMarker.Auto() for your own scopes; Profile Analyzer to compare captures; Memory Profiler package for snapshots.
- Unreal: Unreal Insights with -trace=default,counters (or `trace.start` at runtime); `stat unit`, `stat gpu`, `stat game`; SCOPE_CYCLE_COUNTER / SCOPED_NAMED_EVENT / TRACE_COUNTER_SET for game code; `memreport -full` and `obj list class=` for memory.
- Godot: Debugger > Profiler and Visual Profiler (CPU/GPU per frame); Monitors tab for counts and memory; Performance.add_custom_monitor() for your own counters; Tracy via GDExtension for deeper captures.

**VR:** Profile on the headset and make sure reprojection is visible in the capture, because it hides missed frames. Check both CPU and GPU against the refresh-rate budget (11.1 ms at 90 Hz, 8.3 ms at 120 Hz) and use the platform's own GPU tools for per-eye cost.


### Draw calls

*Fewer, larger orders for the GPU*

**Spec:** Group objects by mesh and material and draw each group with one instanced call, with a buffer of transforms and any per-object values such as tint. Merge small static props when they use the same material and stand close together. Cut down the number of unique materials first, because each one starts a new group.


**Symptoms:** render thread / CPU-bound with a cheap GPU frame; thousands of draw calls for repeated props; SetPass calls high in Unity stats

**References**

- ★ [Batch, Batch, Batch: What Does It Really Mean?](https://www.nvidia.com/docs/IO/8228/BatchBatchBatch.pdf) — Matthias Wloka (NVIDIA), 2003. The classic measurement of per-draw-call CPU cost and why batching, instancing and atlasing matter. Numbers are dated, the reasoning still holds.
- [Approaching Zero Driver Overhead in OpenGL](https://gdcvault.com/play/1020791/Approaching-Zero-Driver-Overhead-in) — Cass Everitt, Tim Foley, John McDonald, Graham Sellers, 2014. Multi-draw indirect, persistent buffers and bindless: how modern APIs remove per-draw overhead.
- [GPU-Driven Rendering Pipelines](https://advances.realtimerendering.com/s2015/aaltonenhaar_siggraph2015_combined_final_footer_220dpi.pdf) — Ulrich Haar, Sebastian Aaltonen (Ubisoft), 2015. Moving culling and draw submission to the GPU, the approach behind Unity's GPU Resident Drawer and Nanite.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) — Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018 — *§18.4 Optimization (API calls, batching, instancing)*. Where draw-call cost comes from and the ordering of fixes.
- [GPU Gems 2: Programming Techniques for High-Performance Graphics and General-Purpose Computation](https://developer.nvidia.com/gpugems/gpugems2/copyright) — Matt Pharr (ed.), 2005 — *Ch. 3 Inside Geometry Instancing*. The instancing methods (and their trade-offs) that cut per-object draw cost for repeated meshes.
- [Optimizing the Graphics Pipeline With Compute](https://gdcvault.com/play/1023109/Optimizing-the-Graphics-Pipeline-With) — Graham Wihlidal (Frostbite / EA), 2016. Culling and compacting triangles in compute before they reach the fixed-function pipeline, the GPU-side half of cutting draw and geometry cost.

**Engines**

- Unity: SRP Batcher (same shader variant), GPU Resident Drawer (Unity 6, BatchRendererGroup), Graphics.RenderMeshInstanced, Static Batching. Check Frame Debugger for why batches break.
- Unreal: Instanced Static Mesh / HISM components; auto-instancing of identical static meshes; Nanite for high-poly geometry. `stat scenerendering` for draw counts.
- Godot: MultiMeshInstance3D for repeated meshes; the renderer batches 2D automatically.

**VR:** Use single-pass stereo (Multiview on Quest and other Android headsets, single-pass instanced on PC VR and consoles) so each draw renders both eyes; otherwise draw calls double. Check the stereo rendering mode in each platform's XR plug-in settings, because it is set per provider.


### Overdraw

*Painting the same pixel again and again*

**Spec:** Measure it with the engine's overdraw view. Draw solid objects from front to back. For transparent effects, use fewer and larger textures with more detail in them, cut the sprite's shape close to the visible part, and fade them out near the camera. Draw heavy smoke at half resolution and blend it back.


**Symptoms:** GPU-bound when smoke or particles fill the screen; frame drops when close to transparent effects; fill rate bound on high resolutions

**References**

- ★ [High-Speed, Off-Screen Particles (GPU Gems 3, Ch. 23)](https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-23-high-speed-screen-particles) — Iain Cantlay (NVIDIA), 2007. Render translucent effects at half or quarter resolution and composite, cutting fill cost by 4–16x.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) — Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018 — *Ch. 18 Pipeline Optimization (locating the bottleneck, fill rate), §5.5 Transparency*. How to find whether you are pixel-bound and what overdraw costs.
- [Optimization view modes (Shader Complexity, Quad Overdraw)](https://dev.epicgames.com/documentation/en-us/unreal-engine/viewport-modes-in-unreal-engine) — Unreal Engine docs, 2024. Built-in visualizations that show overdraw and quad inefficiency directly.
- [Michael Abrash's Graphics Programming Black Book, Special Edition](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-66.md) — Michael Abrash, 1997 — *Ch. 66: Quake's Hidden-Surface Removal*. How Quake's software renderer avoided drawing pixels twice using sorted spans, a direct look at fighting overdraw.
- [Doom Engine source code review](https://fabiensanglard.net/doomIphone/doomClassicRenderer.php) — Fabien Sanglard, 2010. Step-by-step pictures of DOOM's renderer: walk the BSP front to back, clip wall segs against an occlusion array, then fill floors and ceilings from visplanes.
- [Michael Abrash's Graphics Programming Black Book, Special Edition](https://github.com/jagregory/abrash-black-book) — Michael Abrash, 1997 — *Ch. 66 Quake's Hidden-Surface Removal; Ch. 67 Sorted Spans in Action*. Sorted spans let Quake draw each world pixel once, a software answer to overdraw.

**Engines**

- Unity: Scene view > Overdraw draw mode (URP: Rendering Debugger > Overdraw). Sprite Mesh Type = Tight; Particle Renderer > Max Particle Size.
- Unreal: Optimization Viewmodes > Shader Complexity and Quad Overdraw; Niagara Sub UV cutout (Bounding Geometry) to trim sprites.
- Godot: Viewport debug draw > Overdraw.

**VR:** VR is almost always fill-rate bound: two high-resolution views, and a mobile GPU on standalone headsets. Fixed foveated rendering (Quest, most PC runtimes) or eye-tracked foveation (PSVR2, Quest Pro, Varjo) helps; still keep large translucent planes and screen-filling particles away from the camera.


### Frustum culling

*Do not draw what the camera cannot see*

**Spec:** Leave the engine's culling on. Make sure each object's bounds cover everything it can show, including animation, particles and vertices moved by a shader. Split very large meshes so parts of them can be skipped. Test shadow casters against the light's view, because something behind you can still throw a shadow in front of you.


**Symptoms:** skinned or procedural objects pop out at screen edges; lots of off-screen objects still rendered; culling cost itself is high

**References**

- ★ [View frustum culling](https://fgiesen.wordpress.com/2010/10/17/view-frustum-culling/) — Fabian Giesen, 2010. Short and precise: plane tests for spheres and boxes, the 'p-vertex' trick, and what to optimize.
- [Hierarchical Geometric Models for Visible Surface Algorithms](https://doi.org/10.1145/360349.360354) — James H. Clark, 1976. Introduced bounding-volume hierarchies for culling and the idea of level of detail.
- [Optimized View Frustum Culling Algorithms for Bounding Boxes](https://doi.org/10.1080/10867651.2000.10487517) — Ulf Assarsson, Tomas Möller, 2000. Faster box tests, plane coherency and octant tests.
- [Fast Extraction of Viewing Frustum Planes from the World-View-Projection Matrix](https://www.gamedevs.org/uploads/fast-extraction-viewing-frustum-planes-from-world-view-projection-matrix.pdf) — Gil Gribb, Klaus Hartmann, 2001. The standard way to get the six planes straight from the matrix.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) — Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018 — *Ch. 19 Acceleration Algorithms (§19.4 View Frustum Culling, occlusion culling)*. Culling in context with occlusion, portals and GPU-driven approaches.
- [Foundations of Game Engine Development, Volume 2: Rendering](https://foundationsofgameenginedev.com/) — Eric Lengyel, 2019 — *§9.3 Bounding Volumes; §9.4 Frustum Culling*. Sphere and box visibility tests against the view frustum.
- [Michael Abrash's Graphics Programming Black Book, Special Edition](https://github.com/jagregory/abrash-black-book) — Michael Abrash, 1997 — *Ch. 65 3-D Clipping and Other Thoughts*. Clipping polygons to the view frustum planes.

**Engines**

- Unity: Automatic. Fix bounds: Renderer.localBounds, SkinnedMeshRenderer.updateWhenOffscreen, Mesh.RecalculateBounds after procedural edits. Occlusion Culling window for baked occlusion.
- Unreal: Automatic (plus HZB occlusion). Fix with Bounds Scale or custom bounds on the component; 'show Bounds' to inspect.
- Godot: Automatic. GeometryInstance3D.custom_aabb or extra_cull_margin for shader-displaced meshes.

**VR:** Cull against the union of both eye frusta (engines do this in single-pass stereo). Vertex-animated foliage and shader-displaced meshes need enlarged bounds or they pop at the edge of one eye only.


### Level of detail

*Simpler models for things far away*

**Spec:** Make two to four versions, each with a half to a quarter of the triangles before it. Choose by the share of the screen the object covers, not by distance alone, so zoom and field of view are included. Switch back at a slightly larger size than you switch down, about 10%, to stop flicker. Fade between versions where the swap is visible.


**Symptoms:** too many triangles in the distance; visible popping between LODs; LODs flicker at a threshold distance

**References**

- ★ [Level of Detail for 3D Graphics](https://www.sciencedirect.com/book/9781558608382/level-of-detail-for-3d-graphics) — Luebke, Reddy, Cohen, Varshney, Watson, Huebner, 2002 — *Part II Application (selection, transitions, hysteresis) and Part III Advanced issues (perceptual metrics)*. The full reference on choosing screen-space error metrics, hysteresis and blending.
- [Surface Simplification Using Quadric Error Metrics](https://doi.org/10.1145/258734.258849) — Michael Garland, Paul S. Heckbert, 1997. The edge-collapse simplifier used by most LOD generators (meshoptimizer, Simplygon-style tools).
- [Progressive Meshes](https://doi.org/10.1145/237170.237216) — Hugues Hoppe, 1996. Continuous LOD via reversible edge collapses and geomorphing between levels.
- [Nanite: A Deep Dive](https://advances.realtimerendering.com/s2021/Karis_Nanite_SIGGRAPH_Advances_2021_final.pdf) — Brian Karis, Rune Stubbe, Graham Wihlidal (Epic Games), 2021. How cluster-based, screen-space-error LOD removes discrete LOD switching entirely.
- [meshoptimizer](https://github.com/zeux/meshoptimizer) — Arseny Kapoulkine, 2025. Fast production-quality simplifier and vertex cache optimizer for generating LODs.
- [Unreal Engine Game Optimization on a Budget](https://tomlooman.com/unreal-engine-optimization-talk/) — Tom Looman, 2022. The animation section covers LOD for skeletal meshes, the part static-mesh LOD guides skip: Update Rate Optimization (URO) for distant characters, VisibilityBasedAnimTickOption, OnlyTickPoseWhenRendered, and the Animation Compression Library.
- [GPU Gems 2: Programming Techniques for High-Performance Graphics and General-Purpose Computation](https://developer.nvidia.com/gpugems/gpugems2/copyright) — Matt Pharr (ed.), 2005 — *Ch. 2 Terrain Rendering Using GPU-Based Geometry Clipmaps*. Nested rings of terrain detail around the camera, updated incrementally, as used for large height-map terrain.
- [Introduction to Turing Mesh Shaders](https://developer.nvidia.com/blog/introduction-turing-mesh-shaders/) — Christoph Kubisch (NVIDIA), 2018. Meshlets and task/mesh shaders: per-cluster culling and LOD selection on the GPU, the model Nanite-style renderers build on.

**Engines**

- Unity: LODGroup (switches by screen relative height), Fade Mode Cross Fade + LOD Cross Fade in URP; Mesh LOD (Unity 6.2+) for auto-generated LODs.
- Unreal: Static Mesh LOD Screen Size and auto LOD generation; Nanite for most static geometry; HLOD for distant clusters. For skeletal meshes: Update Rate Optimization (bEnableUpdateRateOptimizations), VisibilityBasedAnimTickOption, and the Animation Budget Allocator.
- Godot: Automatic mesh LOD on import (lod_bias), visibility ranges (HLOD) with fade.

**VR:** Pick LODs by per-eye screen size, and use dithered cross-fade: popping is much more noticeable in a headset. Large LOD bias for distant objects is cheap because VR resolution falls off at the periphery with foveation.


### Occlusion culling

*Skip what is behind the wall*

**Spec:** Enable occlusion culling where large opaque occluders hide many objects (cities, interiors, terrain ridges): mark big static walls, buildings and terrain as occluders, small props only as occludees, bake visibility for static levels or use GPU hierarchical-Z culling for dynamic ones, and confirm with the engine's culling visualization and draw-call counts that it removes more than it costs.


**Symptoms:** draw calls stay high in interiors and cities even though little is visible; frame time does not drop when looking at a wall; objects pop in when a door opens

**References**

- ★ [Hierarchical Z-Buffer Visibility](https://doi.org/10.1145/166117.166147) — Ned Greene, Michael Kass, Gavin Miller, 1993. The depth pyramid used by most GPU occlusion culling today.
- [Visibility Culling using Hierarchical Occlusion Maps](https://doi.org/10.1145/258734.258781) — Hansong Zhang, Dinesh Manocha, Tom Hudson, Kenneth E. Hoff III, 1997. Occluder selection and occlusion maps, the basis of many runtime systems.
- [Occlusion culling](https://docs.unity3d.com/Manual/OcclusionCulling.html) — Unity, 2024. Umbra-based baked occlusion: occluder/occludee flags, bake settings and visualization.
- [Visibility and Occlusion Culling](https://dev.epicgames.com/documentation/en-us/unreal-engine/visibility-and-occlusion-culling-in-unreal-engine) — Epic Games, 2024. Hardware occlusion queries, HZB, precomputed visibility and the debug views.
- [Real-Time Rendering, 4th ed.](https://www.realtimerendering.com/) — Akenine-Möller, Haines, Hoffman, Pesce, Iwanicki, Hillaire, 2018 — *Ch. 19 Acceleration Algorithms (occlusion culling)*. Occlusion queries, HZB and portal systems.
- [Unreal Engine Game Optimization on a Budget](https://tomlooman.com/unreal-engine-optimization-talk/) — Tom Looman, 2022. Occlusion and distance culling in practice: reduce the number of primitives considered (level streaming, HLOD, distance culling), find wasteful queries on tiny or far objects in RenderDoc, and note that Nanite uses a two-pass HZB on the GPU instead of per-object queries.
- [Doom Engine source code review](https://fabiensanglard.net/doomIphone/doomClassicRenderer.php) — Fabien Sanglard, 2010. Step-by-step pictures of DOOM's renderer: walk the BSP front to back, clip wall segs against an occlusion array, then fill floors and ceilings from visplanes.
- [DOOM source: r_bsp.c — BSP walk and solidsegs](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/r_bsp.c) — id Software, 1997. R_RenderBSPNode walks the tree front to back; the solidsegs array records screen columns already covered so hidden walls are skipped.
- [Visibility preprocessing for interactive walkthroughs](https://doi.org/10.1145/127719.122725) — Seth J. Teller, Carlo H. Séquin, 1991. The cell-and-portal visibility precomputation that Quake's PVS builds on: work out offline which cells can ever see which.
- [Michael Abrash's Graphics Programming Black Book, Special Edition](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-64.md) — Michael Abrash, 1997 — *Ch. 64: Quake's Visible-Surface Determination*. Why Quake moved from runtime clipping to a precomputed potentially visible set per BSP leaf, and the dead ends on the way there.
- [Quake Source Code Review: rendition](https://fabiensanglard.net/quakeSource/quakeSourceRendition.php) — Fabien Sanglard, 2009. Shows the PVS as a per-leaf bit vector, and why it is run-length compressed to fit 1996 PC memory.
- [PVS](https://developer.valvesoftware.com/wiki/PVS) — Valve, 2026. What the potentially visible set is in GoldSrc/Source maps and how the map compiler computes it; useful for level designers controlling what draws.
- [GPU Gems: Programming Techniques, Tips, and Tricks for Real-Time Graphics](https://developer.nvidia.com/gpugems/gpugems/contributors) — Randima Fernando (ed.), 2004 — *Ch. 29 Efficient Occlusion Culling*. Hardware occlusion queries, how to avoid stalling on their results, and when they pay off.
- [GPU Gems 2: Programming Techniques for High-Performance Graphics and General-Purpose Computation](https://developer.nvidia.com/gpugems/gpugems2/copyright) — Matt Pharr (ed.), 2005 — *Ch. 6 Hardware Occlusion Queries Made Useful*. Coherent hierarchical culling: reuse last frame's query results so the CPU never waits on the GPU.
- [Michael Abrash's Graphics Programming Black Book, Special Edition](https://github.com/jagregory/abrash-black-book) — Michael Abrash, 1997 — *Ch. 64 Quake's Visible-Surface Determination*. The path from beam trees to the precomputed potentially visible set (PVS) that Quake shipped.
- [Practical, Dynamic Visibility for Games](https://blog.selfshadow.com/publications/practical-visibility/) — Stephen Hill, Daniel Collin, 2011. Two shipped dynamic occlusion systems (Splinter Cell: Conviction's GPU Hi-Z test and Battlefield: Bad Company's software rasterizer) with their trade-offs.

**Engines**

- Unity: Window → Rendering → Occlusion Culling (bake); Unity 6 GPU occlusion culling with the GPU Resident Drawer.
- Unreal: On by default (hardware queries / HZB; Nanite uses two-pass HZB). Cut query count with a Cull Distance Volume or per-primitive Min/Max Draw Distance on small props (non-Nanite only), plus level streaming and HLOD. `r.VisualizeOccludedPrimitives 1`, `FreezeRendering` to inspect.
- Godot: OccluderInstance3D + Bake Occluders, enabled in Project Settings (Embree-based software raster).

**VR:** One occlusion result can serve both eyes if the test uses a combined frustum; on Quest prefer baked occlusion, since GPU readback latency is costly.


### Potentially visible sets (PVS)

*Work out offline which rooms can ever see which, then skip the rest for free*

**Spec:** Add baked PVS: divide static geometry into convex cells (or reuse BSP leaves), find portals between neighboring cells, and for each cell flood outward through portals, keeping a portal only if a separating-plane or sampled ray test shows a line of sight through the whole chain. Store one bit per (cell, cell), compressed per row. At runtime: find the camera cell, fetch its row, and cull objects whose cell bit is 0 before frustum culling. Make doors toggle portals at runtime, rebake automatically on level save, and add a debug view that tints visible cells.


**Symptoms:** the frame cost barely drops when walking into a small closed room; objects pop in at doorways or around corners; everything vanishes when the camera leaves the playable area; bake times grow to hours on large levels; a newly added wall does not hide anything until the next bake

**References**

- ★ [Visibility preprocessing for interactive walkthroughs](https://doi.org/10.1145/127719.122725) — Seth J. Teller, Carlo H. Séquin, 1991. Splits a building model into cells joined by portals and works out offline which cells can ever see which; the basis of PVS in Quake-era engines.
- [Graphics Programming Black Book, Ch. 64: Quake's Visible-Surface Determination](https://github.com/jagregory/abrash-black-book/blob/master/src/chapter-64.md) — Michael Abrash, 1997. Why Quake moved from runtime clipping to a precomputed potentially visible set per BSP leaf, and the dead ends on the way there.
- [Quake Source Code Review: rendition](https://fabiensanglard.net/quakeSource/quakeSourceRendition.php) — Fabien Sanglard, 2009. Shows the PVS as a per-leaf bit vector, and why it is run-length compressed to fit 1996 PC memory.
- [PVS](https://developer.valvesoftware.com/wiki/PVS) — Valve, 2026. Defines the PVS in Source as a pre-compiled, approximate list of visleaves that might be visible from a location, with the console commands to inspect it.
- [Occlusion culling](https://docs.unity3d.com/6000.0/Documentation/Manual/OcclusionCulling.html) — Unity Technologies, 2024. Unity's baked occlusion culling: the scene is divided into cells, visibility between cells is baked, and cameras query it at runtime; also points to GPU occlusion culling in URP and HDRP.
- [Precomputed Visibility Volumes in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/precomputed-visibility-volumes-in-unreal-engine) — Epic Games, 2025. Unreal's precomputed visibility: volumes that cull actors by camera position using data built with the lighting bake.

**Engines**

- Unity: Window > Rendering > Occlusion Culling: mark static occluders and occludees, bake, and check the visualization. Use Occlusion Areas to limit where the camera can be. URP and HDRP also offer GPU occlusion culling for dynamic content.
- Unreal: Place Precomputed Visibility Volumes over playable space and build lighting; mainly worth it on low-end targets. Desktop and console rely on runtime occlusion queries by default.
- Godot: No baked PVS in Godot 4; it uses OccluderInstance3D occluders rasterised on the CPU with Embree at runtime. Godot 3.x had a Rooms and Portals system that filled a similar role.

**VR:** A baked PVS is one of the cheapest culling tools on standalone headsets like Quest, where runtime GPU queries cost frame time you do not have. Bake with the head height range and room-scale walking area in mind, and query with the point between the eyes, not one eye, so both eyes cull the same objects. On PC VR and PSVR2 it still saves CPU draw-call time.


### Portal rendering

*Look through a doorway or a mirror by rendering only what fits through it*

**Spec:** Implement see-through portals: for each visible portal (frustum test plus screen size above a threshold), compute virtualCam = otherPortal.world * inverse(thisPortal.world) * mainCam.world, build an oblique projection whose near plane is the destination portal plane, and render into either a stencil-masked region of the main target or a render texture sampled in screen space on the portal mesh. Recurse to depth 2 at most, drawing a flat fallback color at the limit. Also cull the scene through cells and portals: clip the view rectangle by each portal's screen bounds and only recurse into neighbors whose rectangle is non-empty.


**Symptoms:** objects behind a mirror or portal show up inside it; frame time doubles whenever a portal is on screen; a flash or black frame when walking through a portal; distant geometry seen through a portal flickers; facing portals freeze the game or show garbage at the deepest level

**References**

- ★ [Portals and mirrors: simple, fast evaluation of potentially visible sets](https://doi.org/10.1145/199404.199422) — David Luebke, Chris Georges, 1995. Runtime cell-and-portal culling: shrink the view through each portal's screen-space box, and handle mirrors as portals into a reflected cell.
- [Visibility preprocessing for interactive walkthroughs](https://doi.org/10.1145/127719.122725) — Seth J. Teller, Carlo H. Séquin, 1991. Splits a building model into cells joined by portals and works out offline which cells can ever see which; the basis of PVS in Quake-era engines.
- [Oblique View Frustum Depth Projection and Clipping](https://terathon.com/lengyel/Lengyel-Oblique.pdf) — Eric Lengyel, 2005. Turns the near plane into the portal or mirror plane by editing the projection matrix, so nothing behind the portal leaks into the view; also covers the depth-precision cost.
- [Coding Adventure: Portals](https://www.youtube.com/watch?v=cWpFZbjtSQg) — Sebastian Lague, 2020. A visual, step-by-step walkthrough of building see-through, walk-through portals in a game engine.
- [Rooms and Portals](https://docs.godotengine.org/en/3.5/tutorials/3d/portals/index.html) — Godot Engine contributors, 2022. A full engine implementation of rooms-and-portals culling, with tips on authoring rooms and the caveats for level designers.

**Engines**

- Unity: No built-in portal culling; use baked occlusion culling for that. For see-through portals render a second Camera into a RenderTexture (or stencil via a URP Render Objects feature) and use Camera.CalculateObliqueMatrix for the near plane.
- Unreal: Use a SceneCapture2D with a render target and its clip plane option for windows and portals, or a Planar Reflection actor for mirrors. Both re-render the scene, so limit capture size and update rate.
- Godot: Godot 4: a SubViewport with its own Camera3D, shown on the portal mesh via a ViewportTexture; clip behind the portal in the shader or with a custom projection. Godot 3.x has the Rooms and Portals culling system.

**VR:** In VR a portal needs two virtual cameras, one per eye, each with its own oblique projection; a single mono render looks flat and wrong in depth. That doubles the cost, so cap recursion at 1 on standalone headsets like Quest and lower the portal render resolution. Walking through a portal also teleports the player's view, which can be uncomfortable; keep orientation changes small or fade. The same applies on PC VR and PSVR2.


### Render scale and dynamic resolution

*Shade fewer pixels when the frame is late*

**Spec:** Render the 3D scene into a viewport of renderScale × the output size and upscale it before drawing the UI at native resolution; drive renderScale from GPU frame time (not CPU or fps) with a target ~10 % under the budget, separate up/down thresholds and a few frames of smoothing, clamp it to a minimum the art still survives (e.g. 0.6), and bias texture mip selection by log2(renderScale) so textures do not blur.


**Symptoms:** GPU-bound at native resolution; frame rate drops in heavy scenes only; image sharpness pumps up and down; textures look blurrier at lower resolution; UI text blurry after lowering resolution

**References**

- ★ [Dynamic Resolution Rendering](https://www.gamedeveloper.com/business/sponsored-feature-dynamic-resolution-rendering) — Doug Binks (Intel), 2011. The classic write-up: render into part of a target with a viewport, pick the scale from GPU time, and keep UI and post-processing at full resolution.
- [Dynamic Resolution in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/dynamic-resolution-in-unreal-engine) — Epic Games, 2024. r.DynamicRes.* settings, the frame-time budget it targets, and how it combines with screen percentage and TSR.
- [Introduction to Dynamic Resolution](https://docs.unity3d.com/Manual/DynamicResolution-introduction.html) — Unity, 2024. Unity's ScalableBufferManager and per-camera dynamic resolution, and which pipelines support it.
- [Resolution scaling](https://docs.godotengine.org/en/stable/tutorials/3d/resolution_scaling.html) — Godot Engine, 2024. Godot's 3D scale, its modes, and the automatic texture mip bias.
- [Dynamic Resolution (Unity)](https://developers.meta.com/horizon/documentation/unity/dynamic-resolution-unity/) — Meta, 2024. Quest dynamic resolution: min/max scale, how it reacts to dropped frames, and why to disable it while profiling.
- [Determine Optimal Scalability Settings for Players Hardware](https://tomlooman.com/unreal-engine-optimal-graphics-settings/) — Tom Looman, 2020. How Unreal's built-in hardware benchmark (`SynthBenchmark`, `scalability auto`, `UGameUserSettings::RunHardwareBenchmark`) scores CPU and GPU against a reference of 100 and picks scalability levels, including resolution quality, on first launch.

**Engines**

- Unity: URP/HDRP asset Render Scale; Camera Allow Dynamic Resolution + ScalableBufferManager.ResizeBuffers(); Quest: OVRManager Enable Dynamic Resolution with min/max scale.
- Unreal: r.ScreenPercentage; r.DynamicRes.OperationMode 2 with r.DynamicRes.MinScreenPercentage / MaxScreenPercentage and r.DynamicRes.FrameTimeBudget. On PC, UGameUserSettings::RunHardwareBenchmark then ApplyHardwareBenchmarkResults picks starting scalability levels.
- Godot: Project Settings → Rendering → Scaling 3D → Scale; set Viewport.scaling_3d_scale at runtime from your own GPU-time controller.

**VR:** VR adjusts the eye-buffer scale (Meta's Dynamic Resolution, PSVR2 resolution scaling, SteamVR's per-app resolution) because a missed frame costs far more than a softer one; drive it from GPU time against the 11.1 ms (90 Hz) or 8.3 ms (120 Hz) budget and keep head-locked UI on compositor layers at native resolution.


### Upscaling: spatial and temporal

*Render small, show big, keep the detail*

**Spec:** Feed the upscaler the low-resolution color, depth, per-pixel motion vectors for everything that moves (skinned meshes, particles, scrolling UVs), the sub-pixel jitter (Halton sequence) and a reactive mask for transparent effects; apply a negative mip bias of log2(renderScale); upscale before post-processing that should run at output resolution and before the UI; reset history on camera cuts; and offer quality presets (Quality ≈ 67 %, Balanced ≈ 58 %, Performance 50 %) on PC.


**Symptoms:** image blurry after lowering resolution; ghosting or smearing behind moving objects or particles; thin lines and fences break up when upscaled; textures look blurrier with upscaling on; trails after a camera cut

**References**

- ★ [DLSS 2.0: Image Reconstruction for Real-Time Rendering with Deep Learning](https://www.nvidia.com/en-us/on-demand/session/gtcsj20-s22698/) — Edward Liu (NVIDIA), 2020. How temporal reconstruction recovers detail from jittered low-resolution frames, and what inputs it needs.
- [AMD FidelityFX Super Resolution](https://gpuopen.com/fidelityfx-superresolution/) — AMD, 2024. Open-source spatial (FSR 1: edge-adaptive upsample plus RCAS sharpening) and temporal (FSR 2/3) upscalers, with integration guides covering jitter, mip bias and reactive masks.
- [High Quality Temporal Supersampling](https://advances.realtimerendering.com/s2014/index.html) — Brian Karis (Epic Games), 2014. The temporal accumulation every upscaler builds on: jitter, history reprojection and neighborhood clamping against ghosting.
- [Temporal Super Resolution](https://dev.epicgames.com/documentation/en-us/unreal-engine/temporal-super-resolution-in-unreal-engine) — Epic Games, 2024. TSR settings and screen percentage in Unreal.
- [Introduction to Spatial-Temporal Post-processing](https://docs.unity3d.com/Manual/urp/stp/stp-upscaler.html) — Unity, 2024. Unity 6's STP upscaler: requirements, how to enable it, and its debug views.
- [Exploring DLSS 2.0 in Unreal Engine](https://tomlooman.com/unreal-engine-dlss-performance/) — Tom Looman, 2021. Side-by-side quality and GPU-time measurements of DLSS against Unreal's TAA at several internal resolutions, with the render-pass cost of DLSS itself. Dated (DLSS 2.0, UE4) but a good model of how to evaluate an upscaler.

**Engines**

- Unity: URP asset → Quality → Upscaling Filter (Bilinear, FSR 1 spatial, STP temporal); HDRP adds DLSS/FSR 2 per camera. Motion vectors must be on for animated objects.
- Unreal: TSR is the default (r.AntiAliasingMethod 4) with r.ScreenPercentage; DLSS, FSR and XeSS via vendor plugins. Translucency needs 'Output Velocity' or a reactive mask.
- Godot: Scaling 3D Mode: Bilinear, FSR 1.0 (spatial) or FSR 2.2 (temporal); mip bias applied automatically.

**Technique family** (Every upscaler renders fewer native pixels to save GPU time, then reconstructs output resolution using spatial edges, prior frames, or trained neural networks.)

- **Bilinear / Bicubic** (Baseline): Interpolate neighboring rendered pixels mathematically from a single frame. Cost: nearly free. Good: zero latency, zero ghosting, works everywhere. Watch out: soft edges and shimmery sub-pixel detail.
- **Spatial edge-directed (FSR 1, NIS)** (2021): Detect local edge orientation in the current frame and sharpen along contours. Cost: very low (~0.3 ms). Good: no motion vectors needed, crisp UI-adjacent fallback, works on any GPU. Watch out: cannot invent missing sub-pixel detail; thin wires still alias.
- **Temporal analytic (TAAU, TSR, FSR 2/3)** (2018 →): Jitter camera sub-pixels each frame and accumulate history using motion vectors and neighborhood clamping. Cost: medium (~1 ms). Good: recovers near-native detail from 50–67% render scale across all GPU vendors. Watch out: disocclusion ghosting and shimmer if motion vectors or reactive masks are missing.
- **AI temporal (DLSS, XeSS)** (2020 →): Feed jittered color, depth and motion vectors into a trained neural network running on matrix hardware. Cost: medium (hardware accelerated). Good: best thin-wire reconstruction and lowest ghosting at aggressive ratios. Watch out: vendor hardware ties (or slower DP4a fallback); still needs clean engine motion vectors.

**VR:** Temporal upscalers are rarely used in VR: constant head motion makes ghosting obvious and the history fights reprojection. VR titles usually combine a modest render scale with MSAA, foveated rendering and, at most, a spatial upscale or the compositor's own sharpening.


### Shader compilation hitches

*Compile it during loading, not during the explosion*

**Spec:** Collect every pipeline state the game uses (record during playtests or use the engine's PSO precaching), ship that cache, and compile it during loading screens or the first boot with a progress bar. Precache the states for effects that appear for the first time mid-game (first explosion, first boss, weather). Keep material permutations under control, and as a fallback draw with a simpler or ubershader variant until the specialised one is ready instead of stalling the frame.


**Symptoms:** a hitch the first time an explosion, spell or new material appears, then smooth afterwards; first run after install or driver update stutters much more than later runs; hitches line up with new enemy types or areas, not with load on the CPU or GPU; stutter reports on PC that QA on a warm machine never sees; long 'compiling shaders' wait at startup or on the first level load

**References**

- ★ [Setting up PSO Precaching & Bundled PSOs for Unreal Engine](https://tomlooman.com/unreal-engine-psocaching/) — Tom Looman, 2023. Step-by-step: why PSO hitches happen, enabling `r.PSOPrecaching`, validating with `stat PSOPrecache` and Insights, then recording (-logPSO) and shipping a bundled PSO cache, with automation tips. Updated through UE 5.8.
- [PSO Precaching for Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/pso-precaching-for-unreal-engine) — Epic Games, 2026. Epic's description of how precaching collects PSOs at load time from the components and materials in a level.
- [Warm up PSOs](https://docs.unity3d.com/Manual/shader-prewarm.html) — Unity, 2026. Unity's PSO tracing and warm-up workflow (GraphicsStateCollection) for DX12, Vulkan and Metal.
- [Reducing stutter from shader (pipeline) compilations](https://docs.godotengine.org/en/stable/tutorials/performance/pipeline_compilations.html) — Godot Engine, 2026. Godot 4's approach: ubershaders and background pipeline compilation, plus what the developer still has to do.
- [Ubershaders: A Ridiculous Solution to an Impossible Problem](https://dolphin-emu.org/blog/2017/07/30/ubershaders/) — Dolphin Emulator team, 2017. Clear explanation of the problem and of the ubershader alternative: run one generic shader while the specialized pipeline compiles in the background.
- [Managing Graphics Pipeline State in Direct3D 12](https://learn.microsoft.com/en-us/windows/win32/direct3d12/managing-graphics-pipeline-state-in-direct3d-12) — Microsoft, 2026. The API-level definition of a pipeline state object and why switching to a new one is not free.

**Engines**

- Unity: Record a GraphicsStateCollection (PSO tracing) in play sessions, ship it, and call WarmUp during loading; ShaderVariantCollection.WarmUp for older pipelines; strip unused variants to keep the list small.
- Unreal: r.PSOPrecaching=1 plus a bundled PSO cache recorded with -logPSO and r.ShaderPipelineCache.Enabled; check with `stat PSOPrecache` (r.PSOPrecache.Validation=2). Advanced Shader Delivery on DX12 since UE 5.8.4.
- Godot: Godot 4.x compiles pipelines in the background and falls back to ubershaders; keep the number of distinct material/shader combinations low and show new materials once during loading if hitches remain.

**VR:** A shader hitch in VR is a dropped frame that reprojection has to cover, and a long one can freeze or black out the view. Warm up everything a level can spawn during the loading screen. Consoles (including PSVR2 on PS5) ship shaders precompiled for one GPU, so remaining hitches there are usually loading or GC; on Quest and PC VR, ship and warm a pipeline cache, since drivers and GPUs vary.


### Garbage collection hitches

*Stop making trash every frame*

**Spec:** Keep per-frame managed allocation near zero in gameplay code: reuse buffers and lists, pool spawned objects, avoid string building, boxing, closures and LINQ in hot paths. Turn on the engine's incremental or time-sliced collection, collect explicitly at natural pauses (loading, menus), and track GC allocations per frame and collection time in the profiler as a budget like any other.


**Symptoms:** a regular hitch every 30-60 seconds with no visible cause; hitches get worse the longer a session lasts or the more enemies die; the profiler shows GC or CollectGarbage spikes; heavy per-frame allocations from string building, LINQ or temporary arrays; spawning and destroying many short-lived objects such as projectiles or effects

**References**

- ★ [Taking back control of Garbage Collection in Unreal Engine](https://tomlooman.com/unreal-engine-garbage-collection-subsystem/) — Tom Looman, 2026. Ties GC to game state: pause collection during combat with GEngine->PauseGarbageCollection() and resume when calm (UE 5.8), with a working subsystem from Project Orion and the built-in safety limits.
- [Incremental Garbage Collection in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/incremental-garbage-collection-in-unreal-engine) — Epic Games, 2026. Splitting reachability analysis across frames with a per-frame time limit (gc.AllowIncrementalReachability, gc.IncrementalReachabilityTimeLimit).
- [Garbage collection modes](https://docs.unity3d.com/Manual/performance-incremental-garbage-collection.html) — Unity, 2026. Incremental versus non-incremental GC in Unity and how to control collection timing.
- [Optimizing your code for managed memory](https://docs.unity3d.com/Manual/performance-garbage-collection-best-practices.html) — Unity, 2026. Concrete ways to stop allocating every frame: caching, pooling, avoiding boxing and closures.

**Engines**

- Unity: Enable Incremental GC (Player Settings); find allocations with the Profiler's GC Alloc column; pool objects; GarbageCollector.GCMode = Disabled during critical sections with a manual collect at safe points.
- Unreal: Incremental reachability (gc.AllowIncrementalReachability=1, gc.IncrementalReachabilityTimeLimit) and gc.TimeBetweenPurgingPendingKillObjects; GEngine->PauseGarbageCollection() / ResumeGarbageCollection() in UE 5.8+; pool actors; check `stat uobjects` and the GC entries in Insights.
- Godot: GDScript uses reference counting, so there is no periodic collector; watch for reference cycles. C# scripts use the .NET GC: avoid per-frame allocations and pool nodes.

**VR:** A 5-10 ms GC pause misses one or more VR frames. Defer full collections to loading screens and menu fades, and keep gameplay allocations near zero.


## Multiplayer


### Interpolation and extrapolation (netcode)

*Show the past smoothly, guess the present carefully*

**Spec:** Buffer snapshots by server timestamp. Subtract transit and a jitter allowance from estimated server time once. Blend the two positions around that target and use spherical interpolation for rotations. If the newer sample is missing, hold or extrapolate briefly. This demo caps prediction at 250 ms.


**Symptoms:** other players jitter or teleport; remote players move smoothly but are hard to hit; characters slide past corners and snap back; movement is choppy at 20 Hz send rate

**References**

- ★ [Snapshot Interpolation](https://gafferongames.com/post/snapshot_interpolation/) — Glenn Fiedler, 2014. Buffering snapshots and rendering in the past: how much delay you need for a given send rate and packet loss.
- [Source Multiplayer Networking](https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking) — Valve, 2004. Interpolation delay (cl_interp), extrapolation limits, prediction and lag compensation as shipped in the Source engine.
- [Entity Interpolation](https://www.gabrielgambetta.com/entity-interpolation.html) — Gabriel Gambetta, 2017. A clear, interactive explanation of interpolation versus prediction and why remote entities are shown in the past.
- [Overwatch Gameplay Architecture and Netcode](https://gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and) — Timothy Ford (Blizzard), 2017. Prediction, interpolation and rollback in a shipped competitive shooter.
- [Lag Compensation](https://developer.valvesoftware.com/wiki/Lag_Compensation) — Valve, 2007. The server-side rewind of player hitboxes in Source, with the coding side of it.
- [Quake 3 Source Code Review: Network Model](https://fabiensanglard.net/quake3/network.php) — Fabien Sanglard, 2012. Snapshots delta-compressed against the last acknowledged state, a clean contrast to DOOM's input-only lockstep.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) — Joshua Glazer, Sanjay Madhav, 2015 — *Ch. 8 Improved Latency Handling: Client Side Interpolation*. Rendering remote objects slightly in the past to hide jitter.

**Engines**

- Unity: Netcode for GameObjects: NetworkTransform interpolation (and its buffer settings); Netcode for Entities: GhostAuthoring interpolated vs predicted ghosts.
- Unreal: Character movement smooths simulated proxies (NetworkSmoothingMode = Exponential/Linear); Network Prediction plugin for custom pawns.
- Godot: MultiplayerSynchronizer replicates state; interpolate in _process from buffered snapshots (no built-in buffer).

**Technique family** (Multiplayer synchronization architectures trade input responsiveness, bandwidth, cheat resistance and simulation determinism.)

- **Deterministic lockstep** (1990s → (RTS)): Send only player inputs; every peer runs an identical fixed-point simulation at the same tick. Cost: tiny bandwidth, input delay = RTT. Good: scales to thousands of RTS units with kilobytes per second. Watch out: one slow peer stalls everyone; floating-point desync bugs are ruthless.
- **Rollback netcode (GGPO)** (2006 → (fighting games)): Predict remote inputs locally with zero delay; if a real input disagrees, rewind state and fast-forward. Cost: extra CPU resimulation. Good: crisp local feel in frame-tight 1v1 fighting and action games. Watch out: requires fast, deterministic snapshot save/restore; heavy for large player counts.
- **Server-authoritative snapshots + interpolation** (1999 → (Quake III, Source)): Server simulates truth and broadcasts world snapshots; clients render remote entities ~100 ms in the past. Cost: moderate bandwidth, smooth remote motion. Good: cheat-resistant, immune to packet jitter for remote actors. Watch out: local player feels sluggish unless paired with client-side prediction.
- **Client-side prediction + lag compensation** (2000 → (Counter-Strike, Overwatch)): Predict own movement immediately, reconcile against server snapshots, and rewind server hitboxes on shots. Cost: server history buffers + shared move code. Good: responsive FPS/action controls even at 80–120 ms ping. Watch out: high-ping shooters can hit targets who already ducked behind cover locally.

**VR:** Remote players' heads and hands are interpolated the same way; send hand poses at a steady rate and smooth them, since jittery remote hands are very visible in VR.


### Client-side prediction and reconciliation

*Move now, let the server correct you later*

**Spec:** Predict only the local player (movement, firing, cooldowns), never other players, who are interpolated. Run the movement code as a deterministic function of state and input on a fixed tick, shared by client and server. Keep a ring buffer of unacknowledged inputs with sequence numbers; on each server update, reset to the server state, replay the buffered inputs, and blend any remaining position error out over about 100 ms. For hit detection, rewind other players on the server to the shooter's view time, capped at a maximum rewind (about 200 ms).


**Symptoms:** your own character responds a ping-length after you press a key; you snap back or rubber-band when the server corrects you; you shot right at someone but the hit did not count; movement feels fine on LAN but terrible at 100 ms; client and server disagree on doors, lifts or physics objects

**References**

- ★ [Client-Side Prediction and Server Reconciliation](https://www.gabrielgambetta.com/client-side-prediction-server-reconciliation.html) — Gabriel Gambetta, 2017. The clearest walk-through with a live demo: predict locally, number your inputs, and replay unacknowledged ones when the server state arrives.
- [Latency Compensating Methods in Client/Server In-game Protocol Design and Optimization](https://www.gamedevs.org/uploads/latency-compensation-in-client-server-protocols.pdf) — Yahn W. Bernier (Valve), 2001. The Half-Life paper that defined input prediction, shared movement code on client and server, and server-side lag compensation for hit detection.
- [Lag Compensation](https://www.gabrielgambetta.com/lag-compensation.html) — Gabriel Gambetta, 2017. Why the server rewinds other players to what the shooter saw, and the 'shot behind cover' trade-off that comes with it.
- ['Overwatch' Gameplay Architecture and Netcode](https://gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and) — Timothy Ford (Blizzard), 2017. Deterministic fixed-tick simulation, input prediction, rollback and resimulation in a shipped competitive shooter.
- [I Shot You First: Networking the Gameplay of HALO: REACH](https://gdcvault.com/play/1014345/I-Shot-You-First-Networking) — David Aldridge (Bungie), 2011. How a console shooter decides what to predict, what to make authoritative and how to prioritize replication on limited bandwidth.
- [What Every Programmer Needs To Know About Game Networking](https://gafferongames.com/post/what_every_programmer_needs_to_know_about_game_networking/) — Glenn Fiedler, 2010. The history from peer-to-peer lockstep to client/server with prediction, and why each model was adopted.
- [Latency Compensating Methods in Client/Server In-game Protocol Design and Optimization](https://developer.valvesoftware.com/wiki/Latency_Compensating_Methods_in_Client/Server_In-game_Protocol_Design_and_Optimization) — Yahn W. Bernier (Valve), 2001. The classic Half-Life netcode paper: client-side prediction of your own movement plus server-side lag compensation that rewinds other players when you shoot.
- [Source Multiplayer Networking](https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking) — Valve, 2009. How Source sends snapshots at a tick rate, interpolates entities about 100 ms in the past, predicts the local player, and rewinds for hit checks.
- [Quake Source Code Review: network](https://fabiensanglard.net/quakeSource/quakeSourceNetWork.php) — Fabien Sanglard, 2009. Quake's client/server split and its prediction section, the lineage Half-Life's netcode came from.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) — Joshua Glazer, Sanjay Madhav, 2015 — *Ch. 8 Improved Latency Handling: Client Side Prediction; Server Side Rewind*. Predicting the local player, reconciling with the server, and rewinding to judge hits.
- [8 Frames in 16ms: Rollback Networking in 'Mortal Kombat' and 'Injustice 2'](https://www.gdcvault.com/play/1025471/8-Frames-in-16ms-Rollback) — Michael Stallone (NetherRealm Studios), 2018. Moving a shipped engine from lockstep to rollback: what had to change to resimulate up to 8 frames inside one 16 ms frame.

**Engines**

- Unity: Netcode for Entities: predicted ghosts (GhostAuthoringComponent > Predicted), PredictedSimulationSystemGroup, IInputComponentData with automatic rollback/resimulation; Netcode for GameObjects has no built-in prediction.
- Unreal: CharacterMovementComponent client prediction via FSavedMove_Character and ServerMove/ClientAdjustPosition; Network Prediction plugin or Mover (UE 5.4+) for custom pawns.
- Godot: No built-in prediction: buffer numbered inputs, replay on server snapshot from MultiplayerSynchronizer/RPCs, or use a community addon such as netfox.

**VR:** The local head and hands are never predicted or corrected by the server; they always follow tracking. Predict only locomotion and held objects, and correct with gentle blending, because a server snap that moves the camera can cause motion sickness.


### RPCs & replicated state

*What should a late joiner see?*

**Spec:** Send an open request with a gate ID. Validate the sender and range on the server, set the open flag once and initialize each observer from that flag. Test joining before and after the change.


**Symptoms:** gate stays closed for late joiners; RPC arrived before the state; reconnecting loses a switch

**References**

- ★ [RPC vs NetworkVariable](https://mp-docs.dl.it.unity3d.com/netcode/current/learn/rpcvnetvar/) — Unity, NGO — *Choosing between RPCs and NetworkVariables*. Explains why a connected audience and a future observer need different information.
- [Replicated Object Execution Order](https://dev.epicgames.com/documentation/unreal-engine/replicated-object-execution-order-in-unreal-engine) — Epic Games, UE 5 — *RPCs and replicated properties*. Check the actual ordering guarantees before coupling messages.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) — Joshua Glazer, Sanjay Madhav, 2015 — *Chapter 5, Object Replication & Chapter 6, RPCs*. Step-by-step C++ design of stateful object replication alongside remote procedure calls.

**Engines**

- Unity: In Netcode for GameObjects use an [Rpc(SendTo.Server)] request and a server-written NetworkVariable<bool>. Apply its current value in OnNetworkSpawn.
- Unreal: Route Server RPCs through an owned actor. Replicate the flag with RepNotify and share pose logic with initialization.
- Godot: Check multiplayer.get_remote_sender_id() inside the request RPC. Synchronize the flag with MultiplayerSynchronizer.

**VR:** Keep local hand feedback immediate while waiting for confirmation. Let the shared gate follow the confirmed state.


### Lag compensation (server rewind)

*Check the shot against what the shooter actually saw*

**Spec:** Add server-side lag compensation: every server tick, store each player's hitbox transforms in a ring buffer covering MAX_REWIND (e.g. 200 ms). Clients stamp each fire command with the tick and interpolation fraction they were rendering. On receipt, compute targetTime = that render time, clamp it to now - MAX_REWIND, interpolate every other player's hitboxes to targetTime, run the ray or shape test, restore, and apply damage. Never rewind the shooter or static world. Log rewind amounts, and add a debug overlay that draws the rewound hitboxes next to the current ones.


**Symptoms:** players must aim ahead of moving targets by their ping; 'I was already behind the wall' complaints in killcams; hit markers appear but no damage is dealt; high-ping players dominate or are useless, depending on the build; hitboxes in a debug view trail behind the character models

**References**

- ★ [Latency Compensating Methods in Client/Server In-game Protocol Design and Optimization](https://developer.valvesoftware.com/wiki/Latency_Compensating_Methods_in_Client/Server_In-game_Protocol_Design_and_Optimization) — Yahn W. Bernier (Valve), 2001. The classic Half-Life netcode paper: client prediction plus server-side lag compensation, including the case where a lagged shooter hits someone who already ducked behind a crate.
- [Lag Compensation](https://developer.valvesoftware.com/wiki/Lag_Compensation) — Valve, 2026. Source's implementation: by default only players are rewound, with one second of location and animation history; sv_unlag and sv_maxunlag control it.
- [Source Multiplayer Networking](https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking) — Valve, 2009. How Source sends snapshots at a tick rate, interpolates entities about 100 ms in the past, predicts the local player and rewinds for hit checks.
- ['Overwatch' Gameplay Architecture and Netcode](https://www.gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and) — Timothy Ford, 2017. Blizzard's ECS gameplay architecture and how its networked simulation leverages determinism to stay responsive and accurate in a fast shooter.
- [Peeking into VALORANT's Netcode](https://technology.riotgames.com/news/peeking-valorants-netcode) — Matt deWet, David Straily, 2020. Explains rewinding the world for hit registration and why the rewind window is limited, so a very laggy player cannot hit you long after you reach cover.

**Engines**

- Unity: Not in Netcode for GameObjects out of the box; you keep the hitbox history yourself. Netcode for Entities and third-party stacks (e.g. Photon Fusion) offer lag-compensated physics queries; check your package's docs for the history length.
- Unreal: Character Movement gives client prediction but no built-in hit rewind. Keep a per-character ring buffer of bone or capsule transforms on the server, rewind in your weapon's server fire RPC, and use a dedicated collision channel for rewound hitboxes.
- Godot: No built-in lag compensation in the high-level multiplayer API. Store transforms per physics tick on the server and do the rewound test with PhysicsDirectSpaceState3D queries against separate hitbox shapes.

**VR:** VR shooters need rewind for hands and weapons as well as bodies: the shot's origin and direction come from a tracked controller, so send the controller pose with the fire command rather than reconstructing it on the server. Keep MAX_REWIND modest, because VR players notice 'shot behind cover' more when they physically ducked. This applies to Quest, PC VR and PSVR2 players, including cross-play sessions with different latencies.


### Deterministic lockstep and input replays

*Send only the buttons, and every machine computes the same game*

**Spec:** Make the simulation deterministic and network it by inputs: fixed tick (e.g. 30 Hz) separate from rendering, one seeded PRNG owned by the simulation, no wall-clock or frame-time reads, stable iteration order (sorted ids, no hash-map order), and integer or fixed-point maths for anything that affects state. Each tick, gather local input, send it scheduled for tick + D (input delay 2-6 ticks, adapted to measured RTT), and step only when all players' inputs for that tick are present. Every N ticks hash the full game state and exchange hashes; on mismatch, stop and dump both states. Record the input log as the replay format.


**Symptoms:** players see different outcomes of the same battle; a replay plays back correctly at first, then units walk into walls; the whole game stutters when one player's connection hiccups; desyncs only between PC builds from different compilers or CPUs; input feels delayed by a fixed amount even on a LAN

**References**

- ★ [1500 Archers on a 28.8: Network Programming in Age of Empires and Beyond](https://www.gamedeveloper.com/programming/1500-archers-on-a-28-8-network-programming-in-age-of-empires-and-beyond) — Paul Bettner, 2001. How Ensemble Studios synced large armies over modems by sending only commands, scheduling them two communication turns ahead, chasing desyncs with checksums, and stopping the game when a client went out of sync.
- [DOOM source: d_net.c — lockstep netplay](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/d_net.c) — id Software, 1997. Peers swap only ticcmds kept in a BACKUPTICS ring buffer; no game tic runs until every player's input for it has arrived.
- [DOOM source: g_game.c — demos and consistency check](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/g_game.c) — id Software, 1997. Demos record each tic's ticcmd; in netgames each command carries a consistancy value (player x position or the random index) and a mismatch stops the game with 'consistency failure'.
- [Game Engine Black Book: DOOM](https://fabiensanglard.net/gebbdoom/) — Fabien Sanglard, 2018. Book-length walkthrough of DOOM's engine and the early-90s PC it had to run on, including the 35 Hz tic loop and input-only netplay.
- [Deterministic Lockstep](https://gafferongames.com/post/deterministic_lockstep/) — Glenn Fiedler, 2014. Networks a physics simulation by sending only inputs, with a playout delay buffer to hide jitter; shows why it only works if the simulation is exactly deterministic.
- [Floating Point Determinism](https://gafferongames.com/post/floating_point_determinism/) — Glenn Fiedler, 2010. Collects what developers report about getting identical float results across machines: same compiler, same instruction set and controlled FPU settings, or switch to fixed point.
- [GGPO: Good Game, Peace Out Rollback Network SDK](https://github.com/pond3r/ggpo) — GroundStorm Studios, 2019. Rollback on top of a deterministic simulation: predict remote inputs, run ahead, and re-simulate when the real inputs arrive.

**Engines**

- Unity: No built-in lockstep. Built-in physics (PhysX) and Animator are not guaranteed to match across machines, so run your own deterministic simulation (fixed-point or tightly controlled floats) in a fixed tick and use Unity GameObjects for presentation only.
- Unreal: Unreal's networking is server-authoritative replication, not lockstep. For lockstep, keep gameplay state in your own deterministic module ticked at a fixed rate and do not let Chaos physics or CharacterMovement change that state.
- Godot: No built-in lockstep. Step your simulation from _physics_process at a fixed tick with your own seeded RNG and integer or fixed-point maths; use nodes only to display the result.

**VR:** Lockstep's input delay is felt more in VR, but head and hand tracking should never wait for it: render and move the player's own head and hands locally every frame and only send gameplay commands through the lockstep. Tracked poses are noisy floats, so quantize them before they enter the deterministic state. This applies to Quest, PC VR and PSVR2 alike, and cross-play between them is exactly where float determinism breaks.


### Interest management

*Which entities need an update?*

**Spec:** Query nearby cells, filter by distance and gameplay rules, then send a baseline on entry and changes while subscribed. Measure bytes per client in a crowded area.


**Symptoms:** bandwidth spikes in crowds; players pop in near a boundary; replication graph sends too much

**References**

- ★ [Interest management for distributed virtual environments](https://doi.org/10.1145/2535417) — Elvis S. Liu & Georgios K. Theodoropoulos, 2014 — *ACM Computing Surveys · spatial filtering*. Compare ways to partition space and select recipients.
- [Actor Relevancy](https://dev.epicgames.com/documentation/unreal-engine/actor-relevancy-in-unreal-engine) — Epic Games, UE 5 — *Relevancy checks*. Shows how owner and distance rules interact per connection.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) — Joshua Glazer, Sanjay Madhav, 2015 — *Chapter 10, Scalability & Bandwidth Filtering*. Practical techniques for spatial relevancy, update priority queues and packet budgets.

**Engines**

- Unity: In NGO, manage observers with NetworkShow and NetworkHide. Send an initial snapshot when revealing an object.
- Unreal: Start with actor relevancy and NetCullDistanceSquared. Profile Replication Graph for large actor counts.
- Godot: Use MultiplayerSynchronizer visibility filters and update_visibility when a peer changes cells.

**VR:** Group the head and hands of a remote avatar so they appear together. Keep tracking local.


### Server transfer

*Cross a zone without losing authority*

**Spec:** Stage a snapshot at B while A owns the player. Freeze at an agreed tick, apply the final delta and atomically change the owner and epoch. Reject stale writes and resume from the next input.


**Symptoms:** freeze at zone border; server handoff duplicates inventory; seamless travel stalls

**References**

- ★ [High-Level Development of Multiserver Online Games](https://doi.org/10.1155/2008/327387) — Frank Glinka et al., 2008 — *Section 7 · Seamless Game World and Zone Migration*. Explains how overlapping regions can prepare a destination before the crossing.
- [Shared World Shooter: Destiny’s Networked Mission Architecture](https://www.gdcvault.com/play/1022247/Shared-World-Shooter-Destiny-s) — Justin Truman, 2015 — *GDC 2015 · Public bubbles and physics hosts*. Bungie separates mission continuity from the machines simulating a local encounter.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) — Joshua Glazer, Sanjay Madhav, 2015 — *Chapter 10, Dedicated Servers & Sharding*. Covers server authority handoffs, session state and cross-zone persistence.

**Engines**

- Unity: Preload additive scenes, then coordinate the owner record and reconnection in your session service.
- Unreal: Seamless travel can preserve selected actors during map changes. A separate server process still needs a transfer protocol.
- Godot: Stage the destination scene with threaded loading. Restore stable entity IDs before routing new peer input.

**VR:** Continue local head tracking during a stall. Avoid snapping the tracking origin to a delayed network pose.


### Host migration

*Recover a session after the host leaves*

**Spec:** Elect one successor through a session service, invalidate the old lease, restore a versioned snapshot and replay available confirmed inputs exactly once. Test an abrupt disconnect between checkpoints.


**Symptoms:** host quits and match ends; progress rolls back after disconnect; two hosts after reconnect

**References**

- ★ [Disconnect & Reconnect Sample](https://doc.photonengine.com/fusion/v2/technical-samples/fusion-disconnect-reconnect) — Photon, Fusion 2 — *Host migration*. Walk through restoring objects from a previously uploaded snapshot.
- [Shared World Shooter: Destiny’s Networked Mission Architecture — slides](https://media.gdcvault.com/gdc2015/presentations/Truman_Justin_Shared_World_Shooter.pdf) — Justin Truman, 2015 — *Slides 48–53 and speaker notes*. Follow what happens when a player hosting physics leaves a public area.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) — Joshua Glazer, Sanjay Madhav, 2015 — *Chapter 6, Peer-to-Peer & Host Migration*. Explains host election, state snapshots and resuming cleanly after a host disconnects.

**Engines**

- Unity: Photon Fusion’s Unity sample uses HostMigrationToken and HostMigrationResume to restore network objects.
- Unreal: Keep stable player IDs outside transient connections and rebuild replicated actors on the successor.
- Godot: Recreate the multiplayer peer, remap peer IDs and reapply authority consistently on all peers.

**VR:** Preserve local tracking and show a reconnect status. Restore shared anchors before avatars resume.


## VR


### Comfort: vignette, snap turn, teleport

*Move the player without moving their stomach*

**Spec:** Ship comfort options on by default and let players turn them off: snap turn (30° or 45° steps, no animation) with smooth turn as an option, a movement vignette that fades in with speed, teleport as a locomotion choice with a fade under 0.2 s, constant-speed movement with instant starts and stops, no camera bob, and never rotate, shake or move the camera without player input.


**Symptoms:** players feel sick after a few minutes of moving; turning with the stick makes people nauseous; playtesters close their eyes during cutscenes

**References**

- ★ [A Discussion of Cybersickness in Virtual Environments](https://doi.org/10.1145/333329.333344) — Joseph J. LaViola Jr., 2000. The sensory-conflict explanation of simulator sickness and the factors that make it worse.
- [Combating VR Sickness through Subtle Dynamic Field-of-View Modification](https://doi.org/10.1109/3DUI.2016.7460053) — Ajoy S. Fernandes, Steven K. Feiner, 2016. The study behind the movement vignette: restricting the FOV while moving reduced sickness without players noticing much.
- [Point & Teleport Locomotion Technique for Virtual Reality](https://doi.org/10.1145/2967934.2968105) — Evren Bozgeyikli, Andrew Raij, Srinivas Katkoori, Rajiv Dubey, 2016. Teleport compared with other locomotion methods for sickness and usability.
- [Tunneling Vignette Controller (XR Interaction Toolkit)](https://docs.unity3d.com/Packages/com.unity.xr.interaction.toolkit@3.4/manual/tunneling-vignette-controller.html) — Unity, 2024. A ready-made movement vignette driven by locomotion providers, with the parameters worth tuning.

**Engines**

- Unity: XR Interaction Toolkit: Snap Turn Provider, Continuous Turn Provider, Teleportation Provider and the Tunneling Vignette controller.
- Unreal: VR Template: teleport and snap turn in the pawn Blueprint; add a post-process or stereo-layer vignette driven by velocity.
- Godot: Godot XR Tools: movement_turn (snap/smooth), function_teleport and a vignette scene.

**VR:** Meta's VRC requirements and PlayStation's TRCs both expect comfort options. Comfort ratings on the Meta store depend on locomotion choices; PSVR2 titles show comfort information on the store page.

**Why it works (brain):** The leading explanation of motion sickness is sensory conflict: the eyes report self-motion that the vestibular system does not feel, and the mismatch with the brain's expectation triggers nausea. Artificial locomotion and camera motion the player did not cause create that mismatch. *Caveat: Sensory conflict is widely accepted but debated; the postural instability theory (Riccio & Stoffregen 1991) attributes sickness to loss of balance control instead.* — [Motion sickness: a synthesis and evaluation of the sensory conflict theory](https://doi.org/10.1139/y90-044), Charles M. Oman, 1990


### World scale and IPD

*How big the world looks to two eyes*

**Spec:** Author the world at 1 unit = 1 meter, never scale the XR rig or camera to make the player bigger or smaller (scale the world deliberately instead, and only as a design choice), use the runtime's eye poses for the IPD, use the floor-level tracking origin so the player's real height is used, and check doors (2 m), tables (0.75 m) and steps in the headset with a known reference object.


**Symptoms:** the world looks like a dollhouse; player feels like a giant or a child; objects look the wrong distance away; seated and tall players see the floor at the wrong height

**References**

- ★ [The Perception of Egocentric Distances in Virtual Environments: A Review](https://doi.org/10.1145/2543581.2543590) — Rebekka S. Renner, Boris M. Velichkovsky, Jens R. Helmert, 2013. What makes distances look wrong in VR (camera separation, FOV, rendering quality) and how much each matters.
- [Variation and Extrema of Human Interpupillary Distance](https://doi.org/10.1117/12.529999) — Neil A. Dodgson, 2004. The measured range of adult IPD (roughly 50–75 mm, mean ~63 mm), and why one fixed value fits nobody.
- [XR Origin and tracking origin mode](https://docs.unity3d.com/Packages/com.unity.xr.core-utils@2.3/manual/xr-origin.html) — Unity, 2024. Floor vs device origin, camera offset, and why the rig should not be scaled.

**Engines**

- Unity: Model at 1 unit = 1 m. XR Origin with Tracking Origin Mode = Floor; never scale the XR Origin's camera; eye poses (and IPD) come from the XR provider.
- Unreal: World to Meters (default 100, i.e. 1 uu = 1 cm) in World Settings; changing it scales the player's perceived size. Use Floor tracking origin (SetTrackingOrigin).
- Godot: 1 unit = 1 m; XROrigin3D.world_scale exists for deliberate scaling; use the floor reference space.

**VR:** Quest and PSVR2 have physical IPD adjustment and report the eye poses through the runtime; PC headsets vary. Test with a 2 m door and a 0.75 m table next to a real one.

**Why it works (brain):** Adult interpupillary distance averages about 63 mm, with most adults between roughly 50 and 75 mm. A headset or renderer that assumes one fixed IPD makes the world look too large or too small to many players. — [Variation and extrema of human interpupillary distance](https://doi.org/10.1117/12.529999), Neil A. Dodgson, 2004


### Physics hands

*Hands that stop at the wall*

**Spec:** Drive each hand as a rigid body toward the controller pose with velocity tracking in FixedUpdate (linear velocity = delta / dt, capped; angular velocity from the rotation delta), enable continuous collision detection, keep the rendered hand on the physics body, show a ghost at the tracked pose when the gap exceeds ~3 cm, and teleport the body to the controller if the gap exceeds ~30 cm or it gets stuck.


**Symptoms:** hands go through walls and tables; held weapons pass through shields and enemies; pushing a door with the hand does nothing; hand jitters or explodes when pressed into geometry

**References**

- ★ [Efficient Physics-Based Implementation for Realistic Hand-Object Interaction in Virtual Reality](https://doi.org/10.1109/VR.2018.8448284) — Markus Höll, Markus Oberweger, Clemens Arth, Vincent Lepetit, 2018. Driving virtual hands with physics so they collide and grasp believably while following tracking.
- [XR Grab Interactable: movement type Velocity Tracking](https://docs.unity3d.com/Packages/com.unity.xr.interaction.toolkit@3.0/manual/xr-grab-interactable.html) — Unity, 2024. The velocity-tracking approach for held objects, so they collide with the world instead of clipping.
- [Rigidbody.velocity and continuous collision detection](https://docs.unity3d.com/ScriptReference/Rigidbody-collisionDetectionMode.html) — Unity, 2024. Setting velocity in FixedUpdate and using continuous detection for fast-moving hands.

**Engines**

- Unity: Rigidbody per hand driven in FixedUpdate (velocity tracking) or a ConfigurableJoint to a kinematic target; CollisionDetectionMode.ContinuousDynamic; ignore collisions between a hand and what it holds.
- Unreal: Physics Handle or a physics-constraint to the motion controller; set physics linear/angular velocity each substep; enable CCD on the hand bodies.
- Godot: RigidBody3D per hand with linear_velocity set in _physics_process, or Godot XR Tools' physics hand; enable continuous_cd.

**VR:** Applies equally to Quest, PSVR2 and PC VR. Tracking runs faster than physics on most headsets, so interpolate the rendered hand and keep the physics step at 72–120 Hz to match the display.


### Haptics

*Vibration that says something*

**Spec:** Route all haptics through one service: UI clicks are a single 15 ms pulse at 0.3 amplitude, impacts scale amplitude with impact speed (clamped 0.1–1.0) and last 20–60 ms, continuous contacts update amplitude every frame from force or velocity, only one effect per hand plays at a time with priority by strength, and every effect has an intensity setting (including off) in the options.


**Symptoms:** haptics feel like a cheap buzz; players cannot tell a light tap from a heavy hit; controller vibrates constantly and players turn it off

**References**

- ★ [Vibrotactile Display: Perception, Technology, and Applications](https://doi.org/10.1109/JPROC.2012.2221071) — Seungmoon Choi, Katherine J. Kuchenbecker, 2013. How people perceive vibration (frequency, amplitude, duration) and how to design effects that read clearly.
- [Haptics SDK for Unity](https://developers.meta.com/horizon/documentation/unity/unity-haptics-sdk/) — Meta, 2024. Designed haptic clips (Haptics Studio) and amplitude/frequency control on Quest controllers.
- [InputDevice.SendHapticImpulse](https://docs.unity3d.com/ScriptReference/XR.InputDevice.SendHapticImpulse.html) — Unity, 2024. The cross-platform amplitude + duration impulse call, and its limits.
- [OpenXR specification: haptic output (XrHapticVibration)](https://registry.khronos.org/OpenXR/specs/1.1/html/xrspec.html) — Khronos Group, 2024. The standard vibration action: duration, frequency and amplitude, as exposed by every OpenXR runtime.

**Engines**

- Unity: XR: InputDevice.SendHapticImpulse / XRBaseController.SendHapticImpulse; Meta Haptics SDK for designed clips; PS5 controller haptics through the platform SDK.
- Unreal: Haptic Feedback Effect assets (curve, buffer, sound wave) played with PlayHapticEffect on the player controller; Force Feedback for gamepads.
- Godot: XRController3D.trigger_haptic_pulse(action, frequency, amplitude, duration, delay).

**VR:** Quest Touch Plus/Pro and PSVR2 Sense controllers play detailed waveforms (and PSVR2 adds headset haptics and adaptive triggers); OpenXR's basic vibration is amplitude + frequency + duration. Always offer an intensity slider including off.

**Why it works (brain):** Four tactile channels together cover vibration from about 0.4 Hz to over 500 Hz, and the Pacinian channel is the most sensitive, around 250 Hz. Actuators tuned near that frequency feel strongest for the least power. — [Four channels mediate the mechanical aspects of touch](https://doi.org/10.1121/1.397184), Stanley J. Bolanowski Jr., George A. Gescheider, Ronald T. Verrillo, Christin M. Checkosky, 1988


### Single-pass stereo

*Both eyes in one draw*

**Spec:** Use single-pass instanced (multiview) stereo, make every custom shader stereo-aware (use the engine's stereo macros for eye index and matrices), render post-processing into texture arrays per eye, and check every custom effect in both eyes in the headset or with the stereo preview.


**Symptoms:** CPU render thread doubles in VR; a custom shader only shows in one eye; post effect is offset or missing in the right eye; draw calls twice as high as the flat build

**References**

- ★ [Single Pass Instanced rendering](https://docs.unity3d.com/Manual/SinglePassInstancing.html) — Unity, 2024. How Unity draws both eyes with one instanced call, and the shader macros custom shaders need.
- [OVR_multiview extension](https://registry.khronos.org/OpenGL/extensions/OVR/OVR_multiview.txt) — Khronos Group, 2016. The multiview extension used by mobile VR: one draw renders to several array layers with a per-view matrix.
- [Advanced VR Rendering](https://media.steampowered.com/apps/valve/2015/Alex_Vlachos_Advanced_VR_Rendering_GDC2015.pdf) — Alex Vlachos (Valve), 2015. Instanced stereo rendering and other VR-specific rendering costs, as shipped in Valve's renderer.
- [Turing Multi-View Rendering in VRWorks](https://developer.nvidia.com/blog/turing-multi-view-rendering-vrworks/) — Swaroop Bhonde (NVIDIA), 2018. How one draw renders several views (up to four) with per-view positions; covers canted and wide-FOV headsets.

**Engines**

- Unity: XR Plug-in Management → Stereo Rendering Mode = Single Pass Instanced (Multiview on Android). Custom shaders need UNITY_VERTEX_INPUT_INSTANCE_ID / UNITY_VERTEX_OUTPUT_STEREO and the setup macros; use TEXTURE2D_X for screen textures.
- Unreal: Project Settings → Rendering → VR: Instanced Stereo (PC/console) and Mobile Multi-View (Quest). Custom HLSL uses ResolvedView / the stereo view index.
- Godot: Multiview is used automatically with OpenXR (Vulkan); custom shaders use VIEW_INDEX and the per-view matrices.

**VR:** Quest: Multiview is the default and required for performance. PSVR2: single-pass/instanced stereo through the PS5 XR provider. PC VR: single pass instanced in Unity, Instanced Stereo in Unreal.


### Foveated rendering

*Full detail only where you look*

**Spec:** Enable foveated rendering through the platform's API (variable rate shading, fragment density maps or the vendor's foveation levels), start at the medium level, use eye-tracked foveation where the headset has it, keep text and HUD out of the low-rate rings, and verify by capturing the shading-rate image and by glancing at the edges in the headset for shimmer.


**Symptoms:** GPU-bound in VR even though the scene is simple; blocky or shimmering pixels at the edge of the headset view; standalone headset too hot or dropping frames on fill-rate heavy scenes

**References**

- ★ [Foveated 3D Graphics](https://doi.org/10.1145/2366145.2366183) — Brian Guenter, Mark Finch, Steven Drucker, Desney Tan, John Snyder, 2012. The first rendering system that lowered resolution outside the gaze point and measured how far users let it go.
- [Towards Foveated Rendering for Gaze-Tracked Virtual Reality](https://doi.org/10.1145/2980179.2980246) — Anjul Patney et al. (NVIDIA), 2016. Why naive foveation shimmers, and contrast-preserving filtering that hides the lower peripheral rate.
- [Foveated rendering](https://docs.unity3d.com/Manual/xr-foveated-rendering.html) — Unity, 2024. Unity's cross-platform foveation API (fixed and gaze-based) for URP on supported XR providers.
- [Fixed Foveated Rendering (FFR)](https://developers.meta.com/horizon/documentation/unity/os-fixed-foveated-rendering/) — Meta, 2024. Levels, costs and where the low-rate rings sit on Quest.
- [Variable Rate Shading: a scalpel in a world of sledgehammers](https://devblogs.microsoft.com/directx/variable-rate-shading-a-scalpel-in-a-world-of-sledgehammers/) — Jacques van Rhyn (Microsoft), 2019. The VRS tiers explained: per-draw, per-primitive and screen-space shading-rate images, the hardware feature behind fixed and eye-tracked foveation.

**Engines**

- Unity: URP: XRDisplaySubsystem.foveatedRenderingLevel (0–1) and foveatedRenderingFlags = GazeAllowed for eye tracking; Meta and PS5 XR providers map it to their hardware path.
- Unreal: Variable Rate Shading (r.VRS.Enable) with the XR fixed/eye-tracked foveation image generator (xr.VRS.FoveationLevel, xr.VRS.GazeTrackedFoveation); MetaXR plugin exposes Quest foveation levels.
- Godot: OpenXR: Foveation Level and Dynamic Foveation in the XR settings (Vulkan mobile renderer, fragment density map).

**VR:** Quest: fixed foveation everywhere, eye-tracked on Quest Pro. PSVR2: eye-tracked foveation is the main GPU saving and is expected for most titles. PC VR: VRS-based foveation on NVIDIA and AMD; eye-tracked on Varjo and Pimax with eye tracking.

**Why it works (brain):** Visual acuity is highest at the fovea and the smallest resolvable detail grows roughly linearly with eccentricity, so at 20° from the gaze point it is several times coarser than at the center. Rendering the periphery at lower resolution spends fewer pixels where the eye cannot resolve them. — [Peripheral vision and pattern recognition: A review](https://doi.org/10.1167/11.5.13), Hans Strasburger, Ingo Rentschler, Martin Jüttner, 2011


### Reprojection and missed frames

*An old frame, turned to where your head is now*

**Spec:** Treat reprojection as a safety net, not a frame rate: budget every frame to finish under the display refresh (11.1 ms at 90 Hz, 8.3 ms at 120 Hz) with ~1 ms spare, submit the predicted head pose and depth (and motion vectors where the platform supports it) with every frame, and track missed and reprojected frames in your performance capture. If the game cannot hold the rate, drop to a half-rate mode the platform reprojects deliberately (e.g. 60→120 Hz) rather than missing frames at random.


**Symptoms:** the world judders when I turn my head; moving objects stutter in the headset but the PC fps counter looks fine; black or smeared edges at the side of the view during fast turns; wobbly, warping edges around hands and moving objects

**References**

- ★ [The Asynchronous Time Warp for Virtual Reality on Consumer Hardware](https://doi.org/10.1145/2993369.2993375) — J.M.P. van Waveren, 2016. The definitive write-up of timewarp: how the compositor re-projects the last frame to the newest head pose, and what it cannot fix.
- [Advanced VR Rendering Performance](https://media.steampowered.com/apps/valve/2016/Alex_Vlachos_Advanced_VR_Rendering_Performance_GDC2016.pdf) — Alex Vlachos (Valve), 2016. Valve's frame-timing model for VR: adaptive quality to avoid missed frames, and reprojection as the fallback.
- [Introducing Application SpaceWarp](https://developers.meta.com/horizon/blog/introducing-application-spacewarp/) — Meta, 2021. Why Quest apps may render at half rate and let the compositor synthesise every other frame from app-supplied motion vectors and depth.
- [Application SpaceWarp (Unity)](https://developers.meta.com/horizon/documentation/unity/unity-asw/) — Meta, 2024. Half-rate rendering with app-supplied motion vectors and depth on Quest: setup, costs and artifacts.

**Engines**

- Unity: XR Plug-in Management + OpenXR/Oculus/PS5 XR provider handles pose prediction and submission. Enable depth submission; on Quest use Application SpaceWarp (URP, motion-vector pass) for deliberate half rate. Profile with the OVR Metrics Tool or the PSVR2 performance HUD, not the editor fps.
- Unreal: OpenXR plugin submits depth (vr.EnableDepthLayer / XR depth submission) and predicts poses. Quest: enable Application SpaceWarp in the MetaXR plugin. Use `stat unit` / `stat gpu` and the headset's frame-timing tools for missed frames.
- Godot: OpenXR handles prediction and submission; enable 'Submit Depth Buffer' in the OpenXR settings. Use the runtime's tools (OVR Metrics, SteamVR frame timing) to see reprojected frames.

**VR:** Quest: ATW always on, ASW/AppSW for half rate (36→72, 45→90). PSVR2: 60→120 Hz reprojection is a supported mode; native 90/120 must hold the rate. SteamVR: Motion Smoothing kicks in automatically when frames are missed; the Frame Timing graph shows reprojected frames.

**Why it works (brain):** Trained observers can discriminate head-tracking latency differences of about 15 ms or less, regardless of scene complexity. Missed frames and stale poses during head turns are therefore easy to notice, and reprojection exists to hide them. — [Perceptual sensitivity to head tracking latency in virtual environments with varying degrees of scene complexity](https://doi.org/10.1145/1012551.1012559), Katerina Mania, Bernard D. Adelstein, Stephen R. Ellis, Michael I. Hill, 2004
