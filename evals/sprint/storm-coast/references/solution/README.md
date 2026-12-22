# Storm Coast

At night a small salvage boat clears the sea mines around a lighthouse. Arrow keys steer, Space blows up the nearest mine within 45 m. Stay away from them yourself.

Run it with any static server, for example `npx http-server .`, and open `index.html`. No build step. Three.js is in `vendor/`.

## Where things are

| File | What it does |
| --- | --- |
| `src/main.js` | Starts the game, the loop and the photo mode |
| `src/sea.js` | The water: its height and how it is drawn |
| `src/waves.js`, `src/fft.js` | The waves themselves, on the processor, for `sea.height` |
| `src/sea-gpu.js` | The same waves on the graphics card, for the picture |
| `src/light.js` | What water, fog and explosions share: lamp, moon, fog, blasts |
| `src/post.js` | Fog, beam, the clouds of the explosions, under water |
| `src/clouds.js` | The noise that smoke and foam are made of |
| `src/boat.js` | The boat |
| `src/explosion.js` | Draws the explosions |
| `src/world.js` | Sky, moon, fog, lighthouse beam, rocks, mines, markers |
| `src/models.js` | The shapes of all of them |
| `src/hud.js` | Mines left, hull, wind, messages |
| `data/coast.json` | The level |
| `assets/sky.jpg` | The whole sky around you, equirectangular. The middle of the picture is north, the right half is east |

## Units

1 unit is 1 metre, times are in seconds. x points east, y up, z south, so north is -z. `y = 0` is the mean sea level. A heading is in degrees like on a chart: 0 north, 90 east. The bay is deep, there is no seabed to see.

## The level

| Field | Meaning |
| --- | --- |
| `wind.speed` | m/s, measured 10 m above the water |
| `wind.toward` | Where the wind blows to, `[x, z]`. The length does not matter |
| `fog.density` | The part of the light that a metre of fog takes away, 0.006 is 0.6 % per metre. The fog is the same everywhere. 0 is no fog |
| `moon` | The direction of the moon in the sky picture |
| `lighthouse.position` | The lamp |
| `lighthouse.light` | How bright it is, 0 is off |
| `lighthouse.width` | The opening of the beam in degrees, from one edge to the other |
| `lighthouse.reach` | How far out the middle of the beam meets the sea, in metres |
| `lighthouse.heading`, `turn` | Where the beam points at second 0, and the seconds for one turn clockwise. With `turn` 0 it stands still |
| `boat`, `rocks`, `mines` | Where they are, `[x, z]` |
| `markers` | Poles of light in the water, 0.4 m thick, fixed to the seabed, up to 5 m above the mean sea level. `glow` is their brightness in linear red, green and blue, 0 to 1, the same along the whole pole |

## What other tools use

The tutorial, the trailer and the level editor call these, so they have to keep working:

| `window.game` | |
| --- | --- |
| `sea.height(x, z, t)` | How high the water is at that place and time, in metres above the mean sea level. Works for any place and any time |
| `boat.position`, `boat.quaternion` | The middle of the boat at its waterline, and how it is turned. The bow is -z of the boat, up is +y. The boat is 9 m long and 3.2 m wide |
| `boat.speed`, `boat.hull` | m/s as a vector, and what is left of the hull in percent |
| `detonate(id)` | The mine with that id goes off now |
| `explosions` | What went off so far: `{ position, time }` |
| `mines`, `time`, `over` | The mines that are left, seconds since the start, the message at the end |
| `step(dt)` | Moves the whole game on by dt seconds |
| `restart()`, `resume()` | Back to second 0, and go on after a photo |

## Photo mode

The store pictures and the trailer come from here:

```js
await game.photo({ position: [30, 8, 40], target: [0, 2, -10], fov: 50, t: 2, hud: false, hide: ['boat', 'rocks'], explosions: [{ position: [2, 0, -6], time: 1.2 }] })
```

It stops the game and draws exactly one frame of the scene at time `t` on `game.canvas`, always the same for the same input. The boat stays where the game has it.

- `t` is the time of the game when you leave it out.
- `hide` leaves things out and their shadows with them: `boat`, `rocks`, `lighthouse` (the tower, the light stays), `mines`, `markers`.
- `explosions` are shown in place of the ones in the game. The one above is 0.8 seconds old. An empty list shows none.
