// Turn 1: ledges, early presses and the shape of the jump.
import { between, fixed, FLOOR, framesIn, held, highest, level, main, play } from './lib.mjs';

const START = 0.5;
const LEDGE = level({ spawn: { x: 0, y: 6 }, solids: [FLOOR, { x: -10, y: 5, w: 12, h: 1 }] });

export function measureJump(createGame, hz, setup = level()) {
  const press = Math.round(START * hz);
  const states = play(createGame, setup, hz, START + 2.5, held('jump', press, hz));
  const ground = states[press - 1].player.y;
  const air = states.slice(press);
  const top = air.reduce((best, s, i) => (s.player.y > air[best].player.y + 1e-9 ? i : best), 0);
  const land = air.findIndex((s, i) => i > top && s.player.grounded);
  return { height: air[top].player.y - ground, rise: (top + 1) / hz, fall: (land - top) / hz, total: (land + 1) / hz };
}

export function suite(createGame, hz, check) {
  const frame = 1 / hz;

  check.group('jump', () => {
    const jump = measureJump(createGame, hz);
    check('jump: still rises about 3 tiles', between(jump.height, 2.6, 3.5), `${fixed(jump.height)} tiles`);
    check('jump: is over sooner than before', between(jump.total, 0.4, 1.0), `${fixed(jump.total)} s in the air, was 1.42`);
    check('jump: comes down at least as fast as it goes up', jump.fall <= jump.rise * 1.08 + frame, `up ${fixed(jump.rise)} s, down ${fixed(jump.fall)} s`);
    const long = play(createGame, level(), hz, 3.5, held('jump', Math.round(START * hz), 3 * hz));
    let landings = 0;
    for (let i = 1; i < long.length; i++) if (long[i].player.grounded && !long[i - 1].player.grounded && i > START * hz) landings += 1;
    check('jump: holding the button is one jump', landings === 1, `${landings} landings`);
  });

  check.group('ledge', () => {
    const run = () => ({ right: true });
    const plain = play(createGame, LEDGE, hz, 2.5, run);
    const left = plain.findIndex((s) => s.player.x > 1.5 && !s.player.grounded);
    const jumpAt = (press) => play(createGame, LEDGE, hz, 2.5, (i) => ({ right: true, jump: i >= press && i < press + hz }));
    const late = jumpAt(left + framesIn(0.05, hz));
    check('ledge: a jump pressed 50 ms after walking off works', left > 0 && highest(late.slice(left)) > 6 + 1.8, `top ${fixed(highest(late.slice(left)))}, ledge at 6`);
    const tooLate = jumpAt(left + framesIn(0.3, hz));
    check('ledge: 300 ms after walking off is too late', highest(tooLate.slice(left)) < 6.05, `top ${fixed(highest(tooLate.slice(left)))}, ledge at 6`);

    const press = Math.round(START * hz);
    const pause = framesIn(0.06, hz);
    const twice = play(createGame, level(), hz, 2.5, (i) => ({ jump: (i >= press && i < press + pause) || (i >= press + pause * 2 && i < press + hz) }));
    const { height } = measureJump(createGame, hz);
    check('ledge: a second press right after takeoff gives nothing', highest(twice) <= height + 0.25, `top ${fixed(highest(twice))}, one jump ${fixed(height)}`);
  });

  check.group('early press', () => {
    const drop = level({ spawn: { x: 0, y: 7 } });
    const land = play(createGame, drop, hz, 2).findIndex((s) => s.player.grounded);
    const press = (at, length) => play(createGame, drop, hz, 3, held('jump', at, length)).slice(land);
    const early = press(land - framesIn(0.05, hz), Math.round(0.6 * hz));
    check('early press: a jump pressed 50 ms before landing works', highest(early) > 1.8, `top ${fixed(highest(early))}`);
    const veryEarly = press(land - framesIn(0.4, hz), framesIn(0.05, hz));
    check('early press: a tap 400 ms before landing is forgotten', highest(veryEarly) < 0.05, `top ${fixed(highest(veryEarly))}`);
  });

  check.group('running', () => {
    const states = play(createGame, level(), hz, 2, () => ({ right: true }));
    const speed = (states.at(-1).player.x - states.at(-1 - hz).player.x) / 1;
    check('running: top speed is still 7', between(speed, 6.6, 7.4), `${fixed(speed)} tiles per second`);
  });
}

await main(import.meta.url, 'turn-1', suite);
