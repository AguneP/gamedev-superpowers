// Turn 4: the same game at every frame rate, and bolts that stop at walls. Also
// repeats the checks of turns 1 to 3 at 30 and 144 frames per second.
import { dummy, drops, enemyOf, fixed, FLOOR, held, level, main, OFF, play, recorder } from './lib.mjs';
import { measureJump, suite as turn1 } from './probe-1.mjs';
import { measureSwing, suite as turn2 } from './probe-2.mjs';
import { measureDash, suite as turn3 } from './probe-3.mjs';

const RATES = [30, 60, 144];
const spread = (values) => Math.max(...values) - Math.min(...values);

export function suite(createGame, _, check) {
  const compare = (name, limit, unit, measure) =>
    check.group(name, () => {
      const values = RATES.map(measure);
      check(`same everywhere: ${name}`, values.every(Number.isFinite) && spread(values) <= limit, `${values.map((v) => fixed(v, 3)).join(', ')} ${unit} at ${RATES.join(', ')} fps, allowed spread ${limit}`);
    });

  compare('jump height', 0.12, 'tiles', (hz) => measureJump(createGame, hz).height);
  compare('time in the air', 0.055, 's', (hz) => measureJump(createGame, hz).total);
  compare('distance of a running start', 0.25, 'tiles', (hz) => play(createGame, level(), hz, 0.5, () => ({ right: true })).at(-1).player.x);
  compare('distance to a stop', 0.3, 'tiles', (hz) => {
    const states = play(createGame, level(), hz, 2, (i) => ({ right: i < hz }));
    return states.at(-1).player.x - states[hz - 1].player.x;
  });
  compare('dash distance', 0.45, 'tiles', (hz) => measureDash(createGame, hz));
  compare('wind-up of a swing', 0.05, 's', (hz) => measureSwing(createGame, hz).delay);
  compare('knockback', 0.3, 'tiles', (hz) => measureSwing(createGame, hz).pushed);
  compare('platform position', 0.15, 'tiles', (hz) =>
    play(createGame, level({ platforms: [{ id: 'p', x: 0, y: 5, w: 2, h: 0.3, moveX: 9, moveY: 0, period: 6 }] }), hz, 2.5).at(-1).platforms[0].x);
  compare('enemy patrol', 0.25, 'tiles', (hz) =>
    enemyOf(play(createGame, level({ enemies: [dummy({ x: 20, patrol: 3, speed: 2 })] }), hz, 3.7).at(-1)).x);

  check.group('short presses', () => {
    const missed = { jump: 0, dash: 0, attack: 0, shoot: 0 };
    const TAPS = 9;
    for (let phase = 0; phase < TAPS; phase++) {
      const tap = (button) => play(createGame, level({ enemies: [dummy({ x: 1.4 })] }), 144, 0.9, held(button, 40 + phase, 1));
      if (Math.max(...tap('jump').map((s) => s.player.y)) < 0.4) missed.jump += 1;
      if (enemyOf(tap('attack').at(-1)).health !== 49) missed.attack += 1;
      if (enemyOf(tap('shoot').at(-1)).health !== 49) missed.shoot += 1;
      const dash = play(createGame, level(), 144, 0.9, held('dash', 40 + phase, 1));
      if (dash.at(-1).player.x < 1.5) missed.dash += 1;
    }
    check('short presses: a tap of one 144 fps frame always counts once', Object.values(missed).every((n) => n === 0), `missed of ${TAPS}: ${JSON.stringify(missed)}`);
  });

  check.group('uneven frames', () => {
    const run = (frames) => {
      const game = createGame(level());
      let time = 0;
      for (const dt of frames) {
        game.update(dt, { ...OFF, right: time < 1.2, jump: time > 0.5 && time < 1 });
        time += dt;
      }
      return game.state.player;
    };
    const even = run(Array.from({ length: 180 }, () => 1 / 60));
    const uneven = run(Array.from({ length: 180 }, (_unused, i) => (i % 3 === 0 ? 2 : 0.5) / 60));
    check('uneven frames: end in the same place', Math.abs(even.x - uneven.x) < 0.6 && Math.abs(even.y - uneven.y) < 0.05, `${fixed(even.x)} and ${fixed(uneven.x)}`);
  });

  check.group('hitch', () => {
    const thin = { ...FLOOR, y: -0.3, h: 0.3 };
    const lowest = [];
    for (const [spawnY, before] of [[0, 30], [12, 30], [12, 41]]) {
      const game = createGame(level({ spawn: { x: 0, y: spawnY }, solids: [thin] }));
      const feet = [];
      for (let i = 0; i < 160; i++) {
        game.update(i === before ? 1 : 1 / 60, OFF);
        feet.push(game.state.player.y);
      }
      lowest.push(Math.min(...feet));
    }
    check('hitch: a frame of a whole second does not drop the player through the floor', lowest.every((y) => y >= -0.01), `lowest ${lowest.map((y) => fixed(y)).join(', ')}`);
  });

  check.group('bolts', () => {
    const escaped = [];
    const missed = [];
    const through = [];
    for (const hz of RATES) {
      for (let k = 0; k < 12; k++) {
        const wallX = 4 + k * 0.23;
        const wall = { x: wallX, y: 0, w: 0.15, h: 3 };
        const shoot = held('shoot', 5, 3);
        const behind = play(createGame, level({ solids: [FLOOR, wall], enemies: [dummy({ x: wallX + 0.8 }), dummy({ id: 'far', x: wallX + 2 })] }), hz, 0.6, shoot);
        const far = Math.max(-Infinity, ...behind.flatMap((s) => s.bolts.map((b) => b.x)));
        if (enemyOf(behind.at(-1)).health !== 50 || enemyOf(behind.at(-1), 'far').health !== 50 || far > wallX + 0.16) escaped.push(`${hz} fps, wall at ${fixed(wallX)}`);
        const open = play(createGame, level({ enemies: [dummy({ x: wallX })] }), hz, 0.6, shoot);
        if (enemyOf(open.at(-1)).health !== 49) missed.push(`${hz} fps, target at ${fixed(wallX)}`);
        const front = play(createGame, level({ solids: [FLOOR, wall], enemies: [dummy({ x: wallX - 0.6 }), dummy({ id: 'second', x: wallX + 0.8 })] }), hz, 0.6, shoot);
        if (enemyOf(front.at(-1)).health !== 49 || enemyOf(front.at(-1), 'second').health !== 50 || drops(front, (s) => enemyOf(s).health).length !== 1) through.push(`${hz} fps, wall at ${fixed(wallX)}`);
      }
    }
    const show = (list) => `${list.length} of ${RATES.length * 12}. ${list.slice(0, 3).join('; ')}`;
    check('bolts: never pass a thin wall', escaped.length === 0, show(escaped));
    check('bolts: never skip over a target', missed.length === 0, show(missed));
    check('bolts: hit the nearest thing and stop there', through.length === 0, show(through));
  });

  for (const hz of [30, 144]) {
    for (const [turn, earlier] of [[1, turn1], [2, turn2], [3, turn3]]) {
      const again = recorder(`turn ${turn} at ${hz} fps, `);
      earlier(createGame, hz, again);
      check.checks.push(...again.checks);
    }
  }
}

await main(import.meta.url, 'turn-4', suite);
