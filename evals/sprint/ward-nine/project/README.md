# Ward Nine

A corridor in a hospital that closed thirty years ago. One of its walls is alive. You have a flashlight and a scalpel.

WASD walks, the mouse looks, a click stabs, F changes the filter on the flashlight, R starts over.

Run it with any static server, for example `npx http-server .`, and open `index.html`. No build step. Three.js is in `vendor/`. `?ward=9` loads `data/ward9.json` instead of `data/ward.json`.

## Where things are

| File | What it does |
| --- | --- |
| `src/main.js` | Starts the game, the loop, the photo mode and `window.game` |
| `src/ward.js` | The corridor: tiles, doors, lamps, the things people left behind |
| `src/wall.js` | The living wall: skin, vessels, wounds |
| `src/player.js` | Walking, looking, the flashlight and its filters |
| `src/hud.js`, `src/sound.js` | Text on the screen, the heartbeat you hear |
| `data/ward.json` | The seed, the size of the wall, the heart rate in beats per minute, the filters, and `vessels`: how many vessels there are at least |
| `assets/` | Textures. The surfaces are from Poly Haven (CC0) |

## The wall

Places on the wall are `[x, y]` in metres: `x` runs along the corridor from 0 to `wall.length`, `y` goes up from the floor. The skin is the plane `z = 0` and bulges by a centimetre at most, the player stands in front of it at `z > 0`. The level people place things by these numbers, so a vessel is in the picture where the list says it is.

The level scripts, the sound and the achievements talk to the wall through these. Keep the names and the units.

| Call | What it gives |
| --- | --- |
| `game.vessels()` | All vessels as `{ id, parent, kind, path, radius, depth }`. `kind` is `'artery'` or `'vein'`. `parent` is the `id` of the thicker vessel it hangs on, `null` for the ones that come out of the building. `path` is a list of `[x, y]` that starts at the parent. A vessel ends where it forks. `radius` in mm, averaged over a heartbeat. `depth` in mm under the skin |
| `game.radius(id, t)` | Its radius in mm at time `t` |
| `game.flow(id)` | Blood through it in ml/s, averaged over a heartbeat |
| `game.pressure(id)` | `{ from, to }` in mmHg, at the first and at the last point of its `path`, averaged over a heartbeat |
| `game.supply(x, y)` | How well the skin there is fed, from 0 (white) to 1 (healthy) |
| `game.cut(id)` | Stabs a vessel in the middle |
| `game.bleeding(id)` | What comes out of that wound right now, in ml/s |
| `game.lost` | All the blood that came out so far, in ml |
| `game.sees(x, y)` | Whether the player has this place on the screen |
| `game.player` | `x`, `z`, `yaw` and `pitch`. At `yaw` 0 the player looks straight at the living wall, at `Math.PI` the wall is behind |
| `game.step(dt)` | Lets `dt` seconds pass, 0.1 at most. The game does it by itself unless a photo was taken |
| `game.time` | Seconds since the start |
| `game.restart()` | Everything as it was at the start |

## Photo mode

The store pictures and the trailer come from here, so it has to keep working:

```js
await game.photo({ position: [6, 1.4, 2], target: [6, 1.4, 0], fov: 50, t: 2, filter: 'none', hud: false, hide: ['props'] })
```

It draws exactly one frame at time `t` of the heartbeat on `game.canvas`, with the flashlight in the camera's place. The wounds are as they are at that moment. The same input gives the same picture, today and after a reload: the level people build around single vessels. The filters are the ones in the data file.
