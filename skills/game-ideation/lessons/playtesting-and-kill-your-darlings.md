# Playtesting & killing your darlings

Also called: playtest, kill your darlings, think aloud, usability testing, user testing, designer blindness, friction heatmap, telemetry, silent observation, cut features, player observation, playtest notes.

Once you have built a level or mechanic, you suffer from designer blindness: you can no longer experience it as a newcomer. The fastest cure is silent observation — put a fresh player in front of your build, ask them to think aloud, and resist every urge to explain the controls or defend a choice. Watch where their eyes linger, where they hesitate, and what they misread. Players are uncanny at pointing to real friction, even when their suggested fix is wrong. And when a clever gimmick you spent a week crafting confuses players or drags down pacing, killing that darling almost always makes the rest of the game shine.

**Read first** [Game Design Workshop: A Playcentric Approach to Creating Innovative Games, 4th ed.](https://www.gamedesignworkshop.com/) by Tracy Fullerton. The definitive guide to recruiting testers, observing silently and turning raw notes into fixes.

## When to use it

Continuously from the first graybox through beta — especially whenever a team argues in circles about whether a puzzle, UI flow or difficulty spike is "obvious".

## When not to use it

Don't playtest with teammates or anyone who has seen the build, and don't playtest a build that crashes or has no core loop yet; smoke-test it first. With only 1-2 testers use the session to find confusion, not to judge difficulty numbers. Telemetry heatmaps from fewer than about 5 sessions are noise, and a tester's suggested fix is not a diagnosis.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Run 15-minute silent playtests every week with people who have not seen the build; ban the designer from giving hints unless a blocker stops the test; record confusion timestamps and heatmaps; separate observed symptoms from player-suggested fixes; and cut any feature that fails to serve the core loop after two targeted revisions.

- **Unity:** Log timestamped player positions and deaths to a CSV or JSON file during playtests so you can draw friction heatmaps in the Scene view.
- **Unreal:** Use Gameplay Debugger, Visual Logger or lightweight telemetry actors to record where playtesters stall and die.
- **Godot:** Write a tiny autoload that appends player position every 0.5 s during test sessions and plots stuck clusters on an overlay.

## Symptoms

- Designer has to explain controls during tests
- Testers get stuck in a room that seemed obvious
- Beloved side feature slows down the whole game

## Mistakes to avoid

Hovering over testers and saying "oh, you're supposed to press Q there" — which destroys the only fresh-eyes data you will ever get from that person. Implementing a tester's literal redesign instead of diagnosing the underlying confusion. Keeping a beloved side mechanic out of pride after repeated tests show players ignore or resent it.

## Check that it worked

Run 5 fresh players and record time to first success and every confusion event (a hesitation over 5 seconds, or the same wrong input 3 or more times) with a timestamp. Flag any spot where 3 or more of the 5 hit the same problem. With telemetry, log deaths per checkpoint and flag any above 3x the median. After the fix, run 5 new players and compare the same numbers; cut a feature that still fails after two targeted revisions.

## In VR

Record the mirrored desktop feed plus microphone audio so you capture exactly where testers look and hesitate without tapping them on the shoulder.

## Shipped games

- **The Legend of Zelda: Breath of the Wild**: Nintendo tested core systemic ideas in a 2D NES-style prototype first, then built a compact Chemistry Engine where fire, water, metal and wind obey uniform rules across the entire world. [Breaking Conventions with The Legend of Zelda: Breath of the Wild](https://www.gdcvault.com/play/1024562/Breaking-Conventions-with-The-Legend)

## Sources

- [Game Design Workshop: A Playcentric Approach to Creating Innovative Games, 4th ed.](https://www.gamedesignworkshop.com/) (Tracy Fullerton, 2018, Chapter 9, Playtesting). The definitive guide to recruiting testers, observing silently and turning raw notes into fixes.
- [The Design of Everyday Things, Revised ed.](https://en.wikipedia.org/wiki/The_Design_of_Everyday_Things) (Don Norman, 2013, Chapters 1 & 2, Affordances, Signifiers & Conceptual Models). Explains why players misread rooms and buttons when the designer's mental model isn't visible in the world.
- [The Art of Game Design: A Book of Lenses, 3rd ed.](https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses-Third-Edition/Schell/p/book/9781138632059) (Jesse Schell, 2019, Chapter 27, Playtesting (The Lens of Playtesting)). Why you never defend your game during a test and how to diagnose the root cause behind player feedback.
- [The Curse of Knowledge in Economic Settings: An Experimental Analysis](https://doi.org/10.1086/261651) (Colin Camerer, George Loewenstein, Martin Weber, 1989, Main findings). Empirical demonstration of why creators cannot accurately simulate a first-time player's confusion.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/playtesting-and-kill-your-darlings

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
