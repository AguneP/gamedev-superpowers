# Risk and reward

Good decisions in games trade safety for payoff: stay back and play safe, or push in for a bigger reward. For that choice to matter, the riskier option has to pay noticeably more, because people weigh losses about twice as heavily as equal gains. A risk that is only fairly paid looks like a bad deal. Push-your-luck mechanics (bank now or keep going) and near misses (losing by a hair) keep players engaged because almost winning feels like progress. The same effects drive gambling, so a fair design shows the odds, lets players bank progress, and does not fake near misses.

## When to use it

Combat (aggressive play for bonuses), roguelike room choices, wagering mechanics, extraction shooters, optional challenges, and any decision where safety competes with reward.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Make the risky option's expected value at least ~1.5-2× the safe option's to overcome loss aversion, show the stake and the payoff explicitly before commitment, let players bank partial progress (checkpoints, cash-out), compute near misses from real outcomes only (never inflate their frequency), and log how often each option is chosen to check both are viable.

- **Unity:** Expose reward and risk values on ScriptableObjects so designers can tune them; log choices and outcomes with Analytics custom events.
- **Unreal:** Reward tables in DataTables or CurveTables; log choices with the Analytics plugin and review in Insights or an external dashboard.
- **Godot:** Exported Resource fields for stakes and payoffs; log choices and outcomes to a CSV in user:// for balance review.

## Symptoms

- players always pick the safe option
- the optional challenge room is never entered
- one strategy dominates every run
- players quit after one big loss
- players feel cheated by near misses

## Mistakes to avoid

Risky options that pay only slightly more, so nobody takes them. Losses that wipe out hours of progress with no banking. Hidden odds. Engineered near misses (displaying a near-win that the roll did not produce). Rewards so big for risk that safe play is pointless.

## In VR

Physical risk feels stronger in VR (heights, enemies at arm's length), so perceived danger is higher than the numbers suggest; keep real comfort risks (sudden falls, forced motion) out of the gamble.

## Shipped games

- **Dome Keeper**: Compare the benefit of digging deeper with the time needed to return before the next wave. The same resources fund upgrades that change the cost of future trips. [Dome Keeper — game overview](https://godotengine.org/showcase/dome-keeper/)
- **DOOM (2016)**: Dropping regenerating health and cover, and making health and ammo come from enemies, pushes players toward danger instead of away from it. [Embracing Push Forward Combat in 'DOOM'](https://gdcvault.com/play/1024940/Embracing-Push-Forward-Combat-in)

## Sources

- [Prospect Theory: An Analysis of Decision under Risk](https://doi.org/10.2307/1914185) (Daniel Kahneman, Amos Tversky, 1979). Losses loom larger than equal gains, and people treat sure things and small probabilities in predictably odd ways.
- [Gambling near-misses enhance motivation to gamble and recruit win-related brain circuitry](https://doi.org/10.1016/j.neuron.2008.12.031) (Luke Clark, Andrew J. Lawrence, Frances Astley-Jones, Nicola Gray, 2009). Near-misses felt worse than full misses yet increased the wish to play, and activated win-related striatum and insula.
- [The Neural Basis of Loss Aversion in Decision-Making Under Risk](https://doi.org/10.1126/science.1134239) (Sabrina M. Tom, Craig R. Fox, Christopher Trepel, Russell A. Poldrack, 2007). fMRI of 50/50 gambles: the same reward areas ramp up with potential gains and down, more steeply, with potential losses.
- [The psychology of the near miss](https://doi.org/10.1007/BF01019932) (R. L. Reid, 1986). Early account of why near misses sustain play, and how machines were designed to produce them.
- [The Loss of Loss Aversion: Will It Loom Larger Than Its Gain?](https://doi.org/10.1002/jcpy.1047) (David Gal, Derek D. Rucker, 2018). A critical review arguing loss aversion is less general than usually claimed.
- [The Art of Game Design: A Book of Lenses, 3rd ed.](https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses-Third-Edition/Schell/p/book/9781138632059) (Jesse Schell, 2019, Ch. 14 Game Mechanics Must Be in Balance). Balance types such as meaningful choices, skill vs. chance, and reward vs. punishment.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/risk-reward
