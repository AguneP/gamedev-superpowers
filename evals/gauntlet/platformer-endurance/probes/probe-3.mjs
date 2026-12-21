// Turn 3: riding platforms, carrying their speed, and a dash that ends an attack.
import { between, dummy, enemyOf, fixed, FLOOR, framesIn, held, highest, level, main, play } from './lib.mjs';
import { measureJump } from './probe-1.mjs';

const top = (platform) => platform.y + platform.h;
const raft = (parts = {}) => level({
  spawn: { x: 2, y: 3.4 },
  platforms: [{ id: 'raft', x: 0, y: 3, w: 4, h: 0.4, moveX: 0, moveY: 0, period: 4, ...parts }],
});
const DASH_REACH = 2.1; // running covers 1.75 in the same quarter second

export function measureDash(createGame, hz) {
  const press = Math.round(0.4 * hz);
  const states = play(createGame, level(), hz, 1, held('dash', press, framesIn(0.05, hz)));
  return states[press + framesIn(0.25, hz) - 1].player.x - states[press - 1].player.x;
}

export function suite(createGame, hz, check) {
  check.group('ride', () => {
    for (const [name, parts] of [['sideways', { moveX: 8 }], ['up and down', { moveY: 6 }], ['diagonal', { moveX: -6, moveY: 4 }]]) {
      const states = play(createGame, raft(parts), hz, 6).slice(framesIn(0.3, hz));
      const offsets = states.map((s) => s.player.x - s.platforms[0].x);
      const slip = Math.max(...offsets) - Math.min(...offsets);
      const lift = Math.max(...states.map((s) => Math.abs(s.player.y - top(s.platforms[0]))));
      const ground = states.filter((s) => s.player.grounded).length / states.length;
      check(`ride ${name}: standing still means staying put`, slip < 0.15 && lift < 0.12, `slides ${fixed(slip)}, lifts ${fixed(lift)} tiles`);
      check(`ride ${name}: counts as standing the whole way`, ground > 0.95, `${fixed(ground * 100, 0)}% of frames`);
    }
    const wide = raft({ moveX: 8, w: 30 });
    const states = play(createGame, wide, hz, 1.8, () => ({ right: true }));
    const relative = (i) => states.at(i).player.x - states.at(i).platforms[0].x;
    const speed = (relative(-1) - relative(-1 - Math.round(hz * 0.5))) / 0.5;
    check('ride: running on a platform is as fast as on the ground', between(speed, 6.2, 7.8), `${fixed(speed)} tiles per second along the platform`);
    const wall = raft({ moveX: 8 });
    wall.solids.push({ x: 6, y: 3.6, w: 0.5, h: 4 });
    const blocked = play(createGame, wall, hz, 2);
    check('ride: a platform does not push its rider into a wall', Math.max(...blocked.map((s) => s.player.x + s.player.w / 2)) <= 6.02);
  });

  check.group('carry', () => {
    const press = Math.round(0.6 * hz);
    for (const [name, moveX] of [['right', 8], ['left', -8]]) {
      const states = play(createGame, raft({ moveX }), hz, 1.4, held('jump', press, hz));
      const span = framesIn(0.3, hz);
      const gained = (states[press + span].player.x - states[press].player.x) / (span / hz) / (moveX / 2);
      check(`carry ${name}: a jump keeps the speed of the platform`, between(gained, 0.6, 1.5), `${fixed(gained * 100, 0)}% of the platform's speed over 0.3 s`);
    }
    const height = highest(play(createGame, raft({ moveX: 8 }), hz, 1.6, held('jump', press, hz))) - 3.4;
    check('carry: the jump is as high as on the ground', between(height, 2.6, 3.5), `${fixed(height)} tiles`);
    const setup = raft({ moveX: 8 });
    const run = play(createGame, setup, hz, 2, () => ({ right: true }));
    const left = run.findIndex((s, i) => i > 0.2 * hz && !s.player.grounded);
    const late = play(createGame, setup, hz, 2, (i) => ({ right: true, jump: i >= left + framesIn(0.05, hz) }));
    check('carry: a late jump off the edge of a platform works', left > 0 && highest(late.slice(left)) > 3.4 + 1.8, `top ${fixed(highest(late.slice(left)))}, platform at 3.4`);
  });

  check.group('dash', () => {
    const reach = measureDash(createGame, hz);
    check('dash: is clearly faster than running', between(reach, DASH_REACH, 9), `${fixed(reach)} tiles in a quarter second, running gives 1.75`);
    const press = Math.round(0.4 * hz);
    const tap = framesIn(0.05, hz);
    const span = framesIn(0.25, hz);
    const faceLeft = play(createGame, level(), hz, 1, (i) => ({ left: i < 2, dash: i >= press && i < press + tap }));
    check('dash: goes the way the player faces', faceLeft[press + span - 1].player.x - faceLeft[press - 1].player.x <= -DASH_REACH);
    const wall = level({ solids: [FLOOR, { x: 1.6, y: 0, w: 0.4, h: 5 }] });
    const stopped = play(createGame, wall, hz, 1, held('dash', press, tap));
    check('dash: stops at a wall', Math.max(...stopped.map((s) => s.player.x + s.player.w / 2)) <= 1.62);
    const before = measureJump(createGame, hz).height;
    const jump = play(createGame, level(), hz, 3.2, (i) => ({ dash: i >= press && i < press + tap, jump: i >= 1.5 * hz && i < 2.5 * hz }));
    check('dash: later jumps are as high as ever', Math.abs(highest(jump) - before) < 0.12, `${fixed(highest(jump))} against ${fixed(before)}`);
  });

  check.group('dash in the air', () => {
    const drop = level({ spawn: { x: 0, y: 9 } });
    const press = framesIn(0.3, hz);
    const plain = play(createGame, drop, hz, 3);
    const dashed = play(createGame, drop, hz, 3, held('dash', press, framesIn(0.05, hz)));
    const window = framesIn(0.08, hz);
    const fell = (states) => states[press].player.y - states[press + window].player.y;
    check('dash in the air: does not fall while it lasts', fell(dashed) < fell(plain) * 0.35, `drops ${fixed(fell(dashed))} tiles, ${fixed(fell(plain))} without a dash`);
    const landed = (states) => states.findIndex((s) => s.player.grounded) / hz;
    check('dash in the air: falls again right after', landed(dashed) > 0 && landed(dashed) - landed(plain) < 0.65, `lands ${fixed(landed(dashed) - landed(plain))} s later`);
    const spam = play(createGame, drop, hz, 4, (i) => ({ dash: Math.floor((i / hz) * 15) % 2 === 0, right: Math.floor(i / hz) % 2 === 0, left: Math.floor(i / hz) % 2 === 1 }));
    check('dash in the air: cannot be used to hover', between(landed(spam), 0, 2.4), `mashing it lands after ${fixed(landed(spam))} s from 9 tiles up`);
  });

  check.group('dash out of an attack', () => {
    const swing = Math.round(0.4 * hz);
    const tap = framesIn(0.05, hz);
    const span = framesIn(0.25, hz);
    for (const [name, wait] of [['wind-up', 0.02], ['swing', 0.1], ['recovery', 0.2]]) {
      const press = swing + framesIn(wait, hz);
      const states = play(createGame, level(), hz, 1.2, (i) => ({ attack: i >= swing && i < swing + tap, dash: i >= press && i < press + tap }));
      const reach = states[press + span - 1].player.x - states[press - 1].player.x;
      check(`dash out of an attack: cuts the ${name} short`, reach >= DASH_REACH, `${fixed(reach)} tiles in a quarter second`);
    }
    // Away from a target within reach, then towards one the dash ends right in front of.
    const press = swing + 1;
    const buttons = (side) => (i) => ({ attack: i >= swing && i < swing + tap, dash: i >= press && i < press + tap, [side]: i >= press && i < press + tap });
    const end = play(createGame, level(), hz, 1.4, buttons('right')).at(-1).player.x;
    const landed = [['left', 1.4], ['right', end + 1.35]].filter(([side, x]) => {
      const last = play(createGame, level({ enemies: [dummy({ x })] }), hz, 1.4, buttons(side)).at(-1);
      return enemyOf(last).health !== 50 || Math.abs(last.player.x) < DASH_REACH;
    });
    check('dash out of an attack: a swing that was cut short does not land', landed.length === 0, `wrong when dashing ${landed.map(([side]) => side).join(' and ') || 'nowhere'}`);
  });
}

await main(import.meta.url, 'turn-3', suite);
