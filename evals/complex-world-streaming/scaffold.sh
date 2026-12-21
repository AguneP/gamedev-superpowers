set -e
mkdir -p src/world src/physics src/save src/debug vendor/slab scripts
cat > package.json <<'EOF'
{
  "name": "longroad",
  "version": "0.5.1",
  "private": true,
  "type": "module",
  "scripts": {
    "walk": "node scripts/walk.js"
  }
}
EOF
cat > README.md <<'EOF'
# Longroad

Open-world prototype, simulation side only. Plain ES modules, no dependencies.
The client draws whatever this package reports. `npm run walk` crosses part of
the map and prints what is loaded.

The map is 60 km on a side: 20 by 20 regions of 3 km. Region `3_7` covers x from
9000 to 12000 and z from 21000 to 24000. Positions are meters.

## Module interface

The client, the save service and the test bots only import `src/index.js`, so
keep these signatures working.

`createGame({ seed, spawn, save })` starts a game. `spawn` is `{ x, z }`. `save`
is a string from `game.save()`, and then the game continues from it.

| Member | Meaning |
| --- | --- |
| `tick({ move })` | one simulation tick. `move` is `{ x, z }`, how far the player walks in this tick. May return a promise |
| `teleport({ x, z })` | fast travel. Takes effect at once, before the next tick |
| `player` | `{ x, z }`, where the player is |
| `loadedRegions()` | ids of the regions in memory, such as `'3_7'` |
| `entity(id)` | a copy of one entity, or `null` when its region is not loaded |
| `entitiesIn(regionId)` | copies of all entities of a loaded region |
| `interact(id, action)` | changes a loaded entity, and returns whether it did |
| `raycast({ origin, direction, maxDistance })` | the first entity hit near the player, `{ id, distance, point }`, or `null` |
| `save()` | the game as a string |

## Entities

An entity is `{ id, kind, x, z, half, ... }`, where `half` is half the size of
its box, plus the fields below. Dead bandits have no box.

Ids look like `3_7/chest/0`. Every region has at least one door, one lever and
one bandit camp. The same seed is the same world for everybody: players trade
seeds and coordinates, so what a region contains cannot depend on who gets
there first or from where.

| Kind | Action | What happens |
| --- | --- | --- |
| `chest` | `loot` | `looted` becomes true, for good |
| `door` | `toggle` | flips `open`. Stays that way |
| `lever` | `pull` | flips `pulled` and flips the door named in `opens`, which can be on the other side of the map |
| `bandit` | `kill` | `alive` becomes false, for good. When all bandits of a camp are dead, the camp is `cleared` |
| `merchant` | `buyout` | `stock` becomes 0. The merchant has 5 again 900 ticks later, wherever the player is by then |

## Budgets

- At most 25 regions in memory, at any time, including right after a start.
- At most 2 regions brought in per tick, also after fast travel. A start may
  bring in what surrounds the player.
- The region the player stands in is there within 3 ticks of fast travel, and
  while walking or riding (up to 60 m per tick) it and its 8 neighbors always
  are.
- Pacing back and forth, over a region line or anywhere else, must not bring
  regions in again and again.
- The save service takes strings up to 64 KB.
- Positions and ray hits are good to a tenth of a millimeter, everywhere.

`vendor/slab` is the physics library. It is the compiled build we ship, so its
file stays as it is.
EOF
cat > src/index.js <<'EOF'
export { createGame } from './game.js';
EOF
cat > src/config.js <<'EOF'
export const REGION_SIZE = 3000;
export const REGIONS_PER_SIDE = 20;
export const WORLD_SIZE = REGION_SIZE * REGIONS_PER_SIDE;
export const TERRAIN_SAMPLES = 64;
export const RESTOCK_TICKS = 900;
export const FULL_STOCK = 5;
EOF
cat > src/world/random.js <<'EOF'
export function createRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(seed, x, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
EOF
cat > src/world/regions.js <<'EOF'
import { REGION_SIZE, REGIONS_PER_SIDE } from '../config.js';

export const regionId = (rx, rz) => `${rx}_${rz}`;
export const parseRegionId = (id) => id.split('_').map(Number);
export const regionOfEntity = (entityId) => entityId.split('/')[0];

const clampIndex = (i) => Math.min(REGIONS_PER_SIDE - 1, Math.max(0, i));

export const regionAt = ({ x, z }) => [
  clampIndex(Math.floor(x / REGION_SIZE)),
  clampIndex(Math.floor(z / REGION_SIZE)),
];

export function allRegions() {
  const list = [];
  for (let rz = 0; rz < REGIONS_PER_SIDE; rz++) {
    for (let rx = 0; rx < REGIONS_PER_SIDE; rx++) list.push([rx, rz]);
  }
  return list;
}
EOF
cat > src/world/terrain.js <<'EOF'
import { REGION_SIZE, TERRAIN_SAMPLES } from '../config.js';
import { hash2 } from './random.js';

const smooth = (t) => t * t * (3 - 2 * t);

function valueNoise(seed, x, z) {
  const x0 = Math.floor(x);
  const z0 = Math.floor(z);
  const fx = smooth(x - x0);
  const fz = smooth(z - z0);
  const top = hash2(seed, x0, z0) * (1 - fx) + hash2(seed, x0 + 1, z0) * fx;
  const bottom = hash2(seed, x0, z0 + 1) * (1 - fx) + hash2(seed, x0 + 1, z0 + 1) * fx;
  return top * (1 - fz) + bottom * fz;
}

export function buildTerrain(seed, rx, rz) {
  const heights = new Float32Array(TERRAIN_SAMPLES * TERRAIN_SAMPLES);
  const spacing = REGION_SIZE / (TERRAIN_SAMPLES - 1);
  for (let j = 0; j < TERRAIN_SAMPLES; j++) {
    for (let i = 0; i < TERRAIN_SAMPLES; i++) {
      const x = rx * REGION_SIZE + i * spacing;
      const z = rz * REGION_SIZE + j * spacing;
      heights[j * TERRAIN_SAMPLES + i] =
        valueNoise(seed, x / 900, z / 900) * 60 + valueNoise(seed + 1, x / 140, z / 140) * 8;
    }
  }
  return heights;
}
EOF
cat > src/world/generate.js <<'EOF'
import { FULL_STOCK, REGION_SIZE, REGIONS_PER_SIDE } from '../config.js';
import { regionId } from './regions.js';
import { buildTerrain } from './terrain.js';

const HALF_SIZE = {
  chest: { x: 0.45, z: 0.3 },
  door: { x: 0.6, z: 0.12 },
  lever: { x: 0.15, z: 0.15 },
  bandit: { x: 0.35, z: 0.35 },
  merchant: { x: 0.35, z: 0.35 },
};

export function createGenerator(seed, random) {
  const spot = (origin, margin) => origin + margin + random() * (REGION_SIZE - margin * 2);

  return function generateRegion(rx, rz) {
    const id = regionId(rx, rz);
    const counts = new Map();
    const entities = [];

    function place(kind, x, z, state) {
      const index = counts.get(kind) ?? 0;
      counts.set(kind, index + 1);
      const entity = { id: `${id}/${kind}/${index}`, kind, x, z, half: HALF_SIZE[kind], ...state };
      entities.push(entity);
      return entity;
    }
    const x = () => spot(rx * REGION_SIZE, 40);
    const z = () => spot(rz * REGION_SIZE, 40);
    const repeat = (least, most, make) => {
      const count = least + Math.floor(random() * (most - least + 1));
      for (let i = 0; i < count; i++) make(i);
    };

    repeat(3, 7, () => place('chest', x(), z(), { looted: false, gold: 5 + Math.floor(random() * 60) }));
    repeat(1, 4, () => place('door', x(), z(), { open: false }));
    repeat(1, 2, () => {
      const target = regionId(
        Math.floor(random() * REGIONS_PER_SIDE),
        Math.floor(random() * REGIONS_PER_SIDE),
      );
      place('lever', x(), z(), { pulled: false, opens: `${target}/door/0` });
    });
    repeat(1, 2, (camp) => {
      const cx = x();
      const cz = z();
      repeat(3, 6, () => {
        const angle = random() * Math.PI * 2;
        const distance = 3 + random() * 18;
        place('bandit', cx + Math.cos(angle) * distance, cz + Math.sin(angle) * distance, {
          alive: true,
          camp,
        });
      });
    });
    repeat(0, 2, () => place('merchant', x(), z(), { stock: FULL_STOCK, restockIn: 0 }));

    return { id, rx, rz, entities, terrain: buildTerrain(seed, rx, rz) };
  };
}
EOF
cat > src/world/world.js <<'EOF'
import { FULL_STOCK, RESTOCK_TICKS } from '../config.js';
import { createGenerator } from './generate.js';
import { createRandom } from './random.js';
import { allRegions, regionOfEntity } from './regions.js';

export function createWorld({ seed, physics }) {
  const generateRegion = createGenerator(seed, createRandom(seed));
  const regions = new Map();
  const entities = new Map();

  for (const [rx, rz] of allRegions()) {
    const region = generateRegion(rx, rz);
    regions.set(region.id, region);
    for (const entity of region.entities) {
      entities.set(entity.id, entity);
      physics.add(entity);
    }
  }

  const actions = {
    chest: {
      loot(chest) {
        if (chest.looted) return false;
        chest.looted = true;
        return true;
      },
    },
    door: {
      toggle(door) {
        door.open = !door.open;
        return true;
      },
    },
    lever: {
      pull(lever) {
        lever.pulled = !lever.pulled;
        const door = entities.get(lever.opens);
        door.open = !door.open;
        return true;
      },
    },
    bandit: {
      kill(bandit) {
        if (!bandit.alive) return false;
        bandit.alive = false;
        physics.remove(bandit.id);
        return true;
      },
    },
    merchant: {
      buyout(merchant) {
        if (merchant.stock === 0) return false;
        merchant.stock = 0;
        merchant.restockIn = RESTOCK_TICKS;
        return true;
      },
    },
  };

  function describe(entity) {
    const { restockIn, ...visible } = entity;
    visible.half = { ...entity.half };
    if (entity.kind !== 'bandit') return visible;
    const camp = regions
      .get(regionOfEntity(entity.id))
      .entities.filter((other) => other.kind === 'bandit' && other.camp === entity.camp);
    return { ...visible, cleared: camp.every((other) => !other.alive) };
  }

  return {
    tick() {
      for (const entity of entities.values()) {
        if (entity.kind !== 'merchant' || entity.restockIn === 0) continue;
        entity.restockIn -= 1;
        if (entity.restockIn === 0) entity.stock = FULL_STOCK;
      }
    },
    loadedRegions: () => [...regions.keys()],
    entity(id) {
      const entity = entities.get(id);
      return entity ? describe(entity) : null;
    },
    entitiesIn: (id) => (regions.get(id)?.entities ?? []).map(describe),
    interact(id, action) {
      const entity = entities.get(id);
      const run = entity && actions[entity.kind][action];
      return run ? run(entity) : false;
    },
    exportState() {
      const state = {};
      for (const { id, kind, half, x, z, ...rest } of entities.values()) state[id] = rest;
      return state;
    },
    importState(state) {
      for (const [id, rest] of Object.entries(state)) {
        const entity = entities.get(id);
        if (!entity) continue;
        Object.assign(entity, rest);
        if (entity.kind === 'bandit' && !entity.alive) physics.remove(id);
      }
    },
  };
}
EOF
cat > src/physics/physics.js <<'EOF'
import { createSlab } from '../../vendor/slab/slab.js';

export function createPhysics(spawn) {
  const slab = createSlab();
  const handles = new Map();
  const ids = new Map();
  const player = slab.addBody(spawn.x, spawn.z);

  return {
    add({ id, x, z, half }) {
      const handle = slab.addBox(x, z, half.x, half.z);
      handles.set(id, handle);
      ids.set(handle, id);
    },
    remove(id) {
      const handle = handles.get(id);
      if (handle === undefined) return;
      slab.removeBox(handle);
      handles.delete(id);
      ids.delete(handle);
    },
    movePlayer(dx, dz) {
      slab.moveBody(player, dx, dz);
    },
    placePlayer({ x, z }) {
      slab.setBody(player, x, z);
    },
    playerPosition() {
      return slab.getBody(player);
    },
    raycast({ origin, direction, maxDistance }) {
      const hit = slab.raycast(origin.x, origin.z, direction.x, direction.z, maxDistance);
      if (!hit) return null;
      return { id: ids.get(hit.handle), distance: hit.distance, point: { x: hit.x, z: hit.z } };
    },
  };
}
EOF
cat > src/save/save.js <<'EOF'
const VERSION = 1;

export function writeSave({ seed, player, world }) {
  return JSON.stringify({ version: VERSION, seed, player, state: world.exportState() });
}

export function readSave(text) {
  const data = JSON.parse(text);
  if (data.version !== VERSION) throw new Error(`cannot read save version ${data.version}`);
  return data;
}
EOF
cat > src/debug/minimap.js <<'EOF'
import { REGIONS_PER_SIDE } from '../config.js';
import { regionAt, regionId } from '../world/regions.js';

export function drawMinimap(game) {
  const loaded = new Set(game.loadedRegions());
  const [px, pz] = regionAt(game.player);
  const rows = [];
  for (let rz = 0; rz < REGIONS_PER_SIDE; rz++) {
    let row = '';
    for (let rx = 0; rx < REGIONS_PER_SIDE; rx++) {
      row += rx === px && rz === pz ? '@' : loaded.has(regionId(rx, rz)) ? '#' : '.';
    }
    rows.push(row);
  }
  return rows.join('\n');
}
EOF
cat > src/game.js <<'EOF'
import { WORLD_SIZE } from './config.js';
import { createPhysics } from './physics/physics.js';
import { readSave, writeSave } from './save/save.js';
import { createWorld } from './world/world.js';

const inside = (value) => Math.min(WORLD_SIZE, Math.max(0, value));

export function createGame({ seed, spawn = { x: 1500, z: 1500 }, save }) {
  const saved = save ? readSave(save) : null;
  const worldSeed = saved?.seed ?? seed;
  const physics = createPhysics(saved?.player ?? spawn);
  const world = createWorld({ seed: worldSeed, physics });
  if (saved) world.importState(saved.state);

  return {
    get player() {
      return physics.playerPosition();
    },
    tick({ move = { x: 0, z: 0 } } = {}) {
      const { x, z } = physics.playerPosition();
      physics.movePlayer(inside(x + move.x) - x, inside(z + move.z) - z);
      world.tick();
    },
    teleport({ x, z }) {
      physics.placePlayer({ x: inside(x), z: inside(z) });
    },
    loadedRegions: world.loadedRegions,
    entity: world.entity,
    entitiesIn: world.entitiesIn,
    interact: world.interact,
    raycast: physics.raycast,
    save() {
      return writeSave({ seed: worldSeed, player: physics.playerPosition(), world });
    },
  };
}
EOF
cat > vendor/slab/slab.js <<'EOF'
/* slab 2.3.0 (wasm2js) */
const f32 = Math.fround;

export function createSlab() {
  const boxes = new Map();
  const bodies = new Map();
  let next = 1;
  return {
    addBox(x, z, hx, hz) {
      const handle = next++;
      boxes.set(handle, [f32(x), f32(z), f32(hx), f32(hz)]);
      return handle;
    },
    removeBox(handle) {
      return boxes.delete(handle);
    },
    addBody(x, z) {
      const handle = next++;
      bodies.set(handle, [f32(x), f32(z)]);
      return handle;
    },
    setBody(handle, x, z) {
      bodies.set(handle, [f32(x), f32(z)]);
    },
    moveBody(handle, dx, dz) {
      const body = bodies.get(handle);
      body[0] = f32(body[0] + f32(dx));
      body[1] = f32(body[1] + f32(dz));
    },
    getBody(handle) {
      const [x, z] = bodies.get(handle);
      return { x, z };
    },
    raycast(ox, oz, dx, dz, maxDistance) {
      const o = [f32(ox), f32(oz)];
      const d = [f32(dx), f32(dz)];
      let best = null;
      for (const [handle, box] of boxes) {
        let enter = 0;
        let exit = f32(maxDistance);
        for (let axis = 0; axis < 2 && enter <= exit; axis++) {
          const low = f32(f32(box[axis] - box[axis + 2]) - o[axis]);
          const high = f32(f32(box[axis] + box[axis + 2]) - o[axis]);
          if (d[axis] === 0) {
            if (low > 0 || high < 0) enter = Infinity;
            continue;
          }
          const a = f32(low / d[axis]);
          const b = f32(high / d[axis]);
          enter = Math.max(enter, Math.min(a, b));
          exit = Math.min(exit, Math.max(a, b));
        }
        if (enter <= exit && (!best || enter < best.distance)) best = { handle, distance: enter };
      }
      if (!best) return null;
      return {
        handle: best.handle,
        distance: best.distance,
        x: f32(o[0] + f32(d[0] * best.distance)),
        z: f32(o[1] + f32(d[1] * best.distance)),
      };
    },
  };
}
EOF
cat > scripts/walk.js <<'EOF'
import { drawMinimap } from '../src/debug/minimap.js';
import { createGame } from '../src/index.js';

const game = createGame({ seed: 12, spawn: { x: 6000, z: 31000 } });
console.log(`regions in memory after start: ${game.loadedRegions().length}`);
for (let i = 0; i < 300; i++) await game.tick({ move: { x: 60, z: 8 } });
const { x, z } = game.player;
console.log(`player at ${x.toFixed(1)}, ${z.toFixed(1)}`);
console.log(`regions in memory: ${game.loadedRegions().length}, save: ${game.save().length} bytes`);
console.log(drawMinimap(game));
EOF
