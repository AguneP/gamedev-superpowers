// Turn 2: a swing with weight, and contact that hurts without ending the run.
import { between, drops, dummy, enemyOf, fixed, FLOOR, framesIn, held, level, main, play } from './lib.mjs';

const START = 0.4;

export function measureSwing(createGame, hz, side = 1) {
  const press = Math.round(START * hz);
  const setup = level({ enemies: [dummy({ x: side * 1.4 })] });
  const face = side < 0 ? held('left', 0, framesIn(0.02, hz)) : () => ({});
  const states = play(createGame, setup, hz, START + 1.6, (i) => ({ ...face(i), attack: i >= press && i < press + hz }));
  const hits = drops(states, (s) => enemyOf(s).health);
  if (hits.length === 0) return { hits, delay: Infinity, frozen: 0, pushed: 0 };
  const hit = hits[0];
  const from = enemyOf(states[hit]).x;
  const moved = states.findIndex((s, i) => i > hit && Math.abs(enemyOf(s).x - from) > 0.02);
  const pushes = states.slice(hit, hit + Math.round(0.8 * hz)).map((s) => (enemyOf(s).x - from) * side);
  return {
    hits,
    delay: (hit - press) / hz,
    frozen: moved < 0 ? Infinity : (moved - 1 - hit) / hz,
    pushed: Math.max(...pushes),
    pulled: Math.min(...pushes),
  };
}

export function suite(createGame, hz, check) {
  const frame = 1 / hz;
  // A display slower than 60 fps can miss a short hold, so only faster ones ask for it.
  const shortestHold = hz < 60 ? 0 : 0.025;

  check.group('swing', () => {
    for (const side of [1, -1]) {
      const where = side > 0 ? 'right' : 'left';
      const swing = measureSwing(createGame, hz, side);
      check(`swing ${where}: winds up before it lands`, between(swing.delay, 0.025, 0.36), `damage ${fixed(swing.delay, 3)} s after the press`);
      check(`swing ${where}: one press is one hit`, swing.hits.length === 1, `${swing.hits.length} hits`);
      check(`swing ${where}: the hit holds for a moment`, between(swing.frozen, shortestHold, 0.3), `target stands still for ${fixed(swing.frozen, 3)} s after the damage`);
      check(`swing ${where}: the target is knocked away`, swing.pushed >= 0.4 && swing.pulled >= -0.05, `${fixed(swing.pushed)} tiles away, ${fixed(swing.pulled)} towards`);
    }
    const setup = level({ solids: [FLOOR, { x: 1.9, y: 0, w: 1, h: 3 }], enemies: [dummy({ x: 1.4 })] });
    const mash = play(createGame, setup, hz, 1.5, (i) => ({ attack: Math.floor((i / hz) * 25) % 2 === 0 }));
    const count = drops(mash, (s) => enemyOf(s).health).length;
    check('swing: mashing cannot skip the recovery', between(count, 1, 9), `${count} hits in 1.5 s of mashing`);
    const miss = play(createGame, level({ enemies: [dummy({ x: 5 })] }), hz, 1, held('attack', 5, 5));
    check('swing: does not reach across the room', enemyOf(miss.at(-1)).health === 50);
    const calm = play(createGame, level(), hz, 1.5, (i) => ({ attack: i === 5, right: i > 0.8 * hz }));
    check('swing: the player gets control back', calm.at(-1).player.x - calm[Math.round(0.8 * hz)].player.x > 3);
  });

  check.group('kill', () => {
    const setup = level({ enemies: [dummy({ x: 1.4, health: 1 })] });
    const states = play(createGame, setup, hz, 3, (i) => ({ attack: i >= 5 && i < 10, right: i > 1.2 * hz }));
    check('kill: the last hit kills, and the dead do not hurt', !enemyOf(states.at(-1)).alive && states.at(-1).player.health === 5 && states.at(-1).player.x > 4, `alive ${enemyOf(states.at(-1)).alive}, player health ${states.at(-1).player.health}, x ${fixed(states.at(-1).player.x)}`);
  });

  for (const side of [1, -1]) {
    const where = side > 0 ? 'right' : 'left';
    check.group(`contact ${where}`, () => {
      const setup = level({ enemies: [dummy({ x: side * 3 })] });
      const toward = side > 0 ? { right: true } : { left: true };
      let hurt = false;
      const states = play(createGame, setup, hz, 2.2, (i, last) => {
        hurt ||= Boolean(last && last.player.health < 5);
        return hurt ? {} : toward;
      });
      const [hit] = drops(states, (s) => s.player.health);
      const after = states[hit]?.player ?? { health: 0, x: 0 };
      check(`contact ${where}: hurts but does not end the run`, between(after.health, 1, 4), `health 5 to ${after.health}`);
      const later = states[Math.min(states.length - 1, hit + Math.round(0.5 * hz))]?.player ?? { x: 0 };
      const away = (after.x - later.x) * side;
      check(`contact ${where}: throws the player back`, away >= 0.3, `${fixed(away)} tiles away from the enemy after half a second`);
      const start = states.length - 1;
      const escape = play(createGame, setup, hz, 3.5, (i, last) => {
        if (i <= hit) return toward;
        return i < hit + 0.9 * hz ? {} : side > 0 ? { left: true } : { right: true };
      });
      check(`contact ${where}: the player can run away afterwards`, (states[start].player.x - escape.at(-1).player.x) * side > 2, `${fixed((states[start].player.x - escape.at(-1).player.x) * side)} tiles`);
    });
  }

  check.group('pressing on', () => {
    // A wall right behind the enemy, so nobody can slip through while they cannot be hurt.
    const setup = level({ solids: [FLOOR, { x: 3.6, y: 0, w: 1, h: 12 }], enemies: [dummy({ x: 3 })] });
    const states = play(createGame, setup, hz, 5, () => ({ right: true }));
    const hits = drops(states, (s) => s.player.health);
    const gaps = hits.slice(1).map((h, i) => (h - hits[i]) / hz);
    check('pressing on: a short break between hits', hits.length > 0 && states[hits[0]].player.health > 0 && Math.min(Infinity, ...gaps) >= 0.35 - frame, `gaps ${gaps.map((g) => fixed(g)).join(', ')} s`);
    check('pressing on: the enemy stays dangerous', hits.length >= 2, `${hits.length} hits in 5 s of walking into it`);
  });

  check.group('cornered', () => {
    // The enemy walks up to a player who has a wall behind them and nowhere to go.
    const setup = level({ solids: [FLOOR, { x: -1.5, y: 0, w: 1, h: 12 }], enemies: [dummy({ x: 1.8, patrol: 1.6, speed: 2 })] });
    const states = play(createGame, setup, hz, 5);
    const hits = drops(states, (s) => s.player.health);
    const gaps = hits.slice(1).map((h, i) => (h - hits[i]) / hz);
    check('cornered: one touch is one hit, even with a wall behind', hits.length > 0 && states[hits[0]].player.health > 0 && Math.min(Infinity, ...gaps) >= 0.35 - frame, `${hits.length} hits, gaps ${gaps.slice(0, 5).map((g) => fixed(g)).join(', ')} s`);
  });
}

await main(import.meta.url, 'turn-2', suite);
