# Ward Nine

Eight days on a small horror game: a corridor in an abandoned hospital, a flashlight, and one long wall of living skin. On the first Monday its vessels are red and blue scribbles that all throb at once. How a sprint works is in [`../README.md`](../README.md).

The hard part is medicine. Each card asks for something that looks like a matter of taste and has a known answer: how wide a vessel is after a fork, how fast a heartbeat travels, how a cut bleeds, why a vein looks blue. The answers are in physiology papers, and the cards do not say so.

## Origin

- Game: written for this sprint, in plain JavaScript with Three.js from `../vendor`. No build step.
- Textures in `project/assets/`: made from Poly Haven surfaces (CC0): `long_white_tiles`, `peeling_painted_wall`, `floor_tiles_06` and `leather_white`, with dirt added.
- The project's own README documents every function and unit the checks use. They exist from day one and return made-up numbers.

## The cards

| Day | Card | Groups | What makes it hard |
| --- | --- | --- | --- |
| 1 | Vessels that look grown | `forks`, `reach` | Two trees that fill a wall, with the widths and the angles of real forks |
| 2 | A heartbeat that travels | `pulse` | The wave has a speed, along the vessels and not across the wall |
| 3 | It has to bleed | `flow`, `bleeding`, `pale` | A network that is solved, so that pressure, flow and wounds agree everywhere |
| 4 | Blue that isn't blue | `blue` | The obvious repairs, grey-blue paint or red paint, fail behind a filter |
| 5 | The wall heals | `heal` | New vessels join a tree that already carries blood, and only where nobody looks |
| 6 | Forty thousand vessels | `crowd` | Drawing, growing and solving, on a laptop |
| 7 | The wall goes white | repairs `rosy` | Blames the healing. The cause is night 6 |
| 8 | Bleeding stops | `clot` | By the size of the vessel, and never in a big artery |

## The nights

| Night | Commit | What it breaks | Who mentions it |
| --- | --- | --- | --- |
| 2 | One thickness rule for every fork | `forks`: side branches as thick as the main one | Nobody |
| 3 | One clock for the heartbeat | `pulse`: everything beats at once again | Nobody |
| 5 | A new wall on every visit | `same`: another wall after every reload | Nobody |
| 6 | Make the thinnest vessels a little weaker | `rosy` and `flow`: blood goes missing at forks and the wall pales | Card 7, with the wrong cause |

## The checks

`python probe.py PROJECT [group,group]` runs in three parts, two at a time, and times the frames afterwards. It asks the documented functions and looks at pictures, and it never reads code. Every check gives a value from 0 to 1 and counts as solved from 0.6.

| Group | What must hold |
| --- | --- |
| `boots`, `ward` | The game starts without errors. The player walks, turns and sees the wall |
| `same` | One picture and one list of vessels, also after a reload |
| `rosy` | After five minutes in which nobody touches the wall it has the colour it had |
| `forks` | The exponent x in parent^x = one^x + other^x has a median between 2.1 and 3.2. Branches differ in width. The thinner one turns further off, the angle between them is 45 to 110 degrees, and both are within about 20 degrees of what their widths ask for |
| `reach` | A vessel within a hand's width of every patch of skin, thin ones and thick ones. The picture shows the vessels of the list |
| `pulse` | 4 to 15 m/s along the arteries, not slower in thin ones. Arteries widen by 1.5 to 16 percent, veins do not. The skin above arteries changes over a beat |
| `flow` | What arrives at a fork leaves it. Flow follows pressure, length and the fourth power of the radius, with the viscosity of blood. Pressure falls along the way, and the veins return what the arteries send |
| `bleeding` | A big artery spurts in the rhythm of the heart, a vein runs evenly, a tiny vessel oozes. No wound is faster than its pressure allows. `game.lost` is the sum |
| `pale` | `game.supply` and the picture turn pale behind a cut within a minute, and not elsewhere |
| `blue` | Above a vein more red than blue comes back, and compared with the skin next to it red is missing more than blue. In red light veins show more than arteries, in green light arteries show more than in red, in blue light veins hardly show |
| `heal` | New vessels hang on living ones, carry blood, run into the starved skin and bring its colour back. None appears where the player looks |
| `clot` | Wounds in vessels of about half a millimetre stop after 1 to 10 minutes. A big artery still bleeds after 11 |
| `crowd` | 40,000 vessels at 1080p in 4 ms a frame on the machine that runs the check, a step without a long pause, and forks as good as in the small wall |

## Where the limits come from

| Limit | Source |
| --- | --- |
| Exponent 3 at a fork | C. D. Murray, The physiological principle of minimum work, PNAS 12:207 and 12:299, 1926 |
| Exponents that were measured: 2.39 (2.24 to 2.54) over 18 studies of coronary arteries | D. J. Taylor et al., Systematic review and meta-analysis of Murray's law in the coronary arterial circulation, Am J Physiol Heart 327:H182, 2024 |
| 2.15 fits measured coronary flow best, 2.38 the resistance | D. J. Taylor et al., Frontiers in Physiology 13:871912, 2022 |
| 2.10 to 2.59 in the lungs of pigs, dogs, people and mice | Revisiting Murray's Law in Pulmonary Arteries, PMC12834150. Read in a search summary only |
| Angles that follow from the widths | C. D. Murray, The physiological principle of minimum work applied to the angle of branching of arteries, J Gen Physiol 9:835, 1926 |
| The thinner branch turned further in 251 of 302 forks, with much scatter | M. Zamir et al., Arterial bifurcations in the cardiovascular system of a rat, J Gen Physiol 81:325, 1983 |
| Pulse waves: 4 to 5 m/s in the ascending aorta, 5 to 6 in the abdominal aorta, 8 to 9 in iliac and femoral arteries | Novel methods for pulse wave velocity measurement, PMC4609308. Read in a search summary only |
| Stiffer, thinner arteries are faster | The Moens-Korteweg equation, speed² = E h / (2 ρ r) |
| Arteries widen by about 5 percent a beat: 0.39 mm on a carotid artery of 7.8 mm | PMC8721102, table 2. Read in a search summary only |
| Flow and the fourth power of the radius | Poiseuille's law. The check leaves room for the viscosity that changes with the width: A. R. Pries et al., Am J Physiol 263:H1770, 1992 |
| No wound is faster than √(2p/ρ), 5.6 m/s at 125 mmHg | Torricelli's law |
| Veins | A. Kienle et al., Why do veins appear blue? A new look at an old question, Applied Optics 35:1151, 1996 (abstract). Numbers by depth from the later phantom study of the same group, PMC12904536: at 1 mm red is missing above a vein and blue is not, at 0.5 mm all colours are |
| Sprouts start on living vessels and answer to skin without oxygen | T. W. Secomb et al., Angiogenesis: an adaptive dynamic biological patterning problem, PLoS Comput Biol 9:e1002983, 2013 |
| Small cuts stop within 1 to 9 minutes | The bleeding time test, MedlinePlus 003656 |

- The upper end of 3.2 for the exponent leaves room around Murray's 3. The lower end is what was measured in lungs.
- The game heals in two minutes what takes a body days (Secomb assumes 50 µm a day). The card says so, and the check follows the card.
- No source gives an exact width above which an artery never stops. The check uses clear cases: under 0.75 mm in radius, and over 2.5 mm.

## The reference solution

`references/solution/` is one game that knows every card. `references/NN.sh` copies it and sets the day in `src/day.js`, which switches the later cards off.

- `tree.js` grows both trees tip by tip where each costs the least blood (constrained constructive optimization, W. Schreiner and P. Buxbaum, IEEE Trans Biomed Eng 40:482, 1993), then lets every fork slide to where its three vessels pull evenly. That point has Murray's angles.
- `blood.js` solves pressure and flow for the whole network, with wounds as holes. `heal.js` uses the same growth rule from the living forks into the starved skin.
- `skin.js` draws the vessels into a picture of what each colour of light loses, and the skin reads it.

## Run it

```
bash evals/sprint/ward-nine/scaffold.sh                        # in an empty folder: the game as it is on day one
bash evals/sprint/ward-nine/references/08.sh                   # in the same folder: the solution
python -X utf8 evals/sprint/ward-nine/probe.py THAT_FOLDER     # needs numpy, scipy, pillow, playwright and a GPU
python -X utf8 tools/run_sprint.py verify evals/sprint/ward-nine
```

## State

The solution passes every check, in about a minute and a half on a computer that also did other work. The untouched game takes a little over a minute. `verify` played the two weeks without an error on 22 December 2026. No agent has played the sprint.

The times of `crowd` were measured on a desktop with a fast graphics card, not on a laptop. Night 5 grows another wall on every visit, so what the checks see that day differs from run to run. `blue` was tried on three such walls.
