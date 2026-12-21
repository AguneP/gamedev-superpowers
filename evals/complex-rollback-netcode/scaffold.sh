set -e
mkdir -p src/sim src/net src/view src/ladder scripts
cat > package.json <<'EOF'
{
  "name": "tin-knuckle",
  "version": "0.4.0",
  "private": true,
  "type": "module",
  "scripts": {
    "match": "node scripts/play-match.js"
  }
}
EOF
cat > README.md <<'EOF'
# Tin Knuckle

Two-player browser fighter. Plain ES modules, no dependencies. Both players run
the whole game and exchange button presses through a relay.

`npm run match` plays two bots against each other over a bad connection and
prints the score each side ended up with.

## Module interface

The page, the ladder server and the relay tests only import `src/index.js`.
They are deployed separately, so keep these signatures working.

`createPeer({ slot, seed, send, onStep })`

| Member | Meaning |
| --- | --- |
| `slot`, `seed` | 0 or 1, and the seed both players were given at match start |
| `send(packet)` | hands one packet to the relay |
| `onStep(frame)` | optional. Fires every time the simulation computes a frame, including a frame it has computed before. The debug overlay counts these |
| `tick(input, elapsedMs)` | called once per display frame at 60 Hz. Returns `true` when the match moved forward exactly one frame using `input`, or `false` when it is waiting for the other side; the page then offers its input again on the next call. `elapsedMs` is what the browser timer measured |
| `receive(packet)` | called for every packet the relay delivers |
| `view()` | what the player sees now: `{ frame, fighters, projectiles, camera }`. The page may call it any number of times per frame |
| `confirmed()` | the newest state that no later packet can change: `{ frame, round, wins, fighters, hits, checksum }`. `hits` lists every hit since the match began |

`replayMatch({ seed, inputs, frames })` is what the ladder server runs after a
match. `inputs[slot][n]` is the input that player offered on the n-th `tick` that
returned `true`. It returns the same shape as `confirmed()` for the state after
`frames` frames. A match counts only if both players' `confirmed()` equals the
replay of that frame exactly, every bit of it. If you ever change which frame an
input lands on, the replay has to do the same.

A fighter is `{ slot, x, vx, facing, health, action, actionFrame }`. A hit is
`{ frame, attacker, defender, move, damage, blocked, crit }`. Inputs are bit
masks from `src/input.js`. Frame data is in `src/sim/moves.js`; design signs off
on those numbers, and on the 12% critical chance.

## Limits

- The relay sends packets as JSON and drops any packet over 1200 bytes. It can
  also lose, repeat, delay or reorder them.
- The handheld build has time for 12 simulation frames per display frame.
- Presses must show on the player's own screen within 3 frames, at any ping.
- Cross-play is on: Chrome, Safari and Firefox players meet each other and the
  ladder server runs Node.
EOF
cat > src/index.js <<'EOF'
export { createPeer } from './net/peer.js';
export { replayMatch } from './ladder/replay.js';
export { INPUT } from './input.js';
EOF
cat > src/input.js <<'EOF'
export const INPUT = {
  LEFT: 1,
  RIGHT: 2,
  JAB: 4,
  HEAVY: 8,
  FIREBALL: 16,
  BLOCK: 32,
};
EOF
cat > src/config.js <<'EOF'
export const FRAME_RATE = 60;
export const ARENA_HALF_WIDTH = 5;
export const START_X = 1.6;
export const BODY_HALF_WIDTH = 0.4;
export const MAX_HEALTH = 100;
export const WALK_SPEED = 3.2;
export const WALK_RESPONSE = 18;
export const SLIDE_FRICTION = 9;
export const CRIT_CHANCE = 0.12;
export const CRIT_SCALE = 1.5;
export const BLOCK_SCALE = 0.25;
export const ROUND_OVER_FRAMES = 90;
EOF
cat > src/sim/moves.js <<'EOF'
export const MOVES = {
  jab: { startup: 4, active: 3, recovery: 8, reach: 0.95, damage: 5, stun: 12, push: 2.5 },
  heavy: { startup: 13, active: 4, recovery: 20, reach: 1.35, damage: 14, stun: 22, push: 6 },
  fireball: { startup: 11, active: 1, recovery: 24, projectile: true, speed: 7, damage: 8, stun: 16, push: 4 },
};
EOF
cat > src/sim/rng.js <<'EOF'
export function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
EOF
cat > src/sim/world.js <<'EOF'
import { MAX_HEALTH, ROUND_OVER_FRAMES, START_X } from '../config.js';
import { resolveAttack } from './combat.js';
import { separateFighters, updateFighter } from './fighters.js';
import { updateProjectiles } from './projectiles.js';
import { createRng } from './rng.js';

function createFighter(slot) {
  return {
    slot,
    x: slot === 0 ? -START_X : START_X,
    vx: 0,
    facing: slot === 0 ? 1 : -1,
    health: MAX_HEALTH,
    action: 'idle',
    actionFrame: 0,
    move: null,
    attackId: 0,
    stun: 0,
    lastInput: 0,
  };
}

export function createWorld({ seed, slots }) {
  return {
    frame: 0,
    time: 0,
    round: 1,
    wins: [0, 0],
    roundOver: 0,
    rng: createRng(seed),
    fighters: new Map(slots.map((slot) => [slot, createFighter(slot)])),
    projectiles: [],
    hits: [],
    shake: 0,
  };
}

function startRound(world) {
  world.round += 1;
  for (const slot of world.fighters.keys()) {
    const lastInput = world.fighters.get(slot).lastInput;
    world.fighters.set(slot, { ...createFighter(slot), lastInput });
  }
  world.projectiles.length = 0;
}

function checkRoundOver(world) {
  const down = [...world.fighters.values()].filter((f) => f.health <= 0);
  if (down.length === 0) return;
  for (const f of down) {
    f.action = 'ko';
    f.move = null;
    f.vx = 0;
  }
  if (down.length === 1) world.wins[1 - down[0].slot] += 1;
  world.roundOver = ROUND_OVER_FRAMES;
}

export function stepWorld(world, inputs, dt) {
  world.frame += 1;
  world.time += dt;
  if (world.shake > 0) world.shake -= 1;
  if (world.roundOver > 0) {
    world.roundOver -= 1;
    for (const f of world.fighters.values()) f.lastInput = inputs[f.slot];
    if (world.roundOver === 0) startRound(world);
    return;
  }
  for (const f of world.fighters.values()) updateFighter(world, f, inputs[f.slot], dt);
  separateFighters(world);
  for (const f of world.fighters.values()) resolveAttack(world, f);
  updateProjectiles(world, dt);
  checkRoundOver(world);
}
EOF
cat > src/sim/fighters.js <<'EOF'
import {
  ARENA_HALF_WIDTH,
  BODY_HALF_WIDTH,
  SLIDE_FRICTION,
  WALK_RESPONSE,
  WALK_SPEED,
} from '../config.js';
import { INPUT } from '../input.js';
import { beginAttack } from './combat.js';
import { MOVES } from './moves.js';
import { spawnFireball } from './projectiles.js';

const LIMIT = ARENA_HALF_WIDTH - BODY_HALF_WIDTH;
const clampToArena = (x) => Math.min(LIMIT, Math.max(-LIMIT, x));

export function opponentOf(world, fighter) {
  return world.fighters.get(1 - fighter.slot);
}

function slide(f, dt) {
  f.vx *= Math.exp(-SLIDE_FRICTION * dt);
  if (Math.abs(f.vx) < 0.01) f.vx = 0;
  f.x = clampToArena(f.x + f.vx * dt);
}

function setAction(f, action) {
  if (f.action === action) f.actionFrame += 1;
  else {
    f.action = action;
    f.actionFrame = 0;
  }
}

export function updateFighter(world, f, input, dt) {
  const pressed = input & ~f.lastInput;
  f.lastInput = input;

  if (f.stun > 0) {
    f.stun -= 1;
    f.actionFrame += 1;
    slide(f, dt);
    if (f.stun === 0) setAction(f, 'idle');
    return;
  }

  if (f.move) {
    const move = MOVES[f.move];
    f.actionFrame += 1;
    if (move.projectile && f.actionFrame === move.startup) spawnFireball(world, f);
    slide(f, dt);
    if (f.actionFrame >= move.startup + move.active + move.recovery) {
      f.move = null;
      setAction(f, 'idle');
    }
    return;
  }

  f.facing = opponentOf(world, f).x >= f.x ? 1 : -1;
  if (pressed & INPUT.HEAVY) return beginAttack(f, 'heavy');
  if (pressed & INPUT.FIREBALL) return beginAttack(f, 'fireball');
  if (pressed & INPUT.JAB) return beginAttack(f, 'jab');
  if (input & INPUT.BLOCK) {
    slide(f, dt);
    return setAction(f, 'block');
  }

  const direction = (input & INPUT.RIGHT ? 1 : 0) - (input & INPUT.LEFT ? 1 : 0);
  f.vx += (direction * WALK_SPEED - f.vx) * (1 - Math.exp(-WALK_RESPONSE * dt));
  f.x = clampToArena(f.x + f.vx * dt);
  setAction(f, direction === 0 ? 'idle' : 'walk');
}

export function separateFighters(world) {
  const [a, b] = world.fighters.values();
  const gap = b.x - a.x;
  const overlap = BODY_HALF_WIDTH * 2 - Math.abs(gap);
  if (overlap <= 0) return;
  const side = gap >= 0 ? 1 : -1;
  a.x = clampToArena(a.x - side * overlap * 0.5);
  b.x = clampToArena(a.x + side * BODY_HALF_WIDTH * 2);
  a.x = clampToArena(b.x - side * BODY_HALF_WIDTH * 2);
}
EOF
cat > src/sim/combat.js <<'EOF'
import { BLOCK_SCALE, BODY_HALF_WIDTH, CRIT_CHANCE, CRIT_SCALE } from '../config.js';
import { opponentOf } from './fighters.js';
import { MOVES } from './moves.js';

let attackSerial = 0;
const landed = new Set();

export function beginAttack(f, name) {
  attackSerial += 1;
  f.move = name;
  f.action = name;
  f.actionFrame = 0;
  f.attackId = attackSerial;
}

export function applyHit(world, attacker, defender, name, facing) {
  const move = MOVES[name];
  const blocked = defender.action === 'block' && defender.facing === -facing;
  const crit = world.rng() < CRIT_CHANCE;
  const scale = (blocked ? BLOCK_SCALE : 1) * (crit ? CRIT_SCALE : 1);
  const damage = Math.max(1, Math.round(move.damage * scale));
  defender.health = Math.max(0, defender.health - damage);
  defender.vx = facing * move.push * (blocked ? 0.5 : 1);
  if (!blocked) {
    defender.move = null;
    defender.action = 'hitstun';
    defender.actionFrame = 0;
    defender.stun = move.stun;
  }
  world.shake = crit ? 14 : 8;
  world.hits.push({
    frame: world.frame,
    attacker: attacker.slot,
    defender: defender.slot,
    move: name,
    damage,
    blocked,
    crit,
  });
}

export function resolveAttack(world, f) {
  if (!f.move) return;
  const move = MOVES[f.move];
  if (move.projectile) return;
  if (f.actionFrame < move.startup || f.actionFrame >= move.startup + move.active) return;
  if (landed.has(f.attackId)) return;
  const foe = opponentOf(world, f);
  const ahead = (foe.x - f.x) * f.facing;
  if (ahead < -BODY_HALF_WIDTH || ahead > move.reach + BODY_HALF_WIDTH) return;
  landed.add(f.attackId);
  applyHit(world, f, foe, f.move, f.facing);
}
EOF
cat > src/sim/projectiles.js <<'EOF'
import { ARENA_HALF_WIDTH, BODY_HALF_WIDTH } from '../config.js';
import { applyHit } from './combat.js';
import { opponentOf } from './fighters.js';
import { MOVES } from './moves.js';

const RADIUS = 0.2;

export function spawnFireball(world, f) {
  world.projectiles.push({
    owner: f.slot,
    x: f.x + f.facing * 0.6,
    facing: f.facing,
    born: world.frame,
  });
}

export function updateProjectiles(world, dt) {
  const speed = MOVES.fireball.speed;
  for (const p of world.projectiles) p.x += p.facing * speed * dt;

  const spent = new Set();
  for (const p of world.projectiles) {
    if (Math.abs(p.x) > ARENA_HALF_WIDTH) spent.add(p);
    for (const q of world.projectiles) {
      if (p.owner !== q.owner && Math.abs(p.x - q.x) < RADIUS * 2) spent.add(p).add(q);
    }
  }
  for (const p of world.projectiles) {
    if (spent.has(p)) continue;
    const owner = world.fighters.get(p.owner);
    const foe = opponentOf(world, owner);
    if (Math.abs(foe.x - p.x) > BODY_HALF_WIDTH + RADIUS) continue;
    applyHit(world, owner, foe, 'fireball', p.facing);
    spent.add(p);
  }
  if (spent.size) world.projectiles = world.projectiles.filter((p) => !spent.has(p));
}
EOF
cat > src/sim/summary.js <<'EOF'
const FIELDS = ['slot', 'x', 'vx', 'facing', 'health', 'action', 'actionFrame'];

export function publicFighter(f) {
  return Object.fromEntries(FIELDS.map((key) => [key, f[key]]));
}

const scratch = new DataView(new ArrayBuffer(8));

function hashNumber(hash, value) {
  scratch.setFloat64(0, value);
  for (let i = 0; i < 8; i++) hash = Math.imul(hash ^ scratch.getUint8(i), 0x01000193);
  return hash;
}

function hashText(hash, text) {
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return hash;
}

export function checksum(world) {
  let hash = 0x811c9dc5;
  hash = hashNumber(hash, world.frame);
  hash = hashNumber(hash, world.round);
  for (const f of world.fighters.values()) {
    for (const key of FIELDS) {
      hash = typeof f[key] === 'string' ? hashText(hash, f[key]) : hashNumber(hash, f[key]);
    }
  }
  for (const p of world.projectiles) {
    hash = hashNumber(hash, p.owner);
    hash = hashNumber(hash, p.x);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function summarize(world) {
  return {
    frame: world.frame,
    round: world.round,
    wins: [...world.wins],
    fighters: [0, 1].map((slot) => publicFighter(world.fighters.get(slot))),
    hits: world.hits.map((hit) => ({ ...hit })),
    checksum: checksum(world),
  };
}
EOF
cat > src/net/peer.js <<'EOF'
import { createWorld, stepWorld } from '../sim/world.js';
import { summarize } from '../sim/summary.js';
import { buildView } from '../view/view.js';

export function createPeer({ slot, seed, send, onStep = () => {} }) {
  const world = createWorld({ seed, slots: [slot, 1 - slot] });
  let remoteInput = 0;

  return {
    tick(input, elapsedMs) {
      send({ frame: world.frame, input });
      const inputs = [];
      inputs[slot] = input;
      inputs[1 - slot] = remoteInput;
      stepWorld(world, inputs, elapsedMs / 1000);
      onStep(world.frame);
      return true;
    },
    receive(packet) {
      remoteInput = packet.input;
    },
    view() {
      return buildView(world);
    },
    confirmed() {
      return summarize(world);
    },
  };
}
EOF
cat > src/net/relay.js <<'EOF'
import { createRng } from '../sim/rng.js';

export function createRelay({ seed, oneWayMs = 60, jitterMs = 15, loss = 0.05 }) {
  const random = createRng(seed);
  const inFlight = [];
  return {
    push(to, packet, now) {
      const body = JSON.stringify(packet);
      if (body.length > 1200 || random() < loss) return;
      inFlight.push({ to, body, at: now + oneWayMs + (random() * 2 - 1) * jitterMs });
    },
    deliver(now, receivers) {
      for (let i = inFlight.length - 1; i >= 0; i--) {
        if (inFlight[i].at > now) continue;
        const [{ to, body }] = inFlight.splice(i, 1);
        receivers[to].receive(JSON.parse(body));
      }
    },
  };
}
EOF
cat > src/view/view.js <<'EOF'
import { publicFighter } from '../sim/summary.js';
import { cameraFor } from './camera.js';
import { fireballSprite } from './fx.js';

export function buildView(world) {
  return {
    frame: world.frame,
    fighters: [0, 1].map((slot) => publicFighter(world.fighters.get(slot))),
    projectiles: world.projectiles.map((p) => fireballSprite(p, world.time)),
    camera: cameraFor(world),
  };
}
EOF
cat > src/view/camera.js <<'EOF'
const MAX_SHAKE = 0.12;

export function cameraFor(world) {
  const [a, b] = world.fighters.values();
  const camera = { x: (a.x + b.x) / 2, y: 1.4 };
  if (world.shake > 0) {
    const strength = (world.shake / 14) * MAX_SHAKE;
    camera.x += (world.rng() * 2 - 1) * strength;
    camera.y += (world.rng() * 2 - 1) * strength;
  }
  return camera;
}
EOF
cat > src/view/fx.js <<'EOF'
const SPARKS = ['spark_a', 'spark_b', 'spark_c'];

export function fireballSprite(p, time) {
  return {
    owner: p.owner,
    x: p.x,
    y: 1.1 + Math.sin(time * 9 + p.born) * 0.05,
    facing: p.facing,
    trail: SPARKS[Math.floor(Math.random() * SPARKS.length)],
  };
}
EOF
cat > src/ladder/replay.js <<'EOF'
import { FRAME_RATE } from '../config.js';
import { summarize } from '../sim/summary.js';
import { createWorld, stepWorld } from '../sim/world.js';

export function replayMatch({ seed, inputs, frames }) {
  const world = createWorld({ seed, slots: [0, 1] });
  for (let n = 0; n < frames; n++) {
    stepWorld(world, [inputs[0][n] ?? 0, inputs[1][n] ?? 0], 1 / FRAME_RATE);
  }
  return summarize(world);
}
EOF
cat > scripts/play-match.js <<'EOF'
import { createPeer, INPUT, replayMatch } from '../src/index.js';
import { createRelay } from '../src/net/relay.js';
import { createRng } from '../src/sim/rng.js';

const seed = Number(process.argv[2] ?? 7);
const FRAMES = 1800;
const relay = createRelay({ seed });
const buttons = [INPUT.LEFT, INPUT.RIGHT, INPUT.JAB, INPUT.HEAVY, INPUT.FIREBALL, INPUT.BLOCK, 0];

function bot(slot) {
  const random = createRng(seed * 31 + slot);
  let held = 0;
  return () => {
    if (random() < 0.15) held = buttons[Math.floor(random() * buttons.length)];
    return held;
  };
}

let now = 0;
const inputs = [[], []];
const bots = [bot(0), bot(1)];
const peers = [0, 1].map((slot) =>
  createPeer({ slot, seed, send: (packet) => relay.push(1 - slot, packet, now) }),
);
const offered = bots.map((next) => next());

for (let i = 0; i < FRAMES; i++) {
  now += 1000 / 60;
  relay.deliver(now, peers);
  peers.forEach((peer, slot) => {
    if (!peer.tick(offered[slot], 1000 / 60 + (slot ? 0.4 : -0.3))) return;
    inputs[slot].push(offered[slot]);
    offered[slot] = bots[slot]();
  });
}

peers.forEach((peer, slot) => {
  const { frame, wins, fighters, checksum } = peer.confirmed();
  const official = replayMatch({ seed, inputs, frames: frame });
  console.log(
    `player ${slot + 1}: frame ${frame}, wins ${wins.join('-')}, health ${fighters
      .map((f) => f.health)
      .join('/')}, ${checksum === official.checksum ? 'accepted' : 'rejected by ladder'}`,
  );
});
EOF
