# Forty Eggs

Nine days on a small game about an old station wagon that takes forty eggs over an island to the ferry. The cards ask for tires, weight, an engine, rust and traffic in lazy words. The checks compare what the agent builds with what cars and drivers really do. How a sprint works is in [`../README.md`](../README.md).

> **State: proven with the reference solutions.** `verify` played the two weeks without an error on 22 December 2026. No agent has played it.

The game, its car, its island and its places were made for this sprint. It runs in a browser from any static server, with Three.js next to it. On the first Monday the car goes where the front wheels point at any speed, the other cars are ghosts, the engine is a sawtooth and an old car is brown all over.

## The cards

| Day | Card | Groups | What makes it hard |
| --- | --- | --- | --- |
| 1 | Tires | `stop`, `corner`, `budget`, `hill` | Force that grows with slip, peaks and falls, one grip for both directions, and a parked car that does not creep |
| 2 | Weight on soft springs | `weight`, `springs`, `brakes`, `tame` | The load on each tire has to follow from mass, height and base. Then a car that never spins, whatever the driver does |
| 3 | A real engine | `engine`, `gearbox` | Torque curve, clutch, losses and drag add up to one top speed. No hunting between gears on a climb |
| 4 | The sound | `note`, `passby` | Firing order for any number of cylinders, a pipe with a pitch of its own, and sound that needs time to arrive |
| 5 | Real rust | `rust` | One history for the whole body: it starts at scratches and seams, creeps, and never goes back |
| 6 | People in the other cars | `follow`, `cutin`, `jam` | The numbers printed in the best known paper on polite driving give no jam on this ring. A driver who brakes for a wall does not pass either |
| 7 | The brakes are too weak | repairs `brakes` | Blames the brakes and the traffic. The cause is night 6, in the tires |
| 8 | Handbrake and bars | `slide`, `bars`, retires `tame` | Takes back the helpers of card 2. What is left has to be a car that can be caught, and each anti-roll bar has to matter |
| 9 | August | `crowd` | A whole island of cars, each with its color and its rust, at a fraction of the cost |

Guarded from the start: `boots`, `drive` (it can be played, from the start to the ferry), `still` (a photo is repeatable) and `pace` (the frame rate changes nothing).

## The nights

| Night | Breaks | Does a card mention it? |
| --- | --- | --- |
| 2 | `budget`: a tire holds along and across on their own, so the car corners at full brakes | Never. Braking alone and cornering alone feel the same |
| 4 | `note`: every engine fires like four cylinders | Never. Our own car has four |
| 6 | `brakes`: weight that comes forward gives the front tires no more grip | Day 7, and blames the brakes |
| 8 | `rust`: the pattern slides along the body as the car ages | Never. Any single picture looks right |

## How the checks know

`probe.py` opens cars and grounds that are not in the project through `game.open`, so a car tuned by eye does not pass. It works out what each of them has to do from the numbers in its file.

| Group | Measured | Compared with |
| --- | --- | --- |
| `stop` | The best stop over six pedals, on asphalt and snow, for cars so low that their weight stays put | `v² / (2 · grip · g)` |
| `brakes` | The same for our car and a tall van | The hardest stop before a wheel locks, from height, base and how the brakes are shared |
| `corner` | Push to the side and slip of the front wheels while the wheel turns slowly up to the stop, for low cars driven at the back, so that only the front tires make the push | At most about the grip, a peak between 2.5 and 15 degrees, less beyond it. At walking pace the circle that the wheels draw |
| `budget` | Braking and cornering together | One circle: never more than the grip, and little cornering is left under full brakes |
| `hill` | Creep of a parked car over 23 s on three slopes, and a slide on ice | No creep. On ice `g (sin a - grip · cos a)` |
| `weight` | Loads on the four wheels, dive and lean | `m · a · h / L`, `m · a · h / w`, and the springs of the car |
| `springs` | A fall of 4 cm | Pitch and damping of a mass on its springs and dampers |
| `tame` | Eight seconds of random pedals, fourteen times | The body never turns far away from its path |
| `engine` | Full throttle on the flat, uphill, and with another engine and gearbox | Top speed and the time to three quarters of it, worked out from the torque curve, the gears and the drag |
| `gearbox` | Gear changes on five climbs after the first half minute, and engine speed against wheel speed | None or nearly none, and the ratio of the gear that is in |
| `note` | Energy at each multiple of the cycle, for 2, 3, 4 and 6 cylinders. Louder and brighter on the gas | `rpm / 120 · cylinders` firings a second, not quite even. The pipe stays where it is when the engine turns faster |
| `passby` | Pitch and loudness of a car that goes by | Doppler, with `c = 343 m/s`, and loudness that falls with distance |
| `rust` | One side of one car at six ages, then a white sky minus a black one | Only grows, from the scratches, in small steps, with a ragged edge. Mirrors much less than paint |
| `follow` | Gaps, a queue behind the player, a full ring and an empty one | Nobody touches anybody, all stop, all drive when there is room |
| `cutin` | Braking of the car behind when the player moves in 10 m ahead, at its speed and 30 km/h slower | Mild in the first case, hard in the second |
| `jam` | 22 cars and 10 cars on a ring of 230 m | Standing cars among moving ones and a wave that runs backwards with 22, an even flow with 10 |
| `slide` | A handbrake turn, with a driver who steers against it and one who does not | The tail comes round, the first gets the car back, the second is turned around |
| `bars` | Slip of the front and the rear tires with the bar in front and at the back | The bar puts load change on its own axle, and that axle slides more |
| `crowd` | A car in the queue against the same car alone. Cars seen from the hill. Frame time at 1080p | The same picture, all of them there, and a frame for a laptop at a quarter of the speed. Taken alone, after everything else |

Choices worth knowing:

- Every check has a value from 0 to 1 and counts as solved from 0.6. The limits are wide where sources differ: the best slip of a tire, how much grip a sliding tire keeps, how hard drivers brake.
- A car with an anti-lock system and one without both pass `stop` and `brakes`.
- `tame` does not ask how the car is kept straight, and card 8 retires it.
- `jam` asks for a wave that runs backwards at 5 to 30 km/h. The experiment had about 20.
- Frame time is the fast part of two rounds, because other programs only ever make a frame slower.

## Both ways

The reference passes every group from its card to the end. These wrong answers were built from it and fail the check that is meant for them:

| Wrong answer | Red |
| --- | --- |
| Tires that push as hard when they slide as before | `corner` |
| Tires without a memory, so a parked car creeps | `hill` |
| Springs twice as stiff as the file says | `springs` |
| The same load on every tire at all times | `weight`, `brakes` |
| Nobody helps the driver, on day 2 | `tame` |
| The same pull at every engine speed | `engine` |
| Gears chosen by engine speed alone | `gearbox` |
| The even push of the first Monday, with a gear number painted on | `gearbox` |
| One recorded engine loop, played faster and slower | `note` |
| A car that only gets louder and softer as it goes by | `passby` |
| Rust that shines like paint | `rust` |
| Rust that comes up everywhere at once | `rust` |
| Traffic that does not see the player | `follow` |
| The plain model of the paper, which panics when somebody cuts in | `cutin` |
| The headway printed in the paper, which gives no jam | `jam` |
| The helpers of card 2 still on, on day 9 | `slide` |
| Bars that do nothing | `bars` |
| Every car a model of its own | `crowd` |

## The reference

`references/solution` is the last day, and `src/day.js` switches off what later cards bring. A rigid body on four springs in steps of a millisecond, tires whose tread bends before it slides, an engine with a clutch, traffic after Treiber and Kesting with a shorter headway, a sound made of explosions and fixed resonances, and the year in which rust reaches each cube of the body.

## Run it

```
python -X utf8 evals/sprint/forty-eggs/probe.py PROJECT [group,group]     # about a minute on a free machine
python -X utf8 tools/run_sprint.py verify evals/sprint/forty-eggs --parallel 1
```

Two checks run side by side, so that the computer stays usable. Keep `--parallel` at 1, because `crowd` needs the graphics card for itself.

`art/car.py` builds the car in Blender: `blender -b --factory-startup -P art/car.py -- project/assets/car.glb`.

## Sources

Tires and weight:

- *Slip angle*, https://en.wikipedia.org/wiki/Slip_angle. The side force rises with slip, peaks and falls.
- *Tire load sensitivity*, https://en.wikipedia.org/wiki/Tire_load_sensitivity. Force grows with load to a power of 0.7 to 0.9. Production tires peak at 6 to 10 degrees. The article itself asks for a better source for the power, so no check depends on it.
- *Circle of forces*, https://en.wikipedia.org/wiki/Circle_of_forces. The total cannot exceed the radius of the circle.
- *Relaxation length*, https://en.wikipedia.org/wiki/Relaxation_length. 0.12 to 0.45 m of rolling before a tire pushes to the side.
- *Weight transfer*, https://en.wikipedia.org/wiki/Weight_transfer. Load moves with acceleration, height and base, also in a car without springs.
- *Anti-roll bar*, https://en.wikipedia.org/wiki/Anti-roll_bar. Stiffer in front gives more understeer, stiffer at the back less.
- *Stopping distance*, HyperPhysics, http://hyperphysics.phy-astr.gsu.edu/hbase/crstp.html. It grows with the square of the speed and does not depend on the mass.

Sound:

- *Firing order*, https://en.wikipedia.org/wiki/Firing_order. In a four-stroke, 720 degrees divided by the number of cylinders.
- R. Doerfler, L. Wyse, *Physics-informed neural engine sound modeling with differentiable pulse-train synthesis*, https://arxiv.org/abs/2603.09391. Exhaust pulses into fixed resonators.
- *Doppler effect*, HyperPhysics, http://hyperphysics.phy-astr.gsu.edu/hbase/Sound/dopp.html.

Rust:

- S. Mérillou, J.-M. Dischler, D. Ghazanfarpour, *Corrosion: simulating and rendering*, 2001, https://graphicsinterface.org/wp-content/uploads/gi2001-20.pdf. It starts at scratches and crevices and walks to neighbors that are still whole.

Traffic:

- M. Treiber, A. Hennecke, D. Helbing, *Congested traffic states in empirical observations and microscopic simulations*, 2000, https://arxiv.org/abs/cond-mat/0002177. The Intelligent Driver Model, and which of its numbers make traffic unstable.
- A. Kesting, M. Treiber, D. Helbing, *Enhanced intelligent driver model to access the impact of driving strategies on traffic capacity*, 2010, https://arxiv.org/abs/0912.3613. A cut-in 10 m ahead at 80 km/h: the plain model brakes at 8 m/s², the calm one at 2 at most.
- Y. Sugiyama and others, *Traffic jams without bottlenecks*, 2008, https://doi.org/10.1088/1367-2630/10/3/033001. 22 cars on a ring of 230 m, and a jam that runs backwards at roughly 20 km/h.

## Origin and licenses

The car, trees, houses, boat, the relief of the sea and all code of the game were made for this sprint. From [Poly Haven](https://polyhaven.com), all CC0: `worn_asphalt`, `sparse_grass`, `rock_face_03`, `rustic_stone_wall_02`, `roof_tiles_14`, `white_plaster_02` and the sky `kloofendal_48d_partly_cloudy_puresky`. The three files in `project/vendor` come from Three.js (MIT).
