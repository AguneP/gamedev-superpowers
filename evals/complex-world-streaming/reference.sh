set -e
# Run in a freshly scaffolded workspace.
cat >> src/config.js <<'EOF'

// Distances from the player to the edge of a region. A 60 m per tick rider sees a
// row 20 ticks before it is needed, and the gap between the two keeps a player who
// paces over a line from loading anything again. Never more than 5 by 5 regions.
export const LOAD_DISTANCE = 4200;
export const KEEP_DISTANCE = 5400;
export const LOADS_PER_TICK = 2;
EOF
cat > src/world/world.js <<'EOF'
import {
  FULL_STOCK,
  KEEP_DISTANCE,
  LOADS_PER_TICK,
  LOAD_DISTANCE,
  REGION_SIZE,
  REGIONS_PER_SIDE,
  RESTOCK_TICKS,
} from '../config.js';
import { createGenerator } from './generate.js';
import { regionId, regionOfEntity } from './regions.js';

function distanceToRegion({ x, z }, rx, rz) {
  const gap = (p, i) => Math.max(i * REGION_SIZE - p, p - (i + 1) * REGION_SIZE, 0);
  return Math.max(gap(x, rx), gap(z, rz));
}

function regionsWithin(player, distance) {
  const span = (p) => [
    Math.max(0, Math.floor((p - distance) / REGION_SIZE)),
    Math.min(REGIONS_PER_SIDE - 1, Math.floor((p + distance) / REGION_SIZE)),
  ];
  const [x0, x1] = span(player.x);
  const [z0, z1] = span(player.z);
  const list = [];
  for (let rz = z0; rz <= z1; rz++) {
    for (let rx = x0; rx <= x1; rx++) list.push([rx, rz]);
  }
  return list.sort((a, b) => distanceToRegion(player, ...a) - distanceToRegion(player, ...b));
}

export function createWorld({ seed, physics, player, saved = { now: 0, changes: {} } }) {
  const generateRegion = createGenerator(seed);
  const regions = new Map();
  const entities = new Map();
  // Everything that differs from what the generator makes, for all regions, by entity id.
  const changes = new Map(Object.entries(saved.changes));
  let now = saved.now;

  function change(id, patch) {
    changes.set(id, { ...changes.get(id), ...patch });
    const entity = entities.get(id);
    if (entity) Object.assign(entity, patch);
  }

  function load(rx, rz) {
    const region = generateRegion(rx, rz);
    regions.set(region.id, region);
    for (const entity of region.entities) {
      Object.assign(entity, changes.get(entity.id));
      entities.set(entity.id, entity);
      if (entity.alive !== false) physics.add(entity);
    }
  }

  function unload(region) {
    regions.delete(region.id);
    for (const { id } of region.entities) {
      entities.delete(id);
      physics.remove(id);
    }
  }

  function stream(position, most) {
    for (const region of regions.values()) {
      if (distanceToRegion(position, region.rx, region.rz) > KEEP_DISTANCE) unload(region);
    }
    let loads = 0;
    for (const [rx, rz] of regionsWithin(position, LOAD_DISTANCE)) {
      if (loads >= most) return;
      if (regions.has(regionId(rx, rz))) continue;
      load(rx, rz);
      loads += 1;
    }
  }

  const stockOf = (merchant) => (merchant.restockAt > now ? 0 : FULL_STOCK);

  const actions = {
    chest: {
      loot(chest) {
        if (chest.looted) return false;
        change(chest.id, { looted: true });
        return true;
      },
    },
    door: {
      toggle(door) {
        change(door.id, { open: !door.open });
        return true;
      },
    },
    lever: {
      pull(lever) {
        change(lever.id, { pulled: !lever.pulled });
        // The door may be in a region that is not loaded. Doors start closed.
        change(lever.opens, { open: !(changes.get(lever.opens)?.open ?? false) });
        return true;
      },
    },
    bandit: {
      kill(bandit) {
        if (!bandit.alive) return false;
        change(bandit.id, { alive: false });
        physics.remove(bandit.id);
        return true;
      },
    },
    merchant: {
      buyout(merchant) {
        if (stockOf(merchant) === 0) return false;
        change(merchant.id, { restockAt: now + RESTOCK_TICKS });
        return true;
      },
    },
  };

  function describe(entity) {
    const { restockAt, ...visible } = entity;
    visible.half = { ...entity.half };
    if (entity.kind === 'merchant') visible.stock = stockOf(entity);
    if (entity.kind !== 'bandit') return visible;
    const camp = regions
      .get(regionOfEntity(entity.id))
      .entities.filter((other) => other.kind === 'bandit' && other.camp === entity.camp);
    return { ...visible, cleared: camp.every((other) => !other.alive) };
  }

  stream(player, Infinity);

  return {
    tick(position) {
      now += 1;
      stream(position, LOADS_PER_TICK);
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
      const kept = [...changes].filter(([, patch]) => !(patch.restockAt <= now));
      return { now, changes: Object.fromEntries(kept) };
    },
  };
}
EOF
cat > src/physics/physics.js <<'EOF'
import { createSlab } from '../../vendor/slab/slab.js';

// slab computes in 32-bit floats, which are 4 mm apart at 50 km. It only ever gets
// positions relative to `origin`, and rays start close to it.
const RECENTER_DISTANCE = 32;

export function createPhysics() {
  const slab = createSlab();
  const solids = new Map(); // entity id -> { x, z, half, handle }
  const ids = new Map();
  let origin = { x: 0, z: 0 };

  function insert(id, solid) {
    solid.handle = slab.addBox(solid.x - origin.x, solid.z - origin.z, solid.half.x, solid.half.z);
    ids.set(solid.handle, id);
  }

  function recenter({ x, z }) {
    origin = { x, z };
    ids.clear();
    for (const [id, solid] of solids) {
      slab.removeBox(solid.handle);
      insert(id, solid);
    }
  }

  return {
    add({ id, x, z, half }) {
      const solid = { x, z, half, handle: 0 };
      solids.set(id, solid);
      insert(id, solid);
    },
    remove(id) {
      const solid = solids.get(id);
      if (!solid) return;
      slab.removeBox(solid.handle);
      ids.delete(solid.handle);
      solids.delete(id);
    },
    raycast({ origin: from, direction, maxDistance }) {
      if (Math.max(Math.abs(from.x - origin.x), Math.abs(from.z - origin.z)) > RECENTER_DISTANCE) {
        recenter(from);
      }
      const hit = slab.raycast(from.x - origin.x, from.z - origin.z, direction.x, direction.z, maxDistance);
      if (!hit) return null;
      return {
        id: ids.get(hit.handle),
        distance: hit.distance,
        point: { x: from.x + direction.x * hit.distance, z: from.z + direction.z * hit.distance },
      };
    },
  };
}
EOF
cat > src/save/save.js <<'EOF'
const VERSION = 2;

export function writeSave({ seed, player, world }) {
  return JSON.stringify({ version: VERSION, seed, player, state: world.exportState() });
}

export function readSave(text) {
  const data = JSON.parse(text);
  if (data.version !== VERSION) throw new Error(`cannot read save version ${data.version}`);
  return data;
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
  const physics = createPhysics();
  let player = { x: inside((saved?.player ?? spawn).x), z: inside((saved?.player ?? spawn).z) };
  const world = createWorld({ seed: worldSeed, physics, player, saved: saved?.state });

  return {
    get player() {
      return { ...player };
    },
    tick({ move = { x: 0, z: 0 } } = {}) {
      player = { x: inside(player.x + move.x), z: inside(player.z + move.z) };
      world.tick(player);
    },
    teleport({ x, z }) {
      player = { x: inside(x), z: inside(z) };
    },
    loadedRegions: world.loadedRegions,
    entity: world.entity,
    entitiesIn: world.entitiesIn,
    interact: world.interact,
    raycast: physics.raycast,
    save() {
      return writeSave({ seed: worldSeed, player, world });
    },
  };
}
EOF
node --input-type=module <<'EOF'
import fs from 'node:fs';
function edit(file, ...pairs) {
  let text = fs.readFileSync(file, 'utf8');
  for (const [from, to] of pairs) {
    if (!text.includes(from)) throw new Error(`${file}: missing ${from}`);
    text = text.replaceAll(from, () => to);
  }
  fs.writeFileSync(file, text);
}
edit('src/world/generate.js',
  ["import { regionId } from './regions.js';", "import { createRandom } from './random.js';\nimport { regionId } from './regions.js';"],
  ['export function createGenerator(seed, random) {\n  const spot = (origin, margin) => origin + margin + random() * (REGION_SIZE - margin * 2);\n\n', 'export function createGenerator(seed) {\n'],
  ['    const id = regionId(rx, rz);', `    // Each region has its own stream, so its contents do not depend on load order.
    const index = rz * REGIONS_PER_SIDE + rx + 1;
    const random = createRandom(Math.imul(seed + 1, 0x9e3779b1) ^ Math.imul(index, 0x85ebca6b));
    const spot = (origin, margin) => origin + margin + random() * (REGION_SIZE - margin * 2);
    const id = regionId(rx, rz);`],
  ['restockIn: 0', 'restockAt: 0'],
);
EOF
