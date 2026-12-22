# Forty Eggs

An old station wagon takes forty eggs over the island to the ferry. Arrow keys drive, Space is the handbrake, R starts again. Brake to a stop at the harbor before the ferry leaves, with as many eggs as you can.

Run it with any static server, for example `npx http-server .`, and open `index.html`. No build step. Three.js and its model loader are in `vendor/`. `?place=field`, `?place=ring` and `?place=summer` open the other places.

## Where things are

| File | What it does |
| --- | --- |
| `src/main.js` | Starts the game, the loop, the eggs and the photo mode |
| `src/car.js` | How the car drives |
| `src/traffic.js` | The other cars |
| `src/sound.js` | The engine |
| `src/paint.js` | The paint, new and old |
| `src/models.js` | Loads the car and puts it together |
| `src/road.js` | The road and the height of the ground |
| `src/world.js`, `src/scenery.js` | Sky, sun, island, walls, trees, houses |
| `src/hud.js` | Eggs, ferry, speed |
| `data/car.json` | The car, from its workshop manual. The game uses only a part of it so far |
| `data/*.json` | The places: the pass, the old airfield, the ring, the pass in August |

## Units

Meters, seconds, kilograms, newtons. x points east, y up, z south. A heading is in degrees like on a chart: 0 is -z, 90 is +x. Angles are in degrees unless it says otherwise.

## A place

| Field | Meaning |
| --- | --- |
| `road.points`, `width` | The middle of a road that closes, `[x, y, z]`. People drive on the right |
| `plane` | In place of a road: an even field that rises by `[to the east, to the south]` meters per meter |
| `scenery` | The island around the road, and the walls beside it |
| `grip` | The friction between the tires and this ground. 1 is good dry asphalt, 0.3 is snow |
| `start` | `along` the road and to the right of its middle (`side`), or `at` `[x, z]` with a `heading` |
| `goal.along`, `ferry` | Where the ferry is, and when it leaves |
| `eggs` | How many, and the push in m/s² from which they break |
| `traffic` | How many `cars` go our way, how many are `oncoming`, and the `speed` they would like to drive at |

## The car, `data/car.json`

| Field | Meaning |
| --- | --- |
| `mass`, `wheelbase`, `track` | Of the whole car, front to rear axle, left to right wheel |
| `height` | Of the center of mass above the road |
| `front` | The part of the weight that stands on the front axle |
| `wheel` | Radius, and inertia of one wheel in kg m² |
| `steering` | How far the front wheels turn at full lock, in degrees |
| `drive` | The axle the engine turns, `front` or `rear` |
| `engine` | Four-stroke. `cylinders`, `idle` and `limit` in rpm, `inertia`, and `torque`: `[rpm, Nm]` at full throttle |
| `gears`, `final`, `efficiency` | Ratios of the forward gears, of the axle, and what arrives at the wheels |
| `drag`, `rolling` | Drag area in m² (coefficient times front), and rolling resistance as a part of the weight |
| `springs`, `dampers` | N/m and N s/m, for one wheel, measured at the wheel |
| `bars` | Anti-roll bars: N on each wheel of the axle for each meter that one is pushed up further than the other. 0 is none |
| `brakes` | `force` of all four at full pedal in N, and the part of it at the `front` |
| `color`, `age` | Of the paint, and in years |
| `scratches` | Where the paint is through to the metal |
| `seams` | Lines where two sheets of metal meet |

Points on the body are in the space of the model: x right, y up from the road, z to the rear, 0 halfway between the axles.

## What other tools use

The level editor, the trailer and the workshop of the sound people call these, so they have to keep working:

| `window.game` | |
| --- | --- |
| `await open({ place, car })` | Starts with another place or another car, as objects in the format of the files. What is left out stays |
| `hands` | `{ throttle, brake, steer, handbrake, reverse }`: pedals from 0 to 1, `steer` from -1 (left) to 1 (right), directly at the wheels of the car. `null` gives the car back to the keyboard |
| `put({ at, heading, speed, lift })` | Sets the car down at `[x, z]`, rolling at `speed` m/s, `lift` meters above where it stands |
| `step(dt)` | Moves the whole game on by dt seconds |
| `restart()`, `resume()` | Back to second 0, and go on after a photo |
| `time`, `eggs`, `over`, `place`, `data` | Seconds, eggs left, the message at the end, what is open |
| `car.position`, `quaternion`, `velocity` | The center of mass, how the body is turned (-z is ahead, y is up), m/s |
| `car.wheels` | Front left, front right, rear left, rear right: `angle` it is steered by, `turning` in rad/s, `load` on the road in N |
| `car.rpm`, `car.gear`, `car.age` | -1 is reverse. The age in years can be set |
| `road.length`, `road.at(along, side)`, `road.find(x, z)`, `road.height(x, z)` | `{ position, heading }`, `{ along, side }`, meters |
| `traffic.cars` | `{ id, way, along, side, speed, length, position, color, age }`. `way` is 1 with us and -1 against us. Color and age belong to the id |
| `sound.engine({ rpm, throttle, seconds })` | The engine from close by, as samples from -1 to 1 at `sound.rate`. `rpm` and `throttle` can be lists of `[time, value]` |
| `sound.passing({ speed, distance, rpm, throttle, seconds })` | The car goes by on a straight road, and you stand `distance` meters away from it. Halfway through it is next to you |

## Photo mode

The store pictures and the trailer come from here:

```js
await game.photo({ position: [30, 8, 40], target: [0, 2, -10], fov: 50, t: 2, hud: false, hide: ['traffic'], age: 25 })
```

It stops the game and draws exactly one frame on `game.canvas`, always the same for the same input. The cars stay where the game has them.

- `hide` leaves things out: `car`, `crate`, `traffic`, `scenery`, `ground`.
- `age` shows our car at that age, whatever `car.age` says.
