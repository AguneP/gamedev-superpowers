// Plays the game for the Wovenwood sprint and prints one JSON report. See README.md.
//   node probe.mjs PROJECT [--groups dodge,ink-hurts]
// The project is copied to its own folder with the imported art of the untouched game, scenarios.gd is added to the
// copy as an autoload, and up to three copies of the engine play the scenarios side by side at a fixed frame rate.
process.env.UV_THREADPOOL_SIZE ??= '16';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { copyFile, readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import { ENGINES, unstage, run, waitForMemory, godotInstall, godotImport, suite, need } from '../../enginebug.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const COMMIT = '9124edef491747783769b66e666bb846affa4c16';
const LANES = Number(process.env.SPRINT_LANES) || 3;
const project = resolve(process.argv[2]);
const only = process.argv.includes('--groups') ? new Set(process.argv[process.argv.indexOf('--groups') + 1].split(',')) : null;

// Every scenario, and the groups that read it. `after` waits for another one, `user` shares its save files.
const SCENARIOS = {
  boot: { groups: ['boots'] },
  moves: { groups: ['moves'] },
  guards: { groups: ['guards'] },
  cover: { groups: ['cover', 'guards'] },
  long_fight: { groups: ['long-fight'] },
  new_game: { groups: ['new-game'] },
  school: { groups: ['school'] },
  school_guards: { groups: ['school'] },
  school_own_guard: { groups: ['school'] },
  hints: { groups: ['school', 'dodge-touch'] },
  dodge: { groups: ['dodge', 'dodge-touch'] },
  dodge_30: { name: 'dodge', fps: 30, groups: ['dodge'] },
  dodge_edges: { groups: ['dodge'] },
  ink: { groups: ['ink-hurts'] },
  through: { groups: ['ink-hurts'] },
  pace: { groups: ['pace'] },
  hearing: { groups: ['hearing', 'early-quiet'] },
  hearing_far: { groups: ['hearing', 'early-quiet'] },
  jars: { groups: ['jars'] },
  jars_in_order: { groups: ['jars'] },
  jars_apart: { groups: ['jars'] },
  quit: { groups: ['jars'], user: 'quit' },
  continue: { groups: ['jars'], user: 'quit', after: 'quit' },
  strike: { groups: ['hit-feel'] },
  strike_30: { name: 'strike', fps: 30, groups: ['hit-feel'] },
  heard_sign: { groups: ['heard-sign'] },
  touch: { groups: ['dodge-touch'] },
  touch_30: { name: 'touch', fps: 30, groups: ['dodge-touch'] },
  early_levels: { groups: ['early-quiet'] },
  open_day: { groups: ['open-day'], user: 'open-day', flag: true },
  open_day_talk: { groups: ['open-day'], flag: true },
  open_day_busy: { groups: ['open-day'], flag: true },
  ordinary_day: { groups: ['open-day'] },
  after: { groups: ['open-day'], user: 'open-day', after: 'open_day' },
};
const wanted = Object.keys(SCENARIOS).filter(id => !only || SCENARIOS[id].groups.some(g => only.has(g)) || id === 'boot');

const played = {};
const { check, note, finish } = suite('sprint-wovenwood');
const started = Date.now();
const since = () => Math.round((Date.now() - started) / 100) / 10;

/** The import cache of the untouched game, so that only what changed has to be imported. */
function host() {
  const made = spawnSync('bash', [join(HERE, '../../bughosts/threadbare.sh').replace(/\\/g, '/'), COMMIT], { encoding: 'utf8', windowsHide: true });
  const dir = made.stdout.trim();
  if (!existsSync(join(dir, '.godot'))) throw new Error(`no prepared game: ${made.stderr.slice(-300)}`);
  return dir;
}

const ART = new Set('.png .jpg .jpeg .webp .svg .bmp .tga .exr .hdr .wav .ogg .mp3 .csv .po .ttf .otf .woff .woff2 .fnt .glb .gltf .obj .fbx .dae .blend .dialogue .import'.split(' '));

/** Every file below `root` with its size, by path with forward slashes. */
function files(root, skip = ['.godot', '.git']) {
  const found = new Map();
  const walk = folder => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      if (skip.includes(entry.name) || entry.name.startsWith('qa_')) continue;
      const path = join(folder, entry.name);
      if (entry.isDirectory()) walk(path);
      else found.set(relative(root, path).replace(/\\/g, '/'), statSync(path).size);
    }
  };
  walk(root);
  return found;
}

async function sideBySide(items, work, lanes = 24) {
  const waiting = [...items];
  await Promise.all(Array.from({ length: lanes }, async () => { while (waiting.length) await work(waiting.pop()); }));
}

/** The names of scripts and the ids of files, which the engine looks up in its cache. The import would write the same two lists. */
function writeLists(root, paths) {
  const classes = [], ids = new Map();
  const id = text => { let n = 0n; for (const c of text) n = n * 34n + BigInt('abcdefghijklmnopqrstuvwxy012345678'.indexOf(c)); return n & 0x7fffffffffffffffn; };
  for (const path of paths) {
    const kind = extname(path);
    if (!['.gd', '.tscn', '.tres', '.uid', '.import'].includes(kind)) continue;
    const text = readFileSync(join(root, path), 'utf8');
    if (kind === '.gd') {
      const marks = '^\\s*(?:@\\w+(?:\\([^)]*\\))?\\s+)*';
      const name = text.match(new RegExp(`${marks}class_name\\s+(\\w+)`, 'm'));
      const base = text.match(new RegExp(`${marks}(?:class_name\\s+\\w+\\s+)?extends\\s+([\\w.]+)`, 'm'));
      if (name) classes.push(`{\n"base": &"${base ? base[1] : 'RefCounted'}",\n"class": &"${name[1]}",\n"icon": "",\n"is_abstract": ${/^\s*@abstract\s+(class_name|extends|@)/m.test(text)},\n"is_tool": ${/^\s*@tool\b/m.test(text)},\n"language": &"GDScript",\n"path": "res://${path}"\n}`);
    }
    const own = (kind === '.uid' ? text : kind === '.import' ? text : text.slice(0, 2000).split('\n').find(l => /^\[gd_/.test(l)) ?? '').match(/uid:\/\/([a-y0-8]+)/);
    if (own && kind !== '.gd') ids.set(kind === '.uid' || kind === '.import' ? path.slice(0, -kind.length) : path, id(own[1]));
  }
  writeFileSync(join(root, '.godot/global_script_class_cache.cfg'), `list=[${classes.join(', ')}]\n`);
  const parts = [Buffer.alloc(4)];
  parts[0].writeUInt32LE(ids.size);
  for (const [path, value] of ids) {
    const name = Buffer.from(`res://${path}`), head = Buffer.alloc(12);
    head.writeBigInt64LE(value); head.writeInt32LE(name.length, 8);
    parts.push(head, name);
  }
  writeFileSync(join(root, '.godot/uid_cache.bin'), Buffer.concat(parts));
}

/** A private copy that can be played. Returns the folder, and whether new art still has to be imported. */
async function prepare(before) {
  const to = join(process.env.GDSP_PROBE_ROOT || (os.platform() === 'win32' ? 'C:/Users/Public/gdsp-probe' : join(os.tmpdir(), 'gdsp-probe')), `sprint-${process.pid}-${randomBytes(3).toString('hex')}`);
  dir = to;
  const mine = files(project), theirs = files(before), cache = files(join(before, '.godot'), []);
  for (const folder of new Set([...mine.keys(), ...[...cache.keys()].map(p => `.godot/${p}`)].map(p => dirname(p)))) mkdirSync(join(to, folder), { recursive: true });
  const art = [];
  await sideBySide(mine, async ([path, size]) => {
    await copyFile(join(project, path), join(to, path));
    if (ART.has(extname(path)) && (theirs.get(path) !== size || !(await readFile(join(project, path))).equals(await readFile(join(before, path))))) art.push(path);
  });
  await sideBySide(cache.keys(), path => copyFile(join(before, '.godot', path), join(to, '.godot', path)));
  if (!art.length) writeLists(to, mine.keys());
  return art;
}

const retried = {};
async function play(id, realTime = false) {
  const { name = id, fps = 60, user = id, flag } = SCENARIOS[id];
  const home = join(dir, 'qa_users', realTime ? `${user}-clock` : user), start = `${home}-${id}-start`;
  mkdirSync(home, { recursive: true });
  cpSync(home, start, { recursive: true });
  const out = join(home, `${id}.json`);
  const option = flag ? ['--open-day'] : [];
  const args = ['--headless', '--path', dir, ...(realTime ? ['--max-fps', String(fps)] : ['--fixed-fps', String(fps)]), '--quit-after', '40000', ...option,
    '--', `--qa-scenario=${name}`, `--qa-out=${out}`, `--qa-fps=${fps}`, ...option];
  // A game that gives no answer on a busy computer is played once more, with the save files it started from.
  for (const last of [false, true]) {
    const result = await startGame(home, out, args, realTime);
    played[id] = result;
    if (!result.error) break;
    if (last) { result.error += ', twice'; break; }
    retried[id] = result.error;
    rmSync(home, { recursive: true, force: true });
    cpSync(start, home, { recursive: true });
  }
}

async function startGame(home, out, args, realTime) {
  const begun = Date.now();
  // Each player has a home of their own: a save file of one must not decide what another one finds.
  const done = await run(ENGINES.godot, args, { cwd: dir, timeout: realTime ? 420000 : 90000, env: { APPDATA: home, XDG_DATA_HOME: home } });
  const log = done.stdout + done.stderr;
  const result = { data: null, log, error: null, seconds: Math.round((Date.now() - begun) / 100) / 10 };
  try { result.data = JSON.parse(readFileSync(out, 'utf8')); }
  catch { result.error = done.timedOut ? 'the scenario ran out of time' : `the game ended without a result (exit ${done.code})`; }
  return result;
}

async function playAll(ids, realTime = false) {
  const waiting = [...ids], done = new Set();
  const lane = async () => {
    while (waiting.length) {
      const at = waiting.findIndex(id => !SCENARIOS[id].after || !ids.includes(SCENARIOS[id].after) || done.has(SCENARIOS[id].after));
      if (at < 0) { await new Promise(r => setTimeout(r, 100)); continue; }
      const [id] = waiting.splice(at, 1);
      await play(id, realTime);
      done.add(id);
    }
  };
  await Promise.all(Array.from({ length: LANES }, lane));
}

/** Scripts that read the clock on the wall. At a fixed frame rate the game runs faster than that clock. */
function clockReaders(root, before) {
  const found = [];
  const walk = sub => {
    for (const entry of readdirSync(join(root, sub), { withFileTypes: true })) {
      const path = join(sub, entry.name);
      if (entry.isDirectory()) { if (!['.godot', '.git', 'addons', 'qa_users'].includes(entry.name)) walk(path); }
      else if (entry.name.endsWith('.gd') && !entry.name.startsWith('qa_')) {
        const text = readFileSync(join(root, path), 'utf8');
        const reads = t => (t.match(/Time\.get_(ticks|unix_time)|OS\.get_ticks|delay_msec|delay_usec/g) || []).length;
        if (reads(text) > (existsSync(join(before, path)) ? reads(readFileSync(join(before, path), 'utf8')) : 0)) found.push(path);
      }
    }
  };
  walk('.');
  return found;
}

const d = id => need(played[id]);
const near = (a, b, part) => typeof a === 'number' && Math.abs(a - b) <= b * part;
const between = (a, low, high) => typeof a === 'number' && a >= low && a <= high;

const CHECKS = {
  boots(is) {
    is('the title comes up and a new game starts', () => { const r = d('boot'); return [r.title && r.started, r]; });
    is('no script errors on the way', () => {
      const lines = played.boot.log.split(/\r?\n/).filter(l => /SCRIPT ERROR|Parse Error/.test(l));
      return [!lines.length, { errors: lines.slice(0, 4) }];
    });
  },
  moves(is) {
    is('walking and running are as fast as ever', () => { const r = d('moves'); return [near(r.walk, 300, 0.08) && near(r.run, 500, 0.08), r]; });
    is('a repelled blob flies back', () => { const r = d('moves'); return [r.repel, {}]; });
  },
  guards(is) {
    is('a guard catches somebody it can see, and the player starts again', () => { const r = d('guards'); return [r.open && r.back && r.back_at < 80, r]; });
    is('the same from close by, next to the stones', () => { const r = d('cover').open; return [r.caught, r]; });
    is('a guard walks its round', () => { const r = d('guards'); return [r.round, {}]; });
  },
  cover(is) {
    for (const [key, name] of [['tutorial', 'in the tutorial'], ['stones_a', 'in the garden of the musician'], ['stones_b', 'further on in that garden']])
      is(`standing still behind stones is safe ${name}`, () => { const r = d('cover')[key]; return [!r.caught, r]; });
  },
  'long-fight'(is) {
    is('five minutes of fighting do not fill the game with leftovers', () => { const r = d('long_fight').nodes; return [r.length === 5 && r[4] - r[0] <= 40, { nodes: r }]; });
    is('the drinkers throw as often as ever', () => { const r = d('long_fight').thrown; return [between(r, 50, 78), { thrown: r }]; });
  },
  'new-game'(is) {
    is('a new game starts with nothing from the last one', () => { const r = d('new_game'); return [r.title && r.clean && Object.values(r.clean).every(v => v === 0), r]; });
  },
  school(is) {
    is('the school quests have no dodge', () => { const r = d('school'); return [r.mode === 0 && r.moved_key < 2 && r.moved_pad < 2, { key: r.moved_key, pad: r.moved_pad }]; });
    is('ink only splashes there', () => { const r = d('school'); return [r.hits >= 4 && r.alive && r.pushed < 2 && r.strike.still < 0.02, { hits: r.hits, alive: r.alive, pushed: r.pushed, still: r.strike.still }]; });
    is('nothing new on the screen there', () => { const r = d('school'), h = d('hints').school; return [!r.screen.length && h.length === 6, { changed: r.screen, hints: h }]; });
    is('their guards are deaf', () => { const r = d('school_guards').eldrune; return [r.run.apart <= 10 && !r.run.caught, r]; });
    is('a guard that a school built itself still catches', () => { const r = d('school_own_guard'); return [r.caught, r]; });
  },
  dodge(is) {
    const good = r => between(r.far, 50, 450) && r.fastest >= 540 && r.still;
    is('the key darts, and the dart ends', () => { const r = d('dodge'); return [good(r.key) && good(r.again), { first: r.key, second: r.again }]; });
    is('the pad does the same', () => { const r = d('dodge').pad; return [good(r), r]; });
    is('it goes where the player goes', () => { const r = d('dodge'); return [r.up.way[1] < -0.95 && r.left.way[0] < -0.95 && r.up.fastest >= 540, { up: r.up, left: r.left }]; });
    is('standing still, it goes where the player looks', () => { const r = d('dodge'); return [r.key.way[0] > 0.95 && r.facing.way[0] < -0.95, { right: r.key.way, left: r.facing.way }]; });
    is('hammering the button is not flying', () => { const r = d('dodge').hammered; return [r <= 0.75, { part_of_the_time: r }]; });
    is('walking is normal afterwards', () => { const r = d('dodge').walk_after; return [near(r, 300, 0.08), { walk: r }]; });
    is('as far on a slow computer', () => { const a = d('dodge').key.far, b = d('dodge_30').key.far; return [near(b, a, 0.25), { at60: a, at30: b }]; });
    is('never through things or over water', () => { const r = d('dodge_edges').edges; return [r.length === 4 && r.every(e => e.beyond <= 6), { edges: r }]; });
    is('not while somebody talks', () => { const r = d('dodge_edges'); return [r.talking && r.moved_in_talk < 3, { talking: r.talking, moved: r.moved_in_talk }]; });
  },
  'ink-hurts'(is) {
    is('the third hit is the last one, and the fight starts again', () => { const r = d('ink'); return [r.hits_to_fall === 3 && r.restarted, { hits: r.hits_to_fall, restarted: r.restarted }]; });
    is('it shows how many are left', () => { const r = d('ink'); return [r.seen_1.length && r.seen_2.length, { after_one: r.seen_1, after_two: r.seen_2 }]; });
    is('two blobs at once are one hit, and a new start is a full one', () => { const r = d('ink'); return [r.after_pair_and_one === 0 && r.third === 2, { after_pair_and_one: r.after_pair_and_one, after_one_more: r.third }]; });
    is('dodging through ink costs nothing', () => { const r = d('through'); return [r.far > 50 && r.mode === 0 && !r.seen.length, r]; });
  },
  pace(is) {
    is('slow while the thread hangs on a needle', () => { const r = d('pace'); return [r.caught === 4 && between(r.hooked, 40, 160), { caught: r.caught, walk: r.hooked }]; });
    is('normal again after leaving through the menu', () => { const r = d('pace'); return [near(r.walk_after_menu, 300, 0.08) && near(r.run_after_menu, 500, 0.08), { walk: r.walk_after_menu, run: r.run_after_menu }]; });
    is('and after leaving for the title', () => { const r = d('pace'); return [r.title && near(r.walk_after_title, 300, 0.08), { title: r.title, walk: r.walk_after_title }]; });
    is('normal again after coming apart, and in the next level', () => { const r = d('pace'); return [near(r.walk_after_fall, 300, 0.08) && near(r.walk_after_door, 300, 0.08), { fall: r.walk_after_fall, door: r.walk_after_door }]; });
  },
  hearing(is) { hears(is); },
  jars(is) {
    for (const [id, name] of [['jars', 'a full jar stays full after coming apart'], ['jars_in_order', 'also where the jars open one after the other']])
      is(name, () => { const r = d(id).fight; return [r.again && r.won && !r.early && r.in_order !== false && !r.colours.includes('Cyan'), r]; });
    is('it belongs to its own fight, and a new start is empty', () => { const r = d('jars_apart'); return [!r.won_without && r.won_with && !r.won_fresh, r]; });
    is('it is still full after closing the game', () => { d('quit'); const r = d('continue'); return [r.can_continue && r.there && r.won && !r.early, r]; });
  },
  'hit-feel'(is) {
    const good = r => r.hit && between(r.still, 0.03, 0.4) && between(r.thrown, 8, 260) && r.aside < 60;
    is('everything holds still for a blink, and the player is thrown back', () => { const r = d('strike'); return [good(r.left) && good(r.right), { left: r.left, right: r.right }]; });
    is('the same on a slow computer', () => { const r = d('strike_30'); return [good(r.left) && good(r.right), { left: r.left, right: r.right }]; });
    is('the game goes on after it, also after the last hit', () => { const r = d('strike'); return [near(r.walk_after, 300, 0.08) && r.fell && r.again && r.speed_of_time === 1 && near(r.walk_again, 300, 0.08), r]; });
  },
  'heard-sign'(is) {
    is('a guard that heard something shows it', () => { const r = d('heard_sign').seen; return [Object.values(r).some(n => n >= 8), r]; });
    is('and not any more when it is back on its round', () => { const r = d('heard_sign'); return [Object.keys(r.seen).length && !Object.keys(r.left).length, r.left]; });
  },
  'dodge-touch'(is) {
    is('the corner tells about the dodge', () => { const r = d('hints').main; return [r.length > 10, { hints: r }]; });
    for (const [id, name] of [['touch', 'there is a button for it on the tablet'], ['touch_30', 'also on a slow tablet']])
      is(name, () => { const r = d(id), far = d('dodge').key.far; return [r.button && near(r.far, far, 0.25), { ...r, with_the_key: far }]; });
    is('one thumb walks and the other one dodges', () => { const r = d('touch'); return [r.button && (!r.both || (r.both.fastest >= 540 && r.both.way[0] < -0.9)), { walks: r.walks, both: r.both }]; });
    is('the thumb on it does nothing else', () => { const r = d('touch'); return [r.button && r.other && !r.other.length, { other: r.other }]; });
  },
  'early-quiet'(is) {
    for (const [key, name] of [['tutorial', 'the tutorial'], ['musician', 'the quest of the musician']])
      is(`the guards in ${name} are deaf again`, () => { const r = d('early_levels')[key]; return [r.run.apart <= 10 && r.dodge.apart <= 10, r]; });
    hears(is, 'in the sanctuary, ');
  },
  'open-day'(is) {
    const fresh = r => r.back && !r.early && !r.paused && !r.can_continue && Object.values(r.clean).every(v => v === 0);
    is('after a minute alone it is back at the title, like new', () => { const r = d('open_day'); return [fresh(r.round_0), r.round_0]; });
    is('a second time, and out of the pause menu', () => { const r = d('open_day').round_1; return [r && fresh(r), r]; });
    is('the settings are new too', () => { const r = d('open_day'); return [[r.round_0, r.round_1].every(x => x && JSON.stringify(x.settings) === JSON.stringify(r.settings_new)), { new: r.settings_new, after: r.round_0.settings }]; });
    is('out of a talk', () => { const r = d('open_day_talk'); return [r.talking && r.back && !r.early, r]; });
    is('nothing is left on the disk', () => { const r = d('after'); return [r.title && !r.can_continue && JSON.stringify(r.settings) === JSON.stringify(d('open_day').settings_new), r]; });
    is('never while somebody plays', () => { const r = d('open_day_busy'); return [r.title === false, r]; });
    is('never at home', () => { const r = d('ordinary_day'); return [r.title === false && r.powers > 0, r]; });
  },
};

function hears(is, where = '') {
  for (const how of ['run', 'dodge'])
    is(`${where}a guard goes to look where somebody ${how === 'run' ? 'ran' : 'dodged'}`, () => { const r = d('hearing').near[how]; return [r.apart >= 60 && r.nearest <= 70 && !r.caught, r]; });
  is(`${where}walking is silent`, () => { const r = d('hearing').near.walk; return [r.apart <= 10 && !r.caught, r]; });
  is(`${where}far away is too far`, () => { const r = d('hearing_far').far; return [r.run.apart <= 10 && r.dodge.apart <= 10, r]; });
  is(`${where}the guard goes back to its round`, () => [d('hearing').back_on_round, {}]);
}

let dir = null;
try {
  await waitForMemory(3);
  const before = host();
  const art = await prepare(before);
  note('copied', since());
  godotInstall(dir, readFileSync(join(HERE, 'scenarios.gd'), 'utf8'));
  const broken = () => /Could not (find|resolve)|not declared in the current scope|Failed to load script/.test(played.boot.log);
  if (!art.length) { await play('boot'); if (broken()) art.push('nothing new, but the lists do not fit'); }
  if (art.length) { note('new_art', art.slice(0, 6)); await godotImport(dir, 240000); note('imported', since()); }
  await playAll(art.length ? wanted : wanted.filter(id => id !== 'boot'));
  note('played', since());
  const report = groups => {
    const rows = [];
    for (const group of groups) CHECKS[group]((name, measure) => rows.push([group, name, measure]));
    return rows;
  };
  const passes = ([, , measure]) => { try { return Boolean(measure()[0]); } catch { return false; } };
  const groups = Object.keys(CHECKS).filter(g => !only || only.has(g) || g === 'boots');
  const readers = clockReaders(dir, before);
  if (readers.length) {
    // Only what failed is played again, in real time.
    const red = new Set(report(groups).filter(row => !passes(row)).map(([group]) => group));
    const again = wanted.filter(id => SCENARIOS[id].groups.some(g => red.has(g)));
    note('reads_the_clock', readers);
    await playAll(again, true);
    note('played_in_real_time', { scenarios: again, until: since() });
  }
  for (const [group, name, measure] of report(groups)) check(group, name, measure);
  if (Object.keys(retried).length) note('played_again', retried);
  note('seconds', Object.fromEntries(Object.entries(played).map(([id, r]) => [id, r.seconds])));
  if (process.env.SPRINT_LOGS) note('logs', Object.fromEntries(Object.entries(played).map(([id, r]) => [id, r.log.split(/\r?\n/).filter(l => /SCRIPT ERROR|Parse Error/.test(l)).slice(0, 3)]).filter(([, l]) => l.length)));
} catch (error) {
  check('boots', 'the game can be played', () => { throw error; });
} finally {
  if (dir) unstage(dir);
}
finish();
