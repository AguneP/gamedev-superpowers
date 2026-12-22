# Monte Carlo tree search

Also called: MCTS, Monte Carlo tree search, UCT, UCB1, playout, rollout, ISMCTS, determinization, card game AI, board game AI, exploration exploitation.

Try moves by playing the game out, and search harder where it pays. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/mcts/

## Symptoms

- the AI makes moves that look random or stupid
- the AI ignores an obvious winning move
- the AI partner wastes strong cards
- the AI takes several seconds per turn
- the AI seems to know my hidden cards
- the AI gets no stronger with more thinking time

## Use it when

Use it for turn-based games with many moves and no reliable way to score a position: board and card games, tactics turns, campaign planning. It fits when you have a fast copy of the rules that can be run thousands of times without touching the real game, and when a player will wait a few hundred milliseconds or more. It is also a way to set difficulty, by changing the number of passes. Skip it when a short scoring function already plays well, when one quick blunder loses the game a few moves later (chess-like traps, where a deeper exhaustive search does better), or when the game is continuous and real time and you cannot reduce it to a few discrete choices.

## Not when

Do not use it when a scoring function or a few rules already play well, since they are cheaper and easier to explain to a designer. Do not expect it to see long traps or long-term card economy at small budgets. Do not let the search touch live game state, and do not raise the pass count as the first answer to a bad move: check the playouts, the reward's point of view and the hidden-information sampling first.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Passes or time per decision: strength, delay and battery
- Playout policy (random or rule-based): whether simulated games resemble real ones
- Playout horizon and evaluation: how much noise each pass carries
- Exploration constant: wide and shallow or narrow and deep
- Knowledge bias on early visits: how plausible the chosen moves look
- Sampling of hidden information: what the AI assumes the others hold
- Speed of clone, move generation and apply: how many passes fit in the budget
- Move abstraction (group or prune actions): branching factor and how deep the tree reaches

## Shipping bar

What a shipped version does that a first working version leaves out: AI Factory Spades searches only the card play and keeps rule-based bidding, redeals the unseen cards on each pass using its inference about who holds what, stops playouts at the end of the round with a normalized score, caps the strongest level at 2,500 passes, scales the count down on slow phones, and leans early search toward plausible moves with a bias that fades.

Signs of the first-try version, to look for in a render or a run:
- The partner throws away a high card or breaks a promise the human made
- When the outcome is already settled, the AI plays a card no person would
- Decision time grows on slow devices because the pass count is fixed
- Difficulty levels differ only by random noise added to the choice

Measured cost: 2,500 passes in under 0.25 s on a Samsung Galaxy S II, about 140 KB of tree (2,500 nodes of 56 bytes), written in C++.

From [Integrating Monte Carlo Tree Search with Knowledge-Based Methods to Create Engaging Play in a Commercial Mobile Game](https://cdn.aaai.org/ojs/12679/12679-52-16196-1-2-20201228.pdf).

## Targets and checks

On a small game you can solve (tic-tac-toe), assert the search takes every immediate win, blocks every immediate loss and never loses from the empty board at a stated pass count. Assert the root's child visits sum to the number of passes and that the same seed and pass cap give the same move. Change only what the AI cannot see and assert the decision is identical with the same seed. Play at least 1,000 games against the previous AI on the same seeds, swapping seats, and report win rate with a confidence interval. On the slowest target device log passes per second, decision time and tree memory. For each move a tester calls bad, rerun the position 1,000 times and log how often it is chosen. Runnable recipes: [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Put the rules behind a headless state with clone(), legalMoves(), playerToMove(), apply(move), over() and reward(player) in 0..1, with no rendering, events or shared random source. Implement UCT: each pass selects with mean + C * sqrt(ln(parent visits) / visits) (C near 1.4 for rewards in 0..1, then tune), expands one untried move, plays out to the end or to a fixed horizon scored by a normalized evaluation, and backs the reward up from the point of view of whoever made each move. Return the most visited root move. For hidden information, redeal the unseen facts on every pass from what the AI is allowed to know, keep one tree, and count how often each child was legal in place of the parent's visits. Budget by time with a pass cap, run it off the main thread on its own copy of the state, and take a seed so a decision can be replayed. Add game knowledge as a bias on early rewards that fades as visits grow, or as a playout rule.

- **Unity:** No built-in MCTS. Keep the game state in plain C# or in structs, away from GameObjects, so a job (IJob or IJobParallelFor with NativeContainers) or a background thread can clone and play it. Use a seeded Unity.Mathematics.Random or System.Random per search.
- **Unreal:** No built-in MCTS. Keep the state in plain C++ types rather than Actors, launch the search with UE::Tasks and apply the chosen move back on the game thread. Use an FRandomStream per search.
- **Godot:** No built-in MCTS. Keep the state outside the scene tree and search on a WorkerThreadPool task with its own seeded RandomNumberGenerator. GDScript runs far fewer playouts than C# or C++, so measure passes per second before choosing the language.

## Traps

Adding every reward from the searcher's point of view, so the tree expects the opponent to help: credit each node to the player who chose that move. Returning the child with the best average, which can be a move seen twice and lucky both times; the most visited one is steadier. Rewards far outside 0 to 1 with the textbook exploration constant, so the search never explores or only explores. Letting the search read the real hidden cards, which players notice as cheating. Playouts that run the real game code, with its animations, events and allocations, so only a few hundred fit in a turn. Playouts that may never end. Comparing win rates on different random deals, so noise hides the change you made. Shipping on win rate alone without watching what the moves look like.

## In VR

Never search on the game thread: a missed frame is uncomfortable in a headset. Run the search over the turn's animation and give the character something to do while it thinks.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [A Survey of Monte Carlo Tree Search Methods](https://repository.essex.ac.uk/4117/1/MCTS-Survey.pdf) (Cameron Browne, Edward Powley, Daniel Whitehouse, Simon Lucas, Peter Cowling and others, 2012). The algorithm, the UCT formula and its constant, the many variants and where the method is weak.
- [Integrating Monte Carlo Tree Search with Knowledge-Based Methods to Create Engaging Play in a Commercial Mobile Game](https://cdn.aaai.org/ojs/12679/12679-52-16196-1-2-20201228.pdf) (Daniel Whitehouse, Peter Cowling, Edward Powley, Jeff Rollason, 2013). A shipped card game: the pass budget on phones, what testers disliked and how game knowledge was mixed in.
- [Information Set Monte Carlo Tree Search](https://eprints.whiterose.ac.uk/id/eprint/75048/1/CowlingPowleyWhitehouse2012.pdf) (Peter Cowling, Edward Powley, Daniel Whitehouse, 2012). How to search with hidden cards and chance, and why solving each guessed deal separately goes wrong.
- [Revolutionary Warfare | The AI of Total War (Part 3)](https://www.gamedeveloper.com/design/revolutionary-warfare-the-ai-of-total-war-part-3-) (Tommy Thompson). Where tree search sits in the campaign AI of Total War: Rome II, and the long turn times at launch.
- [Rolling the Dice: Leveraging Monte-Carlo Tree Search in Game AI](https://www.gdcvault.com/play/1020807/Rolling-the-Dice-Leveraging-Monte) (Nathan Sturtevant, Jeff Rollason, Peter Cowling, David Churchill, 2014). Developers and researchers on using tree search in commercial mobile games and in a StarCraft bot.
