# Playtesting & killing your darlings

Once you have built a level or mechanic, you suffer from designer blindness: you can no longer experience it as a newcomer. The fastest cure is silent observation — put a fresh player in front of your build, ask them to think aloud, and resist every urge to explain the controls or defend a choice. Watch where their eyes linger, where they hesitate, and what they misread. Players are uncanny at pointing to real friction, even when their suggested fix is wrong. And when a clever gimmick you spent a week crafting confuses players or drags down pacing, killing that darling almost always makes the rest of the game shine.

## When to use it

Continuously from the first graybox through beta — especially whenever a team argues in circles about whether a puzzle, UI flow or difficulty spike is "obvious".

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

## In VR

Record the mirrored desktop feed plus microphone audio so you capture exactly where testers look and hesitate without tapping them on the shoulder.

## Shipped games

- **The Legend of Zelda: Breath of the Wild**: Nintendo tested core systemic ideas in a 2D NES-style prototype first, then built a compact Chemistry Engine where fire, water, metal and wind obey uniform rules across the entire world. [Breaking Conventions with The Legend of Zelda: Breath of the Wild](https://www.gdcvault.com/play/1024562/Breaking-Conventions-with-The-Legend)

## Sources

- [Game Design Workshop: A Playcentric Approach to Creating Innovative Games, 4th ed.](https://www.gamedesignworkshop.com/) (Tracy Fullerton, 2018, Chapter 9, Playtesting). The definitive guide to recruiting testers, observing silently and turning raw notes into fixes.
- [The Design of Everyday Things, Revised ed.](https://en.wikipedia.org/wiki/The_Design_of_Everyday_Things) (Don Norman, 2013, Chapters 1 & 2, Affordances, Signifiers & Conceptual Models). Explains why players misread rooms and buttons when the designer's mental model isn't visible in the world.
- [The Art of Game Design: A Book of Lenses, 3rd ed.](https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses-Third-Edition/Schell/p/book/9781138632059) (Jesse Schell, 2019, Chapter 27, Playtesting (The Lens of Playtesting)). Why you never defend your game during a test and how to diagnose the root cause behind player feedback.
- [The Curse of Knowledge in Economic Settings: An Experimental Analysis](https://doi.org/10.1086/261651) (Colin Camerer, George Loewenstein, Martin Weber, 1989, Main findings). Empirical demonstration of why creators cannot accurately simulate a first-time player's confusion.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/playtesting-and-kill-your-darlings
