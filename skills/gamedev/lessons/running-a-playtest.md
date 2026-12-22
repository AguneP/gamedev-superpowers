# Running a playtest

Also called: playtest, playtesting, user research, usability test, think aloud, observer, hypothesis, first-time player, leading question, Steam Playtest.

Say nothing, watch what they do, and check one guess at a time. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/running-a-playtest/

## Symptoms

- players get stuck where the team never does
- testers say it is fun but stop playing
- the team argues about what players will do
- I keep explaining the game to testers
- feedback from testers contradicts itself

## Use it when

As soon as something can be played, and again after each important change. Pick people who resemble your players and have never seen the game. Friends of the team want to like it, and big fans already know too much. A few people per round is enough to find the largest problems, so spend the rest of your testers on the next version.

## Not when

Do not count a time or a success after a hint as a pass, and do not ask leading questions such as "was the tutorial confusing?".

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Silence of the observer: whether you measure the game or your help
- A written guess with a limit: whether the result can prove you wrong
- Who plays: whether the result says anything about your audience
- Players per round and number of rounds: how many problems you find and check again
- Thinking aloud: shows why, but changes how people play
- Logs and video: catch what notes miss

## Targets and checks

For each guess, report the measured value for every player beside the limit, the number who passed with no help, and the number who were helped. After the change, run new players through the same task and compare both lists. A guess with no measurement counts as untested.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Before the session, write one to three guesses, each with a measure and a limit, such as time from the closed door to the lever under 10 seconds. Recruit about five people per round who match the audience and have not seen the game. Have observers stay silent except to restart after a crash. Log actions with timestamps, separate from interpretation. Mark any moment where someone helped and leave it out of the results. Ask open questions only after play. Change the design, then test it with new players.

- **Unity:** Write timestamped events such as area entered, death and puzzle solved to a file per session, and make a build that starts at the part being tested.
- **Unreal:** Log gameplay events with time and position to a file per session, and give testers a packaged build that opens on the map being tested, never the editor.
- **Godot:** Use one autoload that writes timestamped events to a file in user://, and export a build whose main scene is the part being tested.

## Traps

Explaining the controls because the tutorial is not ready, and then learning nothing about the start. Writing "the player was confused" instead of what they did and when. Asking "was that fun?", which invites a polite yes. Building the fix a player asked for instead of finding the problem behind it. Redesigning after one loud opinion that no other player shares.

## In VR

Mirror the headset view to a screen, and film the player as well. Explain safety and comfort before play, and stop the session if someone feels sick: that is the one time to speak.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [The Cabal: Valve's Design Process For Creating Half-Life](https://www.gamedeveloper.com/design/the-cabal-valve-s-design-process-for-creating-i-half-life-i-) (Ken Birdwell). Silent observers, two-hour sessions with about 100 things to change each, and more than 200 sessions in total.
- [Valve's Approach to Playtesting: The Application of Empiricism](https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ValvesApproachToPlaytesting.pdf) (Mike Ambinder, 2009). Designs as hypotheses and playtests as experiments, with the strengths and biases of watching, asking and measuring.
- [Best Practices: Five Tips for Better Playtesting](https://www.gamedeveloper.com/design/best-practices-five-tips-for-better-playtesting) (Vin St. John, 2013). Whom to invite, how to put them at ease, how to word a survey, and why to look at all players together.
- [Why You Only Need to Test with 5 Users](https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/) (Jakob Nielsen, 2000). The case for several small rounds with changes between them. It comes from interface testing, so treat five as a starting point for games.
- [Thinking Aloud: The #1 Usability Tool](https://www.nngroup.com/articles/thinking-aloud-the-1-usability-tool/) (Jakob Nielsen, 2012). How to let people talk while they play, and how your own questions can change what they do.
- [Steam Playtest](https://partner.steamgames.com/doc/features/playtest) (Valve). How to let in as many or as few players as you need from a sign-up on your store page, without keys or reviews.
