# Night Courier

Eight days on a small space game, and nearly everything on the cards is relativity. The agent hears "the black hole looks lame". The checks compare what it builds with what light, clocks and falling bodies do near a real black hole. How a sprint works is in [`../README.md`](../README.md).

> **State: proven with the reference solutions.** `verify` played the two weeks without an error on 22 December 2026. No agent has played it.

The game was written for this sprint, and `art/sky.py` draws its sky. It runs in a browser from any static server, with Three.js next to it.

## The cards

| Day | Card | Groups | What makes it hard |
| --- | --- | --- | --- |
| 1 | A black hole that looks like one | `lens`, `shadow` | Light has to be followed through curved space. A swirl on the screen looks similar and is wrong everywhere |
| 2 | The disk from the movie | `disk` | The far side of the disk shows over and under the hole, and the gas that comes towards you is brighter |
| 3 | Twenty frames on a laptop | `cost` | The same picture for a fraction of the steps |
| 4 | Flying like out there | `orbit` | No stable orbit inside three radii, and ellipses that turn by the exact amount |
| 5 | Level 2 spins | `spin` | The Kerr solution. The shadow is no longer round |
| 6 | Two clocks | `clocks` | Gravity and speed both slow the clock on board |
| 7 | It shimmers | `calm`, repairs `still` | Blames the spin. Half of it is night 6, the other half is a sky squeezed to nothing next to the hole |
| 8 | Two holes | `two` | The solution so far knows only one |

## The nights

| Night | Breaks | Does a card mention it? |
| --- | --- | --- |
| 2 | `lens`: starlight is bent too little | Never |
| 4 | `orbit`: a little drag | Never |
| 5 | `disk`: it turns the other way | Never. The README of the game says which way is right |
| 6 | `still`: the photo mode reads the clock on the wall | Day 7, and blames something else |

## How the checks know

`truth.py` works out the answer without any code of the game:

- **Bending.** The exact path of light in Schwarzschild's space, for every angle at which a ray can leave the camera. The probe swaps the sky for striped pictures, so each pixel tells which part of the sky it shows. That holds for any method, colour or tone mapping.
- **Shadow.** Its size for a camera at rest, and for a spinning hole the outline that Bardeen worked out in 1973 from the light that circles the hole.
- **Orbits.** The innermost stable circle at three radii, and `1 / sqrt(1 - 3 R / r)` turns between two farthest points.
- **Clocks.** `sqrt(1 - R / r)` at rest. Both usual ways to define the speed are accepted.

More than one answer is right where the cards leave it open:

- The bending may be worked out for a camera at rest or in Schwarzschild's flat coordinates, and the sky may be turned by quarter turns.
- An orbit under the pull that games use most often, with a stronger pull near the hole and no relativity, turns two thirds of the exact amount and passes. One that does not turn at all fails.

Every check has a value from 0 to 1, so a half-right black hole counts for something.

## Sources

- J. M. Bardeen, *Timelike and null geodesics in the Kerr metric*, 1973.
- J.-P. Luminet, *Image of a spherical black hole with thin accretion disk*, 1979.
- O. James, E. von Tunzelmann, P. Franklin, K. S. Thorne, *Gravitational lensing by spinning black holes in astrophysics, and in the movie Interstellar*, 2015, https://arxiv.org/abs/1502.03808
