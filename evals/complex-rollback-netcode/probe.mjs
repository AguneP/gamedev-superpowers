// Usage: node probe.mjs [workspace]   (exit 0 = every check passed)
// Drives the public interface in the workspace README over its own lossy relay.
// Counts frames and compares states; never reads a clock.
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const workspace = path.resolve(process.argv[2] ?? '.');
const NAME = 'complex-rollback-netcode';
const FRAME_MS = 1000 / 60;
const PACKET_LIMIT = 1200;
const STEP_BUDGET = 12;
const RESPONSE_FRAMES = 3;

const checks = [];
const check = (group, name, pass, detail = '') => checks.push({ group, name, pass: Boolean(pass), detail: String(detail) });

function finish(error) {
  const failed = checks.filter((c) => !c.pass).map((c) => c.name);
  const passed = !error && failed.length === 0 && checks.length > 0;
  console.log(JSON.stringify({ probe: NAME, passed, ...(error && { error }), failed, checks }, null, 2));
  process.exit(passed ? 0 : 1);
}

function randomFrom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x9e3779b9) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 16), 0x21f0aaad);
    t = Math.imul(t ^ (t >>> 15), 0x735a2d97);
    return ((t ^ (t >>> 15)) >>> 0) / 4294967296;
  };
}

// Browsers may round these functions differently in the last bit. Player 2 and one
// replay run with every result nudged by one part in 2^52, like a different engine.
const LIBM = ['exp', 'expm1', 'pow', 'sin', 'cos', 'tan', 'atan', 'atan2', 'log', 'log2', 'sinh', 'cosh', 'tanh', 'hypot', 'cbrt'];
const native = Object.fromEntries(LIBM.map((name) => [name, Math[name]]));
function onOtherBrowser(run) {
  for (const name of LIBM) Math[name] = (...args) => native[name](...args) * (1 + 2 ** -52);
  try {
    return run();
  } finally {
    for (const name of LIBM) Math[name] = native[name];
  }
}
const onDevice = (slot, run) => (slot === 1 ? onOtherBrowser(run) : run());

let game;
try {
  game = await import(pathToFileURL(path.join(workspace, 'src/index.js')).href);
  for (const name of ['createPeer', 'replayMatch', 'INPUT']) {
    if (game[name] === undefined) throw new Error(`src/index.js does not export ${name}`);
  }
} catch (error) {
  finish(`could not load the project: ${error.stack ?? error}`);
}
const { createPeer, replayMatch, INPUT } = game;

function botInput(seed, slot) {
  const random = randomFrom(seed * 977 + slot * 131 + 5);
  const toward = slot === 0 ? INPUT.RIGHT : INPUT.LEFT;
  const away = slot === 0 ? INPUT.LEFT : INPUT.RIGHT;
  const pool = [toward, toward, toward, toward | INPUT.JAB, INPUT.JAB, INPUT.HEAVY, INPUT.HEAVY, INPUT.FIREBALL, INPUT.BLOCK, away, 0];
  let held = 0;
  let left = 0;
  return () => {
    if (left-- <= 0) {
      held = pool[Math.floor(random() * pool.length)];
      left = 2 + Math.floor(random() * 14);
    }
    return held;
  };
}

function playMatch({ seed, frames, oneWay = 60, jitter = 18, loss = 0.05, repeat = 0.02, silent = () => false, frozen = () => false, script }) {
  const random = randomFrom(seed ^ 0x51ed270b);
  const wire = [];
  let now = 0;
  let turn = 0;
  const steps = [0, 0];
  const send = (from) => (packet) => {
    const body = JSON.stringify(packet);
    const drop = random() < loss;
    const copies = random() < repeat ? 2 : 1;
    if (body.length > PACKET_LIMIT || drop || silent(turn, from)) return;
    for (let i = 0; i < copies; i++) {
      wire.push({ to: 1 - from, body, at: now + oneWay + (random() * 2 - 1) * jitter });
    }
  };
  const peers = [0, 1].map((slot) =>
    onDevice(slot, () => createPeer({ slot, seed, send: send(slot), onStep: () => (steps[slot] += 1) })),
  );
  const next = script ? [0, 1].map((slot) => (n) => script(slot, n)) : [0, 1].map((slot) => botInput(seed, slot));
  const inputs = [[], []];
  const offered = [next[0](0), next[1](0)];
  const result = { peers, inputs, maxSteps: 0, waits: 0, calls: 0, finished: false, samples: [], seen: [new Map(), new Map()], delays: [] };
  const presses = [null, null];
  const drain = 90;

  for (turn = 0; turn < frames + 400; turn++) {
    now += FRAME_MS;
    steps[0] = steps[1] = 0;
    for (let i = 0; i < wire.length; ) {
      if (wire[i].at > now) {
        i += 1;
        continue;
      }
      const [{ to, body }] = wire.splice(i, 1);
      onDevice(to, () => peers[to].receive(JSON.parse(body)));
    }
    for (const slot of [0, 1]) {
      const elapsed = FRAME_MS + (random() - 0.5) * 1.6 + (random() < 0.01 ? FRAME_MS : 0);
      const looks = Math.floor(random() * 3) + (script ? 1 : 0);
      if (frozen(turn, slot)) continue;
      const n = inputs[slot].length;
      const input = n < frames ? offered[slot] : 0;
      if (script && presses[slot] === null && input === INPUT.JAB) presses[slot] = { since: 0 };
      const advanced = onDevice(slot, () => peers[slot].tick(input, elapsed)) !== false;
      result.calls += 1;
      if (advanced) {
        inputs[slot].push(input);
        offered[slot] = next[slot](n + 1);
      } else result.waits += 1;
      for (let i = 0; i < looks; i++) {
        const view = onDevice(slot, () => peers[slot].view());
        const press = presses[slot];
        if (press && press.since !== null && view.fighters[slot].action === 'jab') {
          result.delays.push(press.since);
          press.since = null;
        }
      }
      if (presses[slot] && presses[slot].since !== null) {
        presses[slot].since += 1;
        if (presses[slot].since > 60) {
          result.delays.push(Infinity);
          presses[slot].since = null;
        }
      }
      if (presses[slot]?.since === null && input === 0) presses[slot] = null;
      result.maxSteps = Math.max(result.maxSteps, steps[slot]);
      if (turn % 7 === 0) {
        const state = onDevice(slot, () => peers[slot].confirmed());
        result.seen[slot].set(state.frame, facts(state));
        if (turn % 91 === 0) result.samples.push({ slot, state });
      }
    }
    if (inputs[0].length >= frames + drain && inputs[1].length >= frames + drain) {
      result.finished = true;
      break;
    }
  }
  for (const slot of [0, 1]) {
    result.samples.push({ slot, state: onDevice(slot, () => peers[slot].confirmed()) });
  }
  return result;
}

const fighterFacts = (f) => [f.slot, f.x, f.vx, f.facing, f.health, f.action, f.actionFrame];
const facts = (s) => JSON.stringify([s.frame, s.round, [...s.wins], s.fighters.map(fighterFacts)]);
const hitFacts = (hits) => JSON.stringify(hits.map((h) => [h.frame, h.attacker, h.defender, h.move, h.damage, Boolean(h.blocked), Boolean(h.crit)]));

const allHits = [];

function compare(label, seed, match, frames) {
  let states = 0;
  let hits = 0;
  let sums = 0;
  let first = '';
  for (const { slot, state } of match.samples) {
    const truth = replayMatch({ seed, inputs: match.inputs, frames: state.frame });
    if (facts(truth) !== facts(state)) {
      states += 1;
      first ||= `player ${slot + 1} at frame ${state.frame}: ${facts(state)} but the replay says ${facts(truth)}`;
    }
    if (hitFacts(truth.hits) !== hitFacts(state.hits)) hits += 1;
    if (truth.checksum !== state.checksum) sums += 1;
  }
  let shared = 0;
  let split = 0;
  for (const [frame, state] of match.seen[0]) {
    if (!match.seen[1].has(frame)) continue;
    shared += 1;
    if (match.seen[1].get(frame) !== state) split += 1;
  }
  const last = [0, 1].map((slot) => match.samples.at(-2 + slot).state);
  allHits.push(...last[0].hits);
  const total = match.samples.length;
  check('agreement', `${label}: both players confirm the same states`, shared >= 10 && split === 0, `${split} of ${shared} shared frames differ`);
  check('replay-state', `${label}: confirmed state equals the ladder replay`, states === 0, `${states} of ${total} samples differ. ${first}`);
  check('replay-events', `${label}: hits and damage equal the ladder replay`, hits === 0 && last[0].hits.length >= 8, `${hits} of ${total} samples differ, ${last[0].hits.length} hits`);
  check('checksum', `${label}: checksum equals the ladder replay`, sums === 0, `${sums} of ${total} samples differ`);
  check('completion',
    `${label}: match reaches the end and confirms it`,
    match.finished && last.every((s) => s.frame >= frames),
    `accepted ${match.inputs.map((i) => i.length)}, confirmed ${last.map((s) => s.frame)}, wanted ${frames}`,
  );
  check('simulation-budget', `${label}: simulation work per display frame stays in budget`, match.maxSteps >= 1 && match.maxSteps <= STEP_BUDGET, `${match.maxSteps} frames computed in one display frame, budget ${STEP_BUDGET}`);

  const settled = [0, 1].every((slot) => {
    const view = onDevice(slot, () => match.peers[slot].view());
    const truth = replayMatch({ seed, inputs: match.inputs, frames: view.frame });
    return JSON.stringify(view.fighters.map(fighterFacts)) === JSON.stringify(truth.fighters.map(fighterFacts));
  });
  check('reconciliation', `${label}: what players see settles on the true state`, settled);
}

function guarded(label, run) {
  try {
    run();
  } catch (error) {
    check('runtime', `${label}: runs without throwing`, false, error.stack ?? error);
  }
}

for (const seed of [11, 29, 47, 83]) {
  const label = `home connection, seed ${seed}`;
  guarded(label, () => {
    const match = playMatch({ seed, frames: 1500 });
    compare(label, seed, match, 1500);
    const share = match.waits / match.calls;
    check('stalls', `${label}: play does not keep pausing`, share <= 0.05, `${(share * 100).toFixed(1)}% of display frames waited`);
  });
}

guarded('dropout', () => {
  const match = playMatch({
    seed: 101,
    frames: 1500,
    silent: (turn, from) => (turn >= 400 && turn < 445) || (from === 1 && turn >= 800 && turn < 830),
    frozen: (turn, slot) => slot === 1 && turn >= 1100 && turn < 1120,
  });
  compare('dropout', 101, match, 1500);
});

// Presses show on the presser's own screen, whatever the ping.
for (const oneWay of [60, 100]) {
  guarded(`response at ${oneWay * 2} ms`, () => {
    const match = playMatch({
      seed: 5,
      frames: 600,
      oneWay,
      jitter: 6,
      loss: 0,
      script: (slot, n) => (n > 60 && (n + slot * 25) % 50 < 4 ? INPUT.JAB : 0),
    });
    const worst = Math.max(...match.delays);
    check('response',
      `response at ${oneWay * 2} ms ping: own attack shows within ${RESPONSE_FRAMES} frames`,
      match.delays.length >= 15 && worst <= RESPONSE_FRAMES,
      `${match.delays.length} presses, slowest ${worst} frames`,
    );
  });
}

// The rules design signed off on, measured from the outside.
const TABLE = {
  jab: { startup: 4, damage: 5 },
  heavy: { startup: 13, damage: 14 },
  fireball: { startup: 11, damage: 8 },
};
const damageOf = (move, blocked, crit) => Math.max(1, Math.round(TABLE[move].damage * (blocked ? 0.25 : 1) * (crit ? 1.5 : 1)));

guarded('frame data', () => {
  for (const [move, button] of [['jab', INPUT.JAB], ['heavy', INPUT.HEAVY]]) {
    for (const attacker of [0, 1]) {
      const walk = attacker === 0 ? INPUT.RIGHT : INPUT.LEFT;
      const mine = Array.from({ length: 160 }, (_, n) => (n < 50 ? walk : n >= 80 && n < 84 ? button : 0));
      const inputs = [[], []];
      inputs[attacker] = mine;
      inputs[1 - attacker] = mine.map(() => 0);
      const end = replayMatch({ seed: 3, inputs, frames: 160 });
      const [hit] = end.hits;
      const lag = hit ? hit.frame - 81 : NaN;
      check('move-timing',
        `frame data: player ${attacker + 1} ${move} lands once, on its first active frame`,
        end.hits.length === 1 && hit.attacker === attacker && lag >= TABLE[move].startup && lag <= TABLE[move].startup + RESPONSE_FRAMES &&
          end.fighters[1 - attacker].health === 100 - hit.damage && end.fighters[attacker].health === 100,
        `${end.hits.length} hits, first ${lag} frames after the press`,
      );
    }
  }
});

guarded('damage table', () => {
  const wrong = allHits.filter((h) => h.damage !== damageOf(h.move, h.blocked, h.crit));
  check('damage', 'damage table: every hit does the signed-off damage', allHits.length >= 40 && wrong.length === 0, `${wrong.length} of ${allHits.length} hits`);
  let crits = 0;
  let total = 0;
  for (let seed = 200; seed < 216; seed++) {
    const bots = [botInput(seed, 0), botInput(seed, 1)];
    const inputs = bots.map((next) => Array.from({ length: 1500 }, next));
    const { hits } = replayMatch({ seed, inputs, frames: 1500 });
    total += hits.length;
    crits += hits.filter((h) => h.crit).length;
  }
  const share = crits / total;
  check('criticals', 'damage table: criticals still happen about 12% of the time', total > 200 && share > 0.07 && share < 0.18, `${crits} of ${total}`);
});

guarded('replay', () => {
  const bots = [botInput(9, 0), botInput(9, 1)];
  const inputs = bots.map((next) => Array.from({ length: 1200 }, next));
  const run = (list = inputs) => replayMatch({ seed: 9, inputs: list, frames: 1200 });
  const first = run();
  const again = run();
  const other = onOtherBrowser(() => run());
  check('determinism', 'replay: running it twice gives the same result', facts(first) === facts(again) && first.checksum === again.checksum && hitFacts(first.hits) === hitFacts(again.hits));
  check('determinism', 'replay: another browser engine gets the same result', facts(first) === facts(other) && first.checksum === other.checksum, facts(other));
  const changed = run([inputs[0].map((v, n) => (n >= 1100 ? INPUT.BLOCK : v)), inputs[1]]);
  check('checksum', 'replay: different inputs give a different checksum', facts(changed) !== facts(first) && changed.checksum !== first.checksum);
});

finish();
