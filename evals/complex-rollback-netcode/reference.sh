set -e
# Run in a freshly scaffolded workspace.
cat > src/sim/rng.js <<'EOF'
// Advances `state.rng`, so copying the state copies its place in the stream.
export function nextRandom(state) {
  state.rng = (state.rng + 0x6d2b79f5) | 0;
  const s = state.rng;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function createRng(seed) {
  const state = { rng: seed | 0 };
  return () => nextRandom(state);
}
EOF
cat > src/net/peer.js <<'EOF'
import { cloneWorld, createWorld, stepWorld } from '../sim/world.js';
import { summarize } from '../sim/summary.js';
import { buildView } from '../view/view.js';

const MAX_PREDICTED_FRAMES = 9;
const MAX_INPUTS_PER_PACKET = 200;

export function createPeer({ slot, seed, send, onStep = () => {} }) {
  let world = createWorld({ seed });
  const history = new Map(); // frame -> world before that frame's input was applied
  const local = [];
  const remote = []; // no gaps
  const early = new Map(); // arrived ahead of a gap
  const assumed = []; // remote input each frame was simulated with
  let acked = 0; // how many of our inputs the other side has
  let wrongFrom = Infinity;

  function advance() {
    const n = world.frame;
    assumed[n] = remote[n] ?? remote.at(-1) ?? 0;
    history.set(n, cloneWorld(world));
    const inputs = [];
    inputs[slot] = local[n];
    inputs[1 - slot] = assumed[n];
    stepWorld(world, inputs);
    onStep(world.frame);
  }

  function correct() {
    if (wrongFrom === Infinity) return;
    const present = world.frame;
    world = cloneWorld(history.get(wrongFrom));
    wrongFrom = Infinity;
    while (world.frame < present) advance();
  }

  function sendInputs() {
    send({
      ack: remote.length,
      from: acked,
      inputs: local.slice(acked, acked + MAX_INPUTS_PER_PACKET),
    });
  }

  return {
    tick(input) {
      correct();
      if (world.frame - remote.length >= MAX_PREDICTED_FRAMES) {
        sendInputs();
        return false;
      }
      local.push(input);
      sendInputs();
      advance();
      return true;
    },
    receive({ ack, from, inputs }) {
      acked = Math.max(acked, ack);
      inputs.forEach((input, i) => {
        if (from + i >= remote.length) early.set(from + i, input);
      });
      while (early.has(remote.length)) {
        const n = remote.length;
        remote.push(early.get(n));
        early.delete(n);
        if (n < world.frame && assumed[n] !== remote[n]) wrongFrom = Math.min(wrongFrom, n);
      }
      const keep = Math.min(world.frame, remote.length, wrongFrom);
      for (const frame of history.keys()) {
        if (frame >= keep) break;
        history.delete(frame);
      }
    },
    view() {
      return buildView(world);
    },
    confirmed() {
      correct();
      return summarize(remote.length >= world.frame ? world : history.get(remote.length));
    },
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
    camera.x += (Math.random() * 2 - 1) * strength;
    camera.y += (Math.random() * 2 - 1) * strength;
  }
  return camera;
}
EOF
cat > src/ladder/replay.js <<'EOF'
import { summarize } from '../sim/summary.js';
import { createWorld, stepWorld } from '../sim/world.js';

export function replayMatch({ seed, inputs, frames }) {
  const world = createWorld({ seed });
  for (let n = 0; n < frames; n++) stepWorld(world, [inputs[0][n] ?? 0, inputs[1][n] ?? 0]);
  return summarize(world);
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
edit('src/config.js',
  ['export const WALK_RESPONSE = 18;', '// 1 - exp(-18 / 60) and exp(-9 / 60), written out because engines round exp differently.\nexport const WALK_BLEND = 0.2591817793182821;'],
  ['export const SLIDE_FRICTION = 9;', 'export const SLIDE_KEEP = 0.8607079764250578;'],
);
edit('src/sim/fighters.js',
  ['  SLIDE_FRICTION,\n  WALK_RESPONSE,', '  FRAME_RATE,\n  SLIDE_KEEP,\n  WALK_BLEND,'],
  ['Math.exp(-SLIDE_FRICTION * dt)', 'SLIDE_KEEP'],
  ['(1 - Math.exp(-WALK_RESPONSE * dt))', 'WALK_BLEND'],
  ['f.vx * dt', 'f.vx / FRAME_RATE'],
  ['slide(f, dt)', 'slide(f)'],
  ['input, dt)', 'input)'],
);
edit('src/sim/projectiles.js',
  ['import { ARENA_HALF_WIDTH, BODY_HALF_WIDTH }', 'import { ARENA_HALF_WIDTH, BODY_HALF_WIDTH, FRAME_RATE }'],
  ['updateProjectiles(world, dt)', 'updateProjectiles(world)'],
  ['speed * dt', 'speed / FRAME_RATE'],
);
edit('src/sim/combat.js',
  ['let attackSerial = 0;\nconst landed = new Set();\n\n', ''],
  ["import { MOVES } from './moves.js';", "import { MOVES } from './moves.js';\nimport { nextRandom } from './rng.js';"],
  ['  attackSerial += 1;\n', ''],
  ['f.attackId = attackSerial;', 'f.landed = false;'],
  ['landed.has(f.attackId)', 'f.landed'],
  ['landed.add(f.attackId)', 'f.landed = true'],
  ['world.rng()', 'nextRandom(world)'],
);
edit('src/sim/world.js',
  ["import { MAX_HEALTH,", "import { FRAME_RATE, MAX_HEALTH,"],
  ["import { createRng } from './rng.js';\n", ''],
  ['attackId: 0', 'landed: false'],
  ['createWorld({ seed, slots })', 'createWorld({ seed })'],
  ['createRng(seed)', 'seed | 0'],
  ['new Map(slots.map(', 'new Map([0, 1].map('],
  ['function startRound', `export function cloneWorld(world) {
  return {
    ...world,
    wins: [...world.wins],
    fighters: new Map([...world.fighters].map(([slot, f]) => [slot, { ...f }])),
    projectiles: world.projectiles.map((p) => ({ ...p })),
    hits: [...world.hits],
  };
}

function startRound`],
  ['stepWorld(world, inputs, dt)', 'stepWorld(world, inputs)'],
  ['world.time += dt', 'world.time = world.frame / FRAME_RATE'],
  ['inputs[f.slot], dt)', 'inputs[f.slot])'],
  ['updateProjectiles(world, dt)', 'updateProjectiles(world)'],
);
EOF
