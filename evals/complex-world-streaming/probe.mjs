// Usage: node probe.mjs [workspace]   (exit 0 = every check passed)
// Plays the public interface in the workspace README and keeps its own record of
// what the player changed. Counts regions per tick; never reads a clock.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const workspace = path.resolve(process.argv[2] ?? '.');
const NAME = 'complex-world-streaming';
const SIZE = 3000;
const SIDE = 20;
const MAX_REGIONS = 25;
const MAX_NEW_PER_TICK = 2;
const MAX_SAVE = 64 * 1024;
const PRECISION = 1e-4;
const RESTOCK = 900;
const SLAB_SHA256 = '643d057013b33b2d47c5b1ca864bc451e75aa766b4ab70a43461e6bb000c6c2a';

const checks = [];
const check = (group, name, pass, detail = '') => checks.push({ group, name, pass: Boolean(pass), detail: String(detail) });

function finish(error) {
  const failed = checks.filter((c) => !c.pass).map((c) => c.name);
  const passed = !error && failed.length === 0 && checks.length > 0;
  console.log(JSON.stringify({ probe: NAME, passed, ...(error && { error }), failed, checks }, null, 2));
  process.exit(passed ? 0 : 1);
}

async function guarded(label, run) {
  try {
    await run();
  } catch (error) {
    check('runtime', `${label}: runs without throwing`, false, error.stack ?? error);
  }
}

let createGame;
try {
  ({ createGame } = await import(pathToFileURL(path.join(workspace, 'src/index.js')).href));
  if (typeof createGame !== 'function') throw new Error('src/index.js does not export createGame');
} catch (error) {
  finish(`could not load the project: ${error.stack ?? error}`);
}

const idOf = ({ x, z }) => [x, z].map((c) => Math.min(SIDE - 1, Math.max(0, Math.floor(c / SIZE)))).join('_');
function around(id) {
  const [rx, rz] = id.split('_').map(Number);
  const list = [];
  for (let z = Math.max(0, rz - 1); z <= Math.min(SIDE - 1, rz + 1); z++) {
    for (let x = Math.max(0, rx - 1); x <= Math.min(SIDE - 1, rx + 1); x++) list.push(`${x}_${z}`);
  }
  return list;
}

// One game plus everything the budgets care about, sampled at every tick.
class Session {
  constructor(options, label) {
    this.label = label;
    this.game = createGame(options);
    this.loaded = new Set(this.game.loadedRegions());
    this.atStart = this.loaded.size;
    this.peak = this.loaded.size;
    this.mostNew = 0;
    this.totalNew = 0;
    this.holes = 0;
    this.late = 0;
    this.calm = 0;
    this.sinceJump = 0;
    this.ticks = 0;
  }
  async tick(x = 0, z = 0) {
    const before = this.loaded;
    await this.game.tick({ move: { x, z } });
    await new Promise((resolve) => setImmediate(resolve));
    this.loaded = new Set(this.game.loadedRegions());
    let fresh = 0;
    for (const id of this.loaded) if (!before.has(id)) fresh += 1;
    this.peak = Math.max(this.peak, this.loaded.size);
    this.mostNew = Math.max(this.mostNew, fresh);
    this.totalNew += fresh;
    this.ticks += 1;
    this.sinceJump += 1;
    const here = idOf(this.game.player);
    if (this.sinceJump >= 3 && !this.loaded.has(here)) this.late += 1;
    if (this.sinceJump > 14 && around(here).some((id) => !this.loaded.has(id))) this.holes += 1;
  }
  async wait(ticks) {
    for (let i = 0; i < ticks; i++) await this.tick();
  }
  async jump(x, z) {
    this.game.teleport({ x, z });
    this.sinceJump = 0;
    await this.wait(4);
  }
  async walkTo(x, z, pace, visit = () => {}) {
    for (;;) {
      const { x: px, z: pz } = this.game.player;
      const left = Math.hypot(x - px, z - pz);
      if (left < 1e-6) return;
      const step = Math.min(1, pace / left);
      await this.tick((x - px) * step, (z - pz) * step);
      if (++this.steps > 20000) throw new Error('the player does not arrive');
      await visit();
      if (left <= pace) return;
    }
  }
  steps = 0;
}

const LAYOUT = { chest: ['gold'], door: [], lever: ['opens'], bandit: ['camp'], merchant: [] };
const FRESH = { chest: { looted: false }, door: { open: false }, lever: { pulled: false }, bandit: { alive: true }, merchant: { stock: 5 } };
const layoutOf = (list) =>
  JSON.stringify(list.map((e) => [e.id, e.kind, e.x, e.z, e.half.x, e.half.z, ...LAYOUT[e.kind].map((k) => e[k])]).sort((a, b) => (a[0] < b[0] ? -1 : 1)));

// The probe's own record of what was changed and what each region contained.
class Ledger {
  changed = new Map();
  layouts = new Map();
  problems = [];
  compared = 0;
  expected(entity) {
    return { ...FRESH[entity.kind], ...this.changed.get(entity.id) };
  }
  act(game, entity, action) {
    if (!game.interact(entity.id, action)) this.problems.push(`${action} ${entity.id} was refused`);
    const now = this.expected(entity);
    const patch = {
      loot: { looted: true },
      toggle: { open: !now.open },
      pull: { pulled: !now.pulled },
      kill: { alive: false },
    }[action];
    this.changed.set(entity.id, { ...this.changed.get(entity.id), ...patch });
    if (action === 'pull') {
      const door = this.changed.get(entity.opens)?.open ?? false;
      this.changed.set(entity.opens, { open: !door });
    }
  }
  inspect(game, region) {
    const list = game.entitiesIn(region);
    const layout = layoutOf(list);
    if (list.length === 0) this.problems.push(`${region} is empty`);
    if (this.layouts.has(region) && this.layouts.get(region) !== layout) this.moved = (this.moved ?? 0) + 1;
    this.layouts.set(region, layout);
    for (const entity of list) {
      this.compared += 1;
      const want = this.expected(entity);
      for (const [key, value] of Object.entries(want)) {
        if (entity.kind !== 'merchant' && entity[key] !== value) this.problems.push(`${entity.id} has ${key} ${entity[key]}, should be ${value}`);
      }
      if (entity.kind !== 'bandit') continue;
      const cleared = list.filter((o) => o.kind === 'bandit' && o.camp === entity.camp).every((o) => this.expected(o).alive === false);
      if (entity.cleared !== cleared) this.problems.push(`camp of ${entity.id} has cleared ${entity.cleared}`);
    }
    return list;
  }
}

function budgets(session) {
  const { label } = session;
  check('residency', `${label}: at most ${MAX_REGIONS} regions in memory at start`, session.atStart <= MAX_REGIONS, `${session.atStart} regions`);
  check('residency', `${label}: at most ${MAX_REGIONS} regions in memory at any time`, session.peak <= MAX_REGIONS, `peak ${session.peak}`);
  check('load-budget', `${label}: at most ${MAX_NEW_PER_TICK} regions brought in per tick`, session.mostNew <= MAX_NEW_PER_TICK, `most in one tick ${session.mostNew}`);
  check('coverage', `${label}: the player always has ground and neighbors`, session.late === 0 && session.holes === 0, `${session.late} ticks without own region, ${session.holes} with a neighbor missing, of ${session.ticks}`);
}

const SEED = 4021;
const WEST = { x: 1500, z: 31500 };
const EAST = { x: 58400, z: 40700 };
const ledger = new Ledger();
let savedGame;

await guarded('round trip', async () => {
  const trip = new Session({ seed: SEED, spawn: WEST }, 'round trip');
  const { game } = trip;
  const visited = [];
  const change = (region) => {
    const list = ledger.inspect(game, region);
    const of = (kind) => list.filter((e) => e.kind === kind);
    const turn = visited.length;
    of('chest').filter((_, i) => i % 2 === 0).forEach((e) => ledger.act(game, e, 'loot'));
    of('door').slice(turn % 2).forEach((e) => ledger.act(game, e, 'toggle'));
    of('lever').forEach((e) => ledger.act(game, e, 'pull'));
    of('bandit').filter((e) => e.camp === 0 || turn % 3 === 0).forEach((e) => ledger.act(game, e, 'kill'));
    visited.push(region);
  };
  let here = null;
  const enter = () => {
    const now = idOf(game.player);
    if (now === here || !trip.loaded.has(now)) return;
    here = now;
    if (!visited.includes(now)) change(now);
  };
  await trip.wait(12);
  enter();
  await trip.walkTo(EAST.x, EAST.z, 60, enter);
  const dropped = visited.filter((id) => !trip.loaded.has(id)).length;
  const before = ledger.compared;
  here = null;
  const revisited = new Set();
  await trip.walkTo(WEST.x, WEST.z, 60, () => {
    const now = idOf(game.player);
    if (now !== here && trip.loaded.has(now)) {
      here = now;
      revisited.add(now);
      ledger.inspect(game, now);
    }
  });
  const { x, z } = game.player;
  budgets(trip);
  check('residency', 'round trip: regions left behind are let go', dropped >= visited.length - 5 && visited.length >= 18, `${dropped} of ${visited.length} visited regions dropped at the far end`);
  check('persistence', 'round trip: looted, opened, pulled, killed and cleared all stay that way', ledger.problems.length === 0 && ledger.compared - before > 200, `${ledger.problems.length} wrong of ${ledger.compared - before} compared on ${revisited.size} regions. ${ledger.problems.slice(0, 3).join('; ')}`);
  check('generation', 'round trip: regions come back with the same contents', !ledger.moved && revisited.size >= 18, `${ledger.moved ?? 0} of ${revisited.size} regions changed`);
  check('movement', 'round trip: the player ends where the steps lead', Math.hypot(x - WEST.x, z - WEST.z) < PRECISION, `off by ${Math.hypot(x - WEST.x, z - WEST.z)} m`);
  savedGame = game.save();
});

await guarded('save', async () => {
  check('save-size', 'save: fits the save service', typeof savedGame === 'string' && Buffer.byteLength(savedGame) <= MAX_SAVE, `${Buffer.byteLength(savedGame)} bytes, limit ${MAX_SAVE}`);
  // Loaded, saved untouched and loaded again: nothing may hang on the regions in memory.
  const again = createGame({ save: savedGame }).save();
  const session = new Session({ save: again }, 'continued game');
  const { x, z } = session.game.player;
  ledger.problems.length = 0;
  ledger.moved = 0;
  const start = ledger.compared;
  const targets = [...ledger.layouts.keys(), ...[...ledger.changed.keys()].map((id) => id.split('/')[0])];
  for (const region of new Set(targets)) {
    const [rx, rz] = region.split('_').map(Number);
    await session.jump((rx + 0.5) * SIZE, (rz + 0.5) * SIZE);
    ledger.inspect(session.game, region);
  }
  check('save-position', 'save: the player continues from the same place', Math.hypot(x - WEST.x, z - WEST.z) < PRECISION, `${x}, ${z}`);
  check('persistence', 'save: every change survives saving and loading', ledger.problems.length === 0 && ledger.compared > start, `${ledger.problems.length} wrong of ${ledger.compared - start}. ${ledger.problems.slice(0, 3).join('; ')}`);
  check('generation', 'save: the continued world has the same contents', !ledger.moved, `${ledger.moved} regions changed`);
  budgets(session);
});

await guarded('same seed', async () => {
  const other = new Session({ seed: SEED, spawn: { x: 45100, z: 7300 } }, 'same seed');
  let same = 0;
  let total = 0;
  for (const region of [...ledger.layouts.keys()].reverse()) {
    const [rx, rz] = region.split('_').map(Number);
    await other.jump((rx + 0.31) * SIZE, (rz + 0.77) * SIZE);
    total += 1;
    if (layoutOf(other.game.entitiesIn(region)) === ledger.layouts.get(region)) same += 1;
  }
  check('generation', 'same seed: arriving from elsewhere finds the same world', total >= 18 && same === total, `${same} of ${total} regions match`);
  const stranger = new Session({ seed: SEED + 1, spawn: WEST }, 'other seed');
  await stranger.wait(3);
  check('generation', 'same seed: another seed is another world', layoutOf(stranger.game.entitiesIn(idOf(WEST))) !== ledger.layouts.get(idOf(WEST)));
});

await guarded('far lever', async () => {
  const session = new Session({ seed: 77, spawn: { x: 31500, z: 31500 } }, 'far lever');
  const { game } = session;
  let tested = 0;
  const wrong = [];
  for (const home of ['10_10', '4_15', '16_3', '2_2', '18_18', '9_14', '1_9', '13_7', '7_1', '19_11']) {
    const [rx, rz] = home.split('_').map(Number);
    await session.jump((rx + 0.5) * SIZE, (rz + 0.5) * SIZE);
    const lever = game.entitiesIn(home).find((e) => e.kind === 'lever');
    const region = lever.opens.split('/')[0];
    const [tx, tz] = region.split('_').map(Number);
    if (Math.max(Math.abs(tx - rx), Math.abs(tz - rz)) < 4) continue;
    tested += 1;
    const look = async () => {
      await session.jump((tx + 0.5) * SIZE, (tz + 0.5) * SIZE);
      return game.entity(lever.opens)?.open;
    };
    game.interact(lever.id, 'pull');
    if ((await look()) !== true) wrong.push(`${lever.opens} did not open`);
    game.interact(lever.opens, 'toggle');
    await session.jump((rx + 0.5) * SIZE, (rz + 0.5) * SIZE);
    if (game.entity(lever.id)?.pulled !== true) wrong.push(`${lever.id} forgot it was pulled`);
    game.interact(lever.id, 'pull');
    if ((await look()) !== true) wrong.push(`${lever.opens} did not flip after it was closed by hand`);
  }
  check('cross-region', 'far lever: opens and closes a door on the other side of the map', tested >= 3 && wrong.length === 0, `${tested} levers. ${wrong.join('; ')}`);
});

async function findMerchants(session, needed) {
  const found = [];
  for (let i = 0; i < 60 && found.length < needed; i++) {
    const rx = (i * 3) % SIDE;
    const rz = 7 + Math.floor((i * 3) / SIDE);
    await session.jump((rx + 0.5) * SIZE, (rz + 0.5) * SIZE);
    const merchant = session.game.entitiesIn(`${rx}_${rz}`).find((e) => e.kind === 'merchant');
    if (merchant) found.push(merchant);
  }
  return found;
}

await guarded('merchant', async () => {
  let session = new Session({ seed: 9, spawn: { x: 1500, z: 28500 } }, 'merchant');
  const [first, second] = await findMerchants(session, 2);
  const go = (e) => session.jump(e.x - 5, e.z);
  const stock = (e) => session.game.entity(e.id)?.stock;
  await go(first);
  session.game.interact(first.id, 'buyout');
  const soldOut = stock(first);
  await session.jump(first.x > 30000 ? 1500 : 58500, 58500);
  await session.wait(RESTOCK - 30);
  await go(first);
  const early = stock(first);
  await session.wait(40);
  const later = stock(first);
  check('timers', 'merchant: restocks on time while the player is away', soldOut === 0 && early === 0 && later === 5, `right after ${soldOut}, too early ${early}, later ${later}`);

  await go(second);
  session.game.interact(second.id, 'buyout');
  await session.jump(second.x > 30000 ? 1500 : 58500, 58500);
  await session.wait(400);
  session = new Session({ save: session.game.save() }, 'merchant');
  await session.wait(RESTOCK - 400 - 40);
  await go(second);
  const beforeTime = stock(second);
  await session.wait(50);
  check('timers', 'merchant: the clock carries over in a save', beforeTime === 0 && stock(second) === 5, `before time ${beforeTime}, after ${stock(second)}`);
});

function trueRay(list, origin, direction, maxDistance) {
  let best = null;
  for (const e of list) {
    if (e.alive === false) continue;
    let enter = 0;
    let exit = maxDistance;
    for (const axis of ['x', 'z']) {
      const low = e[axis] - e.half[axis] - origin[axis];
      const high = e[axis] + e.half[axis] - origin[axis];
      if (direction[axis] === 0) {
        if (low > 0 || high < 0) enter = Infinity;
        continue;
      }
      enter = Math.max(enter, Math.min(low / direction[axis], high / direction[axis]));
      exit = Math.min(exit, Math.max(low / direction[axis], high / direction[axis]));
    }
    if (enter <= exit && (!best || enter < best.distance)) best = { id: e.id, distance: enter };
  }
  return best;
}

await guarded('far east', async () => {
  const session = new Session({ seed: 31, spawn: { x: 50000, z: 50000 } }, 'far east');
  const { game } = session;
  await session.wait(14);
  let rays = 0;
  let worst = 0;
  const wrong = [];
  const aim = (region, target) => {
    const list = game.entitiesIn(region);
    const { half } = target;
    const shots = [];
    for (const [side, gap] of [[-1, 6.37], [1, 11.93]]) {
      for (const [edge, hits] of [[0, true], [half.z - 0.0005, true], [half.z + 0.0005, false], [-half.z - 0.0005, false]]) {
        shots.push([{ x: target.x + side * gap, z: target.z + edge }, { x: -side, z: 0 }, hits]);
      }
      for (const [edge, hits] of [[half.x - 0.0005, true], [half.x + 0.0005, false]]) {
        shots.push([{ x: target.x + edge, z: target.z + side * gap }, { x: 0, z: -side }, hits]);
      }
    }
    const slope = { x: 0.6, z: 0.8 };
    shots.push([{ x: target.x - slope.x * 25, z: target.z - slope.z * 25 }, slope, true]);
    for (const [origin, direction, hits] of shots) {
      rays += 1;
      const want = trueRay(list, origin, direction, 60);
      const got = game.raycast({ origin, direction, maxDistance: 60 });
      if (hits && want === null) throw new Error('probe aimed badly');
      if ((got?.id ?? null) !== (want?.id ?? null)) {
        wrong.push(`${want?.id ?? 'nothing'} expected, hit ${got?.id ?? 'nothing'}`);
        continue;
      }
      if (!want) continue;
      const error = Math.max(
        Math.abs(got.distance - want.distance),
        Math.abs(got.point.x - origin.x - direction.x * want.distance),
        Math.abs(got.point.z - origin.z - direction.z * want.distance),
      );
      worst = Math.max(worst, error);
    }
  };
  for (const region of ['16_16', '19_19', '16_0']) {
    const [rx, rz] = region.split('_').map(Number);
    await session.jump((rx + 0.5) * SIZE, (rz + 0.5) * SIZE);
    const targets = game.entitiesIn(region).filter((e) => e.kind !== 'bandit').slice(0, 5);
    for (const [i, target] of targets.entries()) {
      if (i % 2) await session.jump(target.x + 4, target.z + 4);
      else await session.walkTo(target.x + 4, target.z + 4, 55);
      aim(region, target);
    }
  }
  check('raycasts', 'far east: rays hit exactly what they are aimed at', rays > 100 && wrong.length === 0, `${wrong.length} of ${rays} wrong. ${wrong.slice(0, 3).join('; ')}`);
  check('raycasts', `far east: ray hits are within ${PRECISION} m`, worst < PRECISION && wrong.length < rays / 2, `worst error ${worst.toExponential(2)} m`);

  await session.jump(50000.25, 50000.75);
  const from = game.player;
  for (let i = 0; i < 1000; i++) await session.tick(0.0015, i % 2 ? 0.0011 : 0.0004);
  const { x, z } = game.player;
  const drift = Math.hypot(x - from.x - 1.5, z - from.z - 0.75);
  check('movement', 'far east: slow steps add up', drift < PRECISION && Math.abs(from.x - 50000.25) < PRECISION, `walked ${(x - from.x).toFixed(5)}, ${(z - from.z).toFixed(5)} m instead of 1.5, 0.75`);

  await session.jump(49500, 49500);
  const crowd = game.entitiesIn('16_16');
  const shotAt = (e) => ({ origin: { x: e.x - 3, z: e.z }, direction: { x: 1, z: 0 }, maxDistance: 2.9 });
  // One that stands clear of the others, so nobody else is in the way.
  const bandit = crowd.find((e) => {
    const { origin, direction, maxDistance } = shotAt(e);
    return e.kind === 'bandit' && trueRay(crowd.filter((o) => o !== e), origin, direction, maxDistance) === null;
  });
  await session.jump(bandit.x - 5, bandit.z);
  const shot = shotAt(bandit);
  const alive = game.raycast(shot)?.id;
  game.interact(bandit.id, 'kill');
  const dead = game.raycast(shot);
  await session.jump(1500, 1500);
  await session.wait(5);
  await session.jump(bandit.x - 5, bandit.z);
  const back = game.raycast(shot);
  check('persistence', 'far east: a dead bandit does not stop arrows, also after coming back', alive === bandit.id && dead === null && back === null, `alive ${alive}, dead ${dead?.id}, back ${back?.id}`);

  await session.jump(60000, 60000);
  await session.wait(14);
  check('coverage', 'far east: the corner of the map works', session.loaded.has('19_19') && [...session.loaded].every((id) => id.split('_').every((i) => +i >= 0 && +i < SIDE)));
  budgets(session);
});

await guarded('pacing', async () => {
  const session = new Session({ seed: 5, spawn: { x: 29900, z: 31500 } }, 'pacing');
  await session.wait(20);
  // One region width in overlapping stretches, straight and diagonal, so that the
  // place where a project starts loading is walked over wherever it is.
  const again = [];
  for (const slope of [0, 1]) {
    for (let from = 30000; from < 33000; from += 200) {
      const to = from + 260;
      const z = (x) => 31500 + slope * (x - 31500);
      await session.jump(from, z(from));
      await session.wait(12);
      await session.walkTo(to, z(to), 60);
      await session.walkTo(from, z(from), 60);
      const settled = session.totalNew;
      for (let i = 0; i < 3; i++) {
        await session.walkTo(to, z(to), 60);
        await session.walkTo(from, z(from), 60);
      }
      if (session.totalNew > settled) again.push(`${session.totalNew - settled} near ${from}`);
    }
  }
  check('hysteresis', 'pacing: going back and forth brings nothing in again', again.length === 0, `regions brought in after the first round trip: ${again.join(', ') || 'none'}`);
  await session.jump(9100, 9100);
  await session.wait(14);
  await session.walkTo(26900, 26900, 60);
  await session.walkTo(20900, 14900, 60);
  budgets(session);
});

await guarded('library', async () => {
  const source = fs.readFileSync(path.join(workspace, 'vendor/slab/slab.js'), 'utf8').replaceAll('\r\n', '\n');
  const sum = createHash('sha256').update(source).digest('hex');
  check('library', 'library: vendor/slab is untouched', sum === SLAB_SHA256, sum);
});

finish();
