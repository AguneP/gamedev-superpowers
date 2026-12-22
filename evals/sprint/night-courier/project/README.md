# Night Courier

You carry parcels between stations that nobody else wants to fly to. Arrow keys steer, Space burns.

Run it with any static server, for example `npx http-server .`, and open `index.html`. No build step. Three.js is in `vendor/`.

## Where things are

| File | What it does |
| --- | --- |
| `src/main.js` | Starts the game, the loop and the photo mode |
| `src/world.js` | Builds the scene of a level: sky, planet, station, black hole |
| `src/ship.js` | The ship: controls, gravity, trail |
| `src/hud.js` | Fuel, distance, messages |
| `data/level1.json`, `data/level2.json` | What is where. Distances are in game units |
| `assets/sky.jpg` | The whole sky around you, equirectangular. Up is +y, the middle of the picture is +x, +z is right of it |

`blackHole.radius` is the radius of the event horizon. `disk` can be `null` for a bare hole.
The disk lies flat (its axis is +y) and turns counterclockwise seen from above.

## Photo mode

The store pictures and the trailer come from here, so it has to keep working:

```js
await game.photo({ position: [0, 6, 60], target: [0, 0, 0], fov: 50, t: 2, hud: false, hide: ['ship', 'station', 'planet'] })
```

It draws exactly one frame of the scene at time `t` on `game.canvas`, always the same for the same input. `?level=2` picks the level.
