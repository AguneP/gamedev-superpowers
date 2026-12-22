# Skill ratings and matchmaking

Also called: MMR, Elo, Glicko-2, TrueSkill, OpenSkill, Plackett-Luce, rating deviation, SBMM, match quality, smurfing, rank decay, placement matches.

Estimate skill, and how sure you are. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/skill-based-matchmaking/

## Symptoms

- new players are stomped and leave
- matches are one-sided
- queue times grow at high rank
- one lucky win puts a new account at the top
- players stop playing ranked to protect their number
- premade groups beat equal-rated strangers

## Use it when

Competitive multiplayer with repeat players and a clear winner. For casual party games, loose matching and random teams may be better, and a small player base can make waiting for a fair match worse than an unfair one. Cooperative games need it less, but still benefit from grouping beginners.

## Not when

Do not build rating for a casual or cooperative game that never asked for it, or before there are enough players for it to choose between matches. Do not secretly make matches easier or harder to drive spending.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- update size (K or uncertainty): speed against stability
- uncertainty floor over time: whether veterans can still move
- outcome noise in the game: how many matches are needed
- search window and its growth: closeness against wait
- ping limit: connection quality
- party and role rules: team balance
- which stats count: faster convergence, but players optimise them
- what rank is shown: motivation and protection behavior

## Shipping bar

What a shipped version does that a first working version leaves out: Uses more than win or loss where the game allows: individual statistics, quits counted as losses, extra early experience gain and a squad offset, and is judged by how well it predicts match outcomes.

Signs of the first-try version, to look for in a render or a run:
- one K for everyone
- the raw mean shown as rank
- team rating as a plain average with premades ignored
- no measurement of predicted against actual outcomes

From [TrueSkill 2: An improved Bayesian skill rating system](https://www.microsoft.com/en-us/research/uploads/prod/2018/03/trueskill2.pdf).

## Targets and checks

Simulate at least 1,000 players with known skill: rating error must fall with games played, the displayed uncertainty must contain the true skill about as often as it claims, and close matches must be more frequent than with random pairing. In live data, compare predicted win probability with observed results by bucket.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Keep a skill estimate and an uncertainty per player on the server. Start with an existing method (Glicko-2 for one-on-one in periods, TrueSkill or Weng-Lin for teams and free-for-all) and a maintained library with a compatible license before writing your own. Match on predicted outcome, widen the search as the wait grows, cap ping first, and treat a quit as a loss. Show a separate or conservative rank, not the raw estimate. Build a simulator with hidden true skills to tune it, and report match closeness and wait time together. Ask what matters more for this game: close matches or fast ones.

- **Unity:** Unity Matchmaker for queues and rules; compute ratings in your server code or Cloud Code, never on the client.
- **Unreal:** Online Subsystem Sessions to create and join matches; keep rating and search widening in your backend.
- **Godot:** Write the rating and queue in your own server and call it with HTTPRequest; test the math in a headless script.

## Traps

Showing the raw estimate as the rank, so a new player with one lucky win sits above veterans; show a cautious value such as mu minus 3 sigma, or a separate rank. Rating team games as if each player's skill simply added up, when squads coordinate. Ignoring players who quit. Tuning the matcher for waiting time alone, or for skill alone, without measuring the other.

## Variants

All four estimate skill from results. They differ in what they keep per player and in how many sides a match can have.

- **Elo** (1959): One number; move it by K times (actual minus expected score). Cost: one number per player. Good: easy to explain and to code. Watch out: no uncertainty, made for two players.
- **Glicko-2** (after Glicko): Rating, rating deviation and volatility, updated once per rating period. Cost: three numbers, a small iteration. Good: doubt grows while a player is away. Watch out: one-on-one, works best with 10 to 15 games per period.
- **TrueSkill** (2006): A Gaussian per player, inferred by message passing on a factor graph. Cost: two numbers, more code. Good: teams and free-for-all from placement. Watch out: assumes team skill is the sum of its players.
- **Weng-Lin (OpenSkill)** (2011): Closed-form updates that approximate the same kind of model. Cost: two numbers, short code. Good: faster and shorter than TrueSkill at similar accuracy. Watch out: an approximation: check it on your own match data.

## In VR

Small VR populations make strict matching slow; prefer wide bands, bots that are labelled as bots, or asynchronous play, and match comfort options only where they affect fairness.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Computing Your Skill](https://www.moserware.com/2010/03/computing-your-skill.html) (Jeff Moser, 2010). The gentlest path from Elo to TrueSkill, with code and a worked derivation linked.
- [TrueSkill: A Bayesian Skill Rating System](https://proceedings.neurips.cc/paper_files/paper/2006/file/f44ee263952e65b3610b8ba51229d1f9-Paper.pdf) (Ralf Herbrich, Tom Minka, Thore Graepel, 2006). The model, the update, match quality and results from the Halo 2 beta.
- [TrueSkill 2: An improved Bayesian skill rating system](https://www.microsoft.com/en-us/research/uploads/prod/2018/03/trueskill2.pdf) (Tom Minka, Ryan Cleven, Yordan Zaykov, 2018). What a shipped system adds: individual stats, quitting, squads and early improvement, measured on Halo 5.
- [Example of the Glicko-2 system](https://www.glicko.net/glicko/glicko2.pdf) (Mark E. Glickman, 2022). The whole algorithm in a few pages with a worked example to test your code against.
- [A Bayesian Approximation Method for Online Ranking](https://jmlr.org/papers/volume12/weng11a/weng11a.pdf) (Ruby C. Weng, Chih-Jen Lin, 2011). Short closed-form updates for teams and free-for-all.
- [OpenSkill manual](https://openskill.me/en/stable/manual.html) (OpenSkill project). An open library for the Weng-Lin models.
- [TrueSkill, the video game rating system (Python package)](https://trueskill.org/) (Heungsub Lee). A runnable implementation and how many matches each mode needs.
- [FIDE Rating Regulations effective from 1 March 2024](https://handbook.fide.com/chapter/B022024) (FIDE, 2024). Elo as run today: the K values, the floor for new players and the cap on rating differences.
- [The Role of Skill in Matchmaking](https://www.activision.com/cdn/research/CallofDuty_Matchmaking_Series_2.pdf) (Activision, 2024). What happened to returning players and match outcomes when skill matching was loosened in a live test.
- [Skill, Matchmaking, and Ranking Systems Design](https://www.gdcvault.com/play/1023014/Skill-Matchmaking-and-Ranking-Systems) (Josh Menke (Activision), 2016). Why rating, matching and visible rank are three different systems.
