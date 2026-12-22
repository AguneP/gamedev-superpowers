# Feedback across a competitive match

Also called: systemic feedback, snowball, slippery slope, perpetual comeback, comeback mechanic, catch-up, bounty, rubber banding, win probability, competitive balance, match length.

Keep the lead earned, the comeback earned and the result readable. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/systemic-feedback/

## Symptoms

- the match is decided in the first few minutes
- players surrender or quit early
- leading feels like a punishment
- comeback mechanics feel unfair
- players cannot tell why they lost
- matches drag after the winner is obvious
- rubber banding

## Use it when

Versus and team games with matches, especially where kills, territory or income make a side stronger. The intro lesson on feedback loops finds the loops; this one judges what they do to a match and to what players learn from it.

## Not when

Don't add catch-up to a short round where a fresh start already limits the snowball. Don't use hidden rubber banding in ranked play: it breaks what the result says about skill. Don't tune from one bracket, a few matches or raw win rate without accounting for which side was already stronger.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- how long an advantage lasts: whether it compounds
- cap on the lead's benefit: the depth of the slope
- catch-up trigger and size: whether a comeback is earned
- respawn and rebuild time: how long one loss hurts
- match and round length: how much one early mistake costs
- early concede or end conditions: time spent in decided games
- randomness: whether cause can be traced
- information shown: whether players understand the result
- matchmaking: whether the match starts even

## Targets and checks

Plot the leader's win rate against time and lead size, before and after a change, per bracket, with the number of matches. Count comebacks and check what the winning side did to earn them. Ask losing testers to name the decision that cost them the match and compare with the log.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

List every in-match rule where the current standing changes future power (income, levels, lost units, respawn time, bounties, catch-up items). From logs or simulated matches, measure the leader's win rate at set times, the size of the lead and match length, per skill bracket. Choose a target for how decided the game may be at each point. To soften a snowball, make the advantage temporary, capped or spent once, or pay the trailing side for a specific success against the leader. To stop empty endgames, end or concede decided matches. Show players what triggered a bonus. Change one loop at a time and re-measure.

- **Unity:** Record standing and resource events per match with a match id through Analytics custom events or your server; run headless builds for bot matches.
- **Unreal:** Emit match events from the server's GameState; aggregate by match id; use dedicated server builds for automated matches.
- **Godot:** Log server-side events as JSON lines per match; run the project with --headless for bot matches.

## Traps

Catch-up that triggers on the score and ignores how the gap arose. Comeback bonuses large enough that leading on purpose late is better. Randomness large enough to hide why a side lost. Making players sit through minutes of a decided match. Judging from the whole player base when skill levels differ.

## In VR

Standing is harder to check with little HUD. Make the cause of a lead and of a bonus visible in the world or a glanceable panel.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Systemic Feedback in Competitive Games](https://www.gamedeveloper.com/design/systemic-feedback-in-competitive-games) (Fabian Fischer, 2016). Four conditions for a result that teaches: causality, reliability, adaptation to skill and regular completion.
- [Slippery Slope and Perpetual Comeback](https://sirlin.net/articles/slippery-slope-and-perpetual-comeback) (David Sirlin). Snowball and catch-up with examples from Chess, StarCraft, fighting games and Puzzle Fighter, and the limited, temporary middle.
- [Quick Gameplay Thoughts 2/25: Comeback Mechanics](https://www.leagueoflegends.com/en-us/news/dev/quick-gameplay-thoughts-2-25-comeback-mechanics/) (Riot Games). A live team's statement of what an earned comeback is and the edge cases of bounties.
- [Formal Design Tools: Feedback Systems and the Dramatic Structure of Competition](http://algorithmancy.8kindsoffun.com/cgdc99.ppt) (Marc LeBlanc, 1999). The talk that brought feedback systems to game design, tied to how a contest's drama unfolds.
- [Rubber-Banding as a Design Requirement](https://gamedeveloper.com/design/rubber-banding-as-a-design-requirement) (Dave Mark). When catch-up serves a game's central mechanic and not only closeness.
- [Understanding Game Balance with Quantitative Methods](https://digital.lib.washington.edu/bitstreams/9817c1be-4389-4a4d-8f6f-8a5077d78330/download) (Alexander Jaffe, 2013). Measuring balance questions with restricted agents and with data split by player skill.
