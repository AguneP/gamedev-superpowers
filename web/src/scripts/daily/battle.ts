import type { PixelKit } from '../pixel-kit';
import { mountPixelCanvas } from '../scenes/pixel-canvas';
import type { bugOf } from './bugs';
import { ROUND_POINTS, WIN } from './stats';

/** Everything below is in art pixels. One of them covers this many CSS pixels. */
const ART = 2;
const FLOOR = 18;
const HERO = 38;
const FOE = 60;
const CHEST = 30;
/** Below this width the fighters shrink so that they still have room to run at each other. */
const NARROW = 260;
const LIGHT = '#ffd27a';
const FONT = '11px "Departure Mono", ui-monospace, monospace';

/** Seconds into a blow when it lands, how long both fighters freeze, and when the whole move is over. */
const IMPACT = 0.34;
const FREEZE = 0.1;
const MOVE = 1.15;
const FALL = 0.9;
const NUMBER = 1.1;
const REACH = 40;
const REST_ANGLE = -1.05;

type Move = 'strike' | 'hurt' | 'taunt';
interface Spark { x: number; y: number; vx: number; vy: number; life: number; color: string }

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/** The path of the blade: a crescent, thick at its middle. */
function slash(context: CanvasRenderingContext2D, x: number, y: number, reach: number, color: string, alpha: number) {
  const from = -2;
  const to = 0.35;
  context.save();
  context.globalAlpha = 0.75 * alpha;
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, reach, from, to);
  const middle = (from + to) / 2;
  context.quadraticCurveTo(x + Math.cos(middle) * reach * 1.05, y + Math.sin(middle) * reach * 1.05, x + Math.cos(from) * reach, y + Math.sin(from) * reach);
  context.fill();
  context.restore();
}

/** The fight above the questions. Points are damage: the bug falls at the winning score, and hits after that pay out its chest. */
export function mountBattle(canvas: HTMLCanvasElement, bug: ReturnType<typeof bugOf>, onLand: (total: number) => void) {
  let total = 0;
  let move: Move | undefined;
  let clock = MOVE;
  let landed = true;
  let points = 0;
  let combo = 0;
  let beaten = false;
  let fallen = FALL;
  let sparks: Spark[] = [];
  let landing = 0;
  let bonus = false;
  let over = false;

  const land = () => {
    landed = true;
    onLand(total);
    if (!beaten && total >= WIN) {
      beaten = true;
      fallen = 0;
    }
  };

  const start = (next: Move, gain: number, sum: number, streak: number) => {
    clearTimeout(landing);
    if (!landed) land();
    move = next;
    bonus = beaten;
    points = gain;
    total = sum;
    combo = streak;
    if (calm.matches) {
      clock = MOVE;
      land();
      fallen = FALL;
      return;
    }
    clock = 0;
    landed = false;
    // The drawing stops while the page is hidden, but the score has to arrive all the same.
    landing = window.setTimeout(() => !landed && land(), IMPACT * 1000);
  };

  mountPixelCanvas(canvas, (kit) => ({
    update(dt) {
      const before = clock;
      clock += dt;
      if (beaten && landed) fallen += dt;
      if (before < IMPACT && clock >= IMPACT && (move === 'strike' || (move === 'hurt' && !bonus))) spray(kit, canvas.clientWidth / ART, canvas.clientHeight / ART - FLOOR);
      for (const spark of sparks) {
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;
        spark.vy += 420 * dt;
        spark.life -= dt;
      }
      sparks = sparks.filter(({ life }) => life > 0);
    },
    draw: (context, width, height) => paint(kit, context, Math.ceil(width / ART), Math.ceil(height / ART)),
  }));

  const places = (width: number) => ({ home: Math.round(width * 0.34), den: Math.round(width * 0.66) });

  function spray(kit: PixelKit, width: number, line: number) {
    const { home, den } = places(width);
    const hurt = move === 'hurt';
    const count = hurt ? 8 : 8 + Math.round((points / ROUND_POINTS) * 14) + combo * 5;
    for (let index = 0; index < count; index++) {
      const angle = -Math.PI * (0.15 + kit.hash(index, clock) * 0.7);
      const speed = 70 + kit.hash(index, 3) * 130;
      sparks.push({
        x: hurt ? home : den - (bonus ? 0 : 12),
        y: line - (bonus ? CHEST * 0.7 : 26),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.4 + kit.hash(index, 5) * 0.5,
        color: bonus || index % 3 === 0 ? LIGHT : hurt ? kit.C.accent : bug.color,
      });
    }
  }

  function paint(kit: PixelKit, context: CanvasRenderingContext2D, width: number, height: number) {
    const time = calm.matches ? 0 : performance.now() / 1000;
    const line = height - FLOOR;
    const { home, den } = places(width);
    const size = width < NARROW ? 0.78 : 1;
    const foe = FOE * size;
    const robot = HERO * size;
    const reach = REACH * size;
    const strike = move === 'strike' && clock < MOVE;
    const hurt = move === 'hurt' && !bonus && clock < MOVE;
    const taunt = move === 'taunt' && clock < MOVE;
    const frozen = (strike || hurt) && clock > IMPACT && clock < IMPACT + FREEZE;
    // While both fighters freeze, their own clock stands still.
    const beat = clock < IMPACT ? clock : frozen ? IMPACT : clock - FREEZE;
    const since = beat - IMPACT;
    const force = strike ? 0.35 + (points / ROUND_POINTS) * 0.65 : 0.7;

    context.save();
    context.scale(ART, ART);
    if ((strike || hurt) && clock > IMPACT) {
      const shake = Math.max(0, 1 - (clock - IMPACT) / 0.35) * 5 * force;
      context.translate(Math.round(Math.sin(clock * 97) * shake), Math.round(Math.cos(clock * 71) * shake * 0.7));
    }
    kit.world(context, -8, -8, width + 16, height + 16, { theme: bug.theme, line: line + 8, camera: 40, seed: 4, ground: true });
    kit.torch(context, Math.round(width * 0.5), line, time, 1);
    kit.torch(context, Math.round(width * 0.86), line, time + 3, 1);

    // ---- the bug, or the chest it leaves ----
    const treasure = beaten && fallen >= FALL;
    if (treasure) {
      kit.glow(context, den, line - CHEST / 2, 46, LIGHT, 0.4);
      const drop = Math.max(0, 1 - (fallen - FALL) / 0.25);
      kit.prop(context, total > WIN ? 'chestOpen' : 'chest', den, line + 1 - drop * 40, CHEST);
    } else {
      const breath = Math.sin(time * 2.2) * 0.025;
      const pushed = strike && since > 0 ? 16 * force * smooth(since / 0.08) * (1 - smooth((since - 0.2) / 0.5)) : 0;
      const windup = hurt ? smooth(beat / 0.24) * 8 : 0;
      const lunge = hurt ? smooth((beat - 0.24) / 0.1) * (den - home - 34 * size) * (1 - smooth((since - 0.12) / 0.45)) : 0;
      const hop = taunt ? Math.abs(Math.sin(clock * Math.PI * 3)) * 9 * (1 - clock / MOVE) : over && !beaten ? Math.abs(Math.sin(time * 5)) * 6 : 0;
      const gone = beaten ? smooth(fallen / FALL) : 0;
      const x = den + pushed + windup - lunge;
      kit.shadow(context, x, line, hop + gone * 60, 46);
      kit.hero(context, x, line + 1 - hop, {
        kind: 'brute',
        h: foe,
        color: bug.color,
        face: -1,
        lean: pushed / 60 - (hurt && since < 0 ? windup / 50 : 0),
        flash: (strike && clock > IMPACT && clock < IMPACT + FREEZE + 0.04) || (beaten && Math.floor(fallen * 16) % 2 === 1),
        sx: (1 - breath) * (1 + gone * 0.5),
        sy: (1 + breath) * (1 - gone * 0.85),
        alpha: 1 - gone * 0.6,
      });
    }

    // ---- the robot ----
    const goal = den - (beaten && fallen >= FALL ? 30 : 38);
    const dash = strike ? smooth(beat / 0.26) * (1 - smooth((since - 0.22) / 0.42)) : 0;
    const back = strike && since > 0.22;
    const knocked = hurt && since > 0 ? 26 * smooth(since / 0.12) * (1 - smooth((since - 0.35) / 0.4)) : 0;
    const x = home + (goal - home) * dash - knocked;
    const lift = (strike ? Math.sin(Math.min(1, back ? (since - 0.22) / 0.42 : beat / 0.26) * Math.PI) * (back ? 16 : 7) : 0) + (hurt && since > 0 ? Math.sin(Math.min(1, since / 0.35) * Math.PI) * 14 : 0) + (over && beaten ? Math.abs(Math.sin(time * 4)) * 10 : 0);
    const breath = strike || hurt ? 0 : Math.sin(time * 2.6) * 0.03;
    const swing = strike ? (beat < IMPACT - 0.1 ? -2.3 : -2.3 + smooth((beat - IMPACT + 0.1) / 0.14) * 2.9 - smooth((since - 0.3) / 0.3) * 1.65) : REST_ANGLE;
    const hand = { x: x + 9 * size, y: line - 15 * size - lift };
    kit.shadow(context, x, line, lift, 24);
    if (strike && since > -0.06 && since < 0.12) slash(context, hand.x, hand.y, reach, combo > 1 ? LIGHT : '#fff', 1 - Math.max(0, since) / 0.12);
    kit.hero(context, x, line + 1 - lift, {
      h: robot,
      color: kit.C.accent,
      air: lift > 3,
      hurt: (hurt && since > 0) || (over && !beaten),
      flash: hurt && frozen,
      run: strike && !back && beat < 0.26 ? clock * 30 : undefined,
      lean: strike && !back ? 0.16 : knocked / -90,
      sx: 1 - breath,
      sy: 1 + breath,
    });
    kit.blade(context, hand.x, hand.y, swing + breath, reach, { color: combo > 1 ? LIGHT : '#f8f6ea' });

    for (const { x: at, y, life, color } of sparks) {
      context.globalAlpha = Math.min(1, life * 4);
      context.fillStyle = color;
      context.fillRect(Math.round(at), Math.round(Math.min(y, line)), 2, 2);
    }
    context.globalAlpha = 1;

    const shown = clock - IMPACT;
    if (move !== 'taunt' && shown > 0 && shown < NUMBER && clock < IMPACT + NUMBER) {
      const text = move === 'hurt' ? 'MISS' : `${bonus ? '+' : '-'}${points}`;
      const scale = shown < 0.12 ? 1 + shown / 0.12 : 2;
      const above = move === 'hurt' ? robot : bonus ? CHEST : foe;
      context.save();
      context.translate(Math.round(move === 'hurt' ? home : den), Math.round(Math.max(20, line - above - 4 - smooth(shown / NUMBER) * 12)));
      context.scale(scale, scale);
      context.globalAlpha = Math.min(1, (NUMBER - shown) * 4);
      context.font = FONT;
      context.textAlign = 'center';
      context.fillStyle = '#05070b';
      context.fillText(text, 1, 1);
      context.fillStyle = move === 'hurt' ? '#ff86b2' : combo > 1 || bonus ? LIGHT : '#fff';
      context.fillText(text, 0, 0);
      context.restore();
    }
    context.restore();
  }

  return {
    /** An answer that earned points, of `sum` in all. */
    hit: (gain: number, sum: number, streak: number) => start('strike', gain, sum, streak),
    miss: (sum: number) => start('hurt', 0, sum, 0),
    /** A wrong try with another one left. */
    taunt: () => start('taunt', 0, total, 0),
    /** Puts the fight where a saved run left it. When the run is over, the winner celebrates. */
    reset(sum: number, finished = false) {
      clearTimeout(landing);
      total = sum;
      over = finished;
      landed = true;
      move = undefined;
      clock = MOVE;
      beaten = sum >= WIN;
      fallen = beaten ? FALL * 2 : 0;
      onLand(sum);
    },
  };
}
