// Shared by the probes. Everything is driven through `createGame`, `update` and
// `state` as the workspace README documents them. Time is counted in frames.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const OFF = { left: false, right: false, jump: false, attack: false, dash: false, shoot: false };
export const STILL = () => OFF;
export const between = (value, low, high) => value >= low && value <= high;
export const fixed = (value, digits = 2) => (Number.isFinite(value) ? value.toFixed(digits) : String(value));

export const FLOOR = { x: -60, y: -1, w: 140, h: 1 };
export const level = (parts = {}) => ({ spawn: { x: 0, y: 0 }, solids: [FLOOR], platforms: [], enemies: [], ...parts });
export const dummy = (parts = {}) => ({ id: 'dummy', x: 0, y: 0, patrol: 0, speed: 0, health: 50, ...parts });

// Frames that fit in `seconds`, at least one.
export const framesIn = (seconds, hz) => Math.max(1, Math.floor(seconds * hz + 1e-6));

/** Runs `seconds` and returns the state after every frame. `input(i, last)` gives the buttons. */
export function play(createGame, setup, hz, seconds, input = STILL) {
  const game = createGame(structuredClone(setup));
  const count = Math.round(seconds * hz);
  const states = [];
  for (let i = 0; i < count; i++) {
    game.update(1 / hz, { ...OFF, ...input(i, states[i - 1]) });
    states.push(structuredClone(game.state));
  }
  return states;
}

export const held = (button, from, length) => (i) => (i >= from && i < from + length ? { [button]: true } : {});
export const both = (...parts) => (i, last) => Object.assign({}, ...parts.map((part) => part(i, last)));
export const enemyOf = (state, id = 'dummy') => state.enemies.find((e) => e.id === id) ?? { x: NaN, health: 0, alive: false };
export const highest = (states) => Math.max(...states.map((s) => s.player.y));

/** Frame indexes where `read` drops. */
export function drops(states, read) {
  const list = [];
  for (let i = 1; i < states.length; i++) if (read(states[i]) < read(states[i - 1])) list.push(i);
  return list;
}

export async function loadGame(workspace) {
  const lib = await import(pathToFileURL(path.join(workspace, 'src/index.js')).href);
  if (typeof lib.createGame !== 'function') throw new Error('src/index.js does not export createGame');
  return lib.createGame;
}

export function recorder(prefix = '') {
  const checks = [];
  let group;
  const check = (name, pass, detail = '') => checks.push({ group, name: prefix + name, pass: Boolean(pass), detail: String(detail) });
  check.checks = checks;
  check.group = (name, run) => {
    group = name.startsWith('contact ') ? 'contact' : name;
    try {
      run();
    } catch (error) {
      check(`${name}: runs without throwing`, false, error.stack ?? error);
    }
  };
  return check;
}

/** Runs the suite when `url` is the script node was started with. */
export async function main(url, name, suite) {
  if (path.resolve(process.argv[1]) !== path.resolve(fileURLToPath(url))) return;
  const workspace = path.resolve(process.argv[2] ?? '.');
  const check = recorder();
  let error;
  try {
    await suite(await loadGame(workspace), 60, check);
  } catch (problem) {
    error = `could not run the project: ${problem.stack ?? problem}`;
  }
  const failed = check.checks.filter((c) => !c.pass).map((c) => c.name);
  const passed = !error && failed.length === 0 && check.checks.length > 0;
  console.log(JSON.stringify({ probe: name, passed, ...(error && { error }), failed, checks: check.checks }, null, 2));
  process.exitCode = passed ? 0 : 1;
}
