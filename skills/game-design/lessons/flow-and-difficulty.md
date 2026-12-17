# Flow and difficulty curves

Also called: flow state, difficulty curve, DDA, dynamic difficulty adjustment, difficulty spike, Csikszentmihalyi, sawtooth difficulty, difficulty ramp, too hard, pacing, AI director, flow channel.

Players stay absorbed when the challenge sits just above their current skill. Too easy and they get bored; too hard and they get anxious and quit. Because skill grows as they play, difficulty has to rise with it, usually in a sawtooth: a ramp of rising pressure, then a short easy stretch after each peak so the player can enjoy feeling strong. Dynamic difficulty adjustment (DDA) watches how the player is doing (deaths, damage taken, retries) and nudges supply, enemy accuracy or spawn rate within narrow bounds. It works best when it is invisible and gentle; players who notice the game going easy on them often feel patronised. Explicit difficulty modes and optional challenges let players choose for themselves, which many prefer.

**Read first** [Flow in games (and everything else)](https://doi.org/10.1145/1232743.1232769) by Jenova Chen. Short, readable take on the flow channel and on letting players choose their own difficulty through play (flOw).

## When to use it

Any game with a skill curve: action, platformers, shooters, racing (rubber-banding). Use DDA for broad audiences and long campaigns; prefer fixed, published difficulty in competitive and mastery-focused games where fairness matters more than comfort.

## When not to use it

Don't add dynamic difficulty to a game with leaderboards, speedruns, ranked or competitive play, or when you have no telemetry to tune it with; a hidden adjustment there is a fairness bug. For a game with a handful of hand-built levels, a tuned sawtooth curve plus explicit difficulty modes and generous checkpoints is usually enough. Never adjust in the middle of a fight.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Shape each level as a sawtooth curve (ramp for 60-120 s, peak, ~20 s recovery), keep a rolling skill estimate from the last 5-10 encounters (deaths, damage taken per minute, retries), let DDA move only a few hidden knobs (health-pickup rate, enemy accuracy, spawn delay) by at most ±15% from the designed value at checkpoints rather than mid-fight, log every adjustment, and always ship explicit difficulty modes alongside it.

- **Unity:** Keep curves in AnimationCurve fields on a ScriptableObject; log encounters with Unity Gameplay Services Analytics custom events to see where players die.
- **Unreal:** Store difficulty curves as Curve Float/CurveTable assets and knobs as GameplayAbility attributes; log with the Analytics plugin or Insights trace events.
- **Godot:** Curve resources for the designed ramp, an autoload DifficultyDirector holding the skill estimate, and a CSV/JSON log written to user:// for playtests.

## Symptoms

- new players quit in the first level
- experienced players are bored for hours
- difficulty spikes at one boss
- players notice the game going easy on them
- players die on purpose to get an easier fight

## Mistakes to avoid

Adjusting mid-fight so players see enemies suddenly miss. Large swings that let skilled players exploit the system by playing badly on purpose. A flat curve with no recovery after peaks. Tuning only with the dev team, who are far more skilled than new players. DDA in a game whose community compares scores or times.

## Check that it worked

Log every adjustment (time, knob, old value, new value) and assert that no knob ever leaves the designed value by more than 15%. Simulate bots at skill 0.3, 0.6 and 0.9 over 100 runs: deaths per encounter should move toward the target (for example 1-3 per boss) and the gap between weak and strong bots should shrink with DDA on. In playtests log deaths per checkpoint and flag any above 3x the median, and plot challenge over time to confirm a recovery stretch of about 20 s after each peak.

## In VR

Physical effort and fatigue join the difficulty curve: arm stamina, standing time and motion comfort limit how long a peak can last, so recovery stretches need to be longer and actually restful.

## Shipped games

- **Half-Life 2 (2004)**: Valve playtested HL2 constantly, watching players without helping them. New mechanics (like the gravity gun) were introduced in a safe space and then tested in harder rooms. [Valve's Design Process for Creating Half-Life 2](https://cdn.fastly.steamstatic.com/apps/valve/2006/GDC2006_HL2DesignProcess.pdf)
- **Portal (2007)**: Portal grew out of the student game Narbacular Drop and was shaped by weekly playtests. Each test chamber teaches one portal idea before combining it with others, and the story was cut or moved wherever testers missed it. [Integrating Narrative and Design: A Portal Post-Mortem](https://cdn.fastly.steamstatic.com/apps/valve/2008/GDC2008_PortalPostMortem.pdf)
- **DOOM (2016)**: Dropping regenerating health and cover, and making health and ammo come from enemies, pushes players toward danger instead of away from it. [Embracing Push Forward Combat in 'DOOM'](https://gdcvault.com/play/1024940/Embracing-Push-Forward-Combat-in)
- **Left 4 Dead**: The AI Director estimates each survivor's emotional intensity and cycles build-up, peak, fade and relax, spawning enemies out of sight along the nav-mesh flow distance. [The AI Systems of Left 4 Dead](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf)

## Sources

- [Flow in games (and everything else)](https://doi.org/10.1145/1232743.1232769) (Jenova Chen, 2007). Short, readable take on the flow channel and on letting players choose their own difficulty through play (flOw).
- [The case for dynamic difficulty adjustment in games](https://doi.org/10.1145/1178477.1178573) (Robin Hunicke, 2005). The Hamlet system: watching player state (health, misses) and quietly adjusting supply and enemies, plus the design risks of doing it visibly.
- [GameFlow](https://doi.org/10.1145/1077246.1077253) (Penelope Sweetser, Peta Wyeth, 2005). Turns Csikszentmihalyi's flow conditions into a checklist of game criteria: challenge, skill, control, clear goals, feedback.
- [The Designer's Notebook: Difficulty Modes and Dynamic Difficulty Adjustment](https://www.gamedeveloper.com/design/the-designer-s-notebook-difficulty-modes-and-dynamic-difficulty-adjustment) (Ernest Adams, 2008). A designer's view of difficulty modes versus automatic adjustment, and when DDA feels like cheating.
- [Neural correlates of experimentally induced flow experiences](https://doi.org/10.1016/j.neuroimage.2013.08.019) (Martin Ulrich, Johannes Keller, Klaus Hoenig, Christiane Waller, Georg Grön, 2014). fMRI study comparing flow with boredom and overload; difficulty was adjusted continuously to each subject's skill.
- [Integrating Narrative and Design: A Portal Post-Mortem](https://cdn.fastly.steamstatic.com/apps/valve/2008/GDC2008_PortalPostMortem.pdf) (Kim Swift, Erik Wolpaw, 2008). Portal's makers on weekly playtesting, teaching one portal idea per test chamber, and fitting the story around the puzzles.
- [Best Of GDC: The Secrets Of Portal's Huge Success](https://www.gamedeveloper.com/game-platforms/best-of-gdc-the-secrets-of-i-portal-i-s-huge-success) (Mathew Kumar, 2008). A write-up of the Portal GDC 2008 postmortem, useful if you want the main points without the slides.
- [The Art of Game Design: A Book of Lenses, 3rd ed.](https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses-Third-Edition/Schell/p/book/9781138632059) (Jesse Schell, 2019, Ch. 17 Experiences Can Be Judged by Their Interest Curves). Sketching tension over a session to spot flat stretches and missing peaks.
- [Game AI Pro: Collected Wisdom of Game AI Professionals](http://www.gameaipro.com/) (Steve Rabin (ed.), 2013, Ch. 42 A Rubber-Banding System for Gameplay and Race Management). Adjusting opponents to keep races close without the player noticing.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/flow-and-difficulty

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
