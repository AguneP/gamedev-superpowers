import { type PixelKit, loadEngine } from '../pixel-kit';
import { type LookScene, type Round, tuneDistance, tuneSeconds } from './puzzle';

type Context = CanvasRenderingContext2D;
type Draw = (context: Context, time: number) => void;
type TuneRound = Extract<Round, { kind: 'tune' }>;

export const LOOK_SIZE = { width: 240, height: 150, skyline: 50 };
export const TUNE_SIZE = { width: 480, height: 220 };
const BACKING = '#0d1413';

let kit: Promise<PixelKit> | undefined;
export const loadKit = () => (kit ??= loadEngine().then(({ U }) => U));

export function mountStage(canvas: HTMLCanvasElement, width: number, height: number, draw: Draw) {
  const context = canvas.getContext('2d')!;
  canvas.style.aspectRatio = `${width} / ${height}`;
  let frame = 0;
  const start = performance.now();
  let visible = false;
  let stopped = false;

  const paint = (now: number) => {
    if (!canvas.width) return;
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    context.imageSmoothingEnabled = false;
    context.clearRect(0, 0, width, height);
    draw(context, (now - start) / 1000);
  };
  const tick = (now: number) => {
    paint(now);
    frame = requestAnimationFrame(tick);
  };
  const run = () => {
    cancelAnimationFrame(frame);
    if (visible && !stopped) frame = requestAnimationFrame(tick);
  };

  const resize = new ResizeObserver(() => {
    canvas.width = Math.round(canvas.clientWidth * devicePixelRatio);
    canvas.height = Math.round(canvas.clientHeight * devicePixelRatio);
    paint(performance.now());
  });
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  });
  resize.observe(canvas);
  view.observe(canvas);

  return {
    stop: () => {
      stopped = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      view.disconnect();
    },
  };
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => {
  const x = clamp01(value);
  return x * x * (3 - 2 * x);
};
const triangle = (phase: number) => (phase < 0.5 ? phase * 2 : 2 - phase * 2);

function label(context: Context, text: string, x: number, y: number, color: string, align: CanvasTextAlign = 'center') {
  context.font = '14px "Departure Mono", ui-monospace, monospace';
  const width = context.measureText(text).width;
  const left = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  context.globalAlpha = 0.75;
  context.fillStyle = BACKING;
  context.fillRect(Math.round(left - 4), Math.round(y - 13), Math.ceil(width + 8), 18);
  context.globalAlpha = 1;
  context.textAlign = align;
  context.fillStyle = color;
  context.fillText(text, x, y);
}

function dashed(context: Context, x1: number, y1: number, x2: number, y2: number, color: string) {
  context.save();
  context.lineWidth = 3;
  context.globalAlpha = 0.5;
  context.strokeStyle = BACKING;
  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.stroke();
  context.globalAlpha = 1;
  context.strokeStyle = color;
  context.lineWidth = 1;
  context.setLineDash([4, 4]);
  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.stroke();
  context.restore();
}

export function lookScene(U: PixelKit, scene: LookScene, variant: string): Draw {
  const C = U.C as Record<string, string>;
  const { width: W, height: H } = LOOK_SIZE;
  const line = 122;

  if (scene === 'fps') {
    const fps = Number(variant);
    return (context, time) => {
      const t = Math.floor(time * fps) / fps;
      const phase = (t * 0.55) % 1;
      const x = 24 + triangle(phase) * (W - 48);
      U.world(context, 0, 0, W, H, { theme: 'city', line, ground: true, seed: 3 });
      U.shadow(context, x, line);
      U.hero(context, x, line + 2, { h: 28, color: C.accent, run: t * 14, face: phase < 0.5 ? 1 : -1 });
    };
  }

  if (scene === 'easing') {
    const ease: Record<string, (u: number) => number> = { linear: (u) => u, in: (u) => u ** 3, out: (u) => 1 - (1 - u) ** 3 };
    const curve = ease[variant];
    const at = (progress: number) => 24 + progress * (W - 64);
    return (context, time) => {
      const u = clamp01((time % 2) / 1.2);
      context.fillStyle = C.bg2;
      context.fillRect(0, 0, W, H);
      context.fillStyle = C.line;
      context.fillRect(24, 92, W - 48, 2);
      for (let step = 0; step <= 8; step += 1) {
        if (step / 8 > u) break;
        context.globalAlpha = 0.28;
        context.fillStyle = C.ink;
        context.fillRect(Math.round(at(curve(step / 8))), 60, 16, 28);
      }
      context.globalAlpha = 1;
      context.fillStyle = C.accent;
      context.fillRect(Math.round(at(curve(u))), 60, 16, 28);
    };
  }

  if (scene === 'filtering') {
    const texture = document.createElement('canvas');
    texture.width = texture.height = 8;
    const paint = texture.getContext('2d')!;
    for (let y = 0; y < 8; y += 1) {
      for (let x = 0; x < 8; x += 1) {
        paint.fillStyle = (x + y) % 2 ? C.accent : C.ink;
        paint.fillRect(x, y, 1, 1);
      }
    }
    const uneven = document.createElement('canvas');
    uneven.width = uneven.height = 12;
    const stretch = uneven.getContext('2d')!;
    stretch.imageSmoothingEnabled = false;
    stretch.drawImage(texture, 0, 0, 12, 12);
    return (context) => {
      const { canvas } = context;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.fillStyle = C.bg2;
      context.fillRect(0, 0, canvas.width, canvas.height);
      const texel = Math.max(3, Math.floor((canvas.height * 0.72) / 8));
      const side = texel * 8;
      const x = Math.round((canvas.width - side) / 2);
      const y = Math.round((canvas.height - side) / 2);
      if (variant === 'uneven') {
        const unit = Math.max(2, Math.round(side / 12));
        context.imageSmoothingEnabled = false;
        context.drawImage(uneven, Math.round((canvas.width - unit * 12) / 2), Math.round((canvas.height - unit * 12) / 2), unit * 12, unit * 12);
        return;
      }
      context.imageSmoothingEnabled = variant === 'bilinear';
      context.imageSmoothingQuality = 'low';
      context.drawImage(texture, x, y, side, side);
    };
  }

  if (scene === 'network') {
    const STEP = 0.1;
    const truth = (time: number) => 24 + triangle((time * 0.6) % 1) * (W - 48);
    const position = (time: number) => {
      const index = Math.floor(time / STEP);
      if (variant === 'snap') return truth(index * STEP);
      if (variant === 'interpolate') {
        const late = time - STEP;
        const from = Math.floor(late / STEP);
        return truth(from * STEP) + (truth((from + 1) * STEP) - truth(from * STEP)) * (late / STEP - from);
      }
      const last = truth(index * STEP);
      return last + ((last - truth((index - 1) * STEP)) / STEP) * (time - index * STEP);
    };
    return (context, time) => {
      const t = time + 1;
      const x = position(t);
      U.world(context, 0, 0, W, H, { theme: 'snow', line, ground: true, seed: 5 });
      U.shadow(context, x, line);
      U.hero(context, x, line + 2, { h: 28, color: C.accent, run: t * 14, face: x >= position(t - 0.05) ? 1 : -1 });
    };
  }

  const CYCLE = 1.6;
  const IMPACT = 0.45;
  const FREEZE = 0.14;
  return (context, time) => {
    const raw = time % CYCLE;
    let t = raw;
    let frozen = false;
    if (variant === 'hitstop' && raw > IMPACT) {
      frozen = raw < IMPACT + FREEZE;
      t = frozen ? IMPACT : raw - FREEZE;
    }
    context.save();
    if (variant === 'shake' && raw > IMPACT && raw < IMPACT + 0.3) {
      const strength = 1 - (raw - IMPACT) / 0.3;
      context.translate(Math.round(Math.sin(raw * 97) * 5 * strength), Math.round(Math.cos(raw * 71) * 4 * strength));
    }
    U.world(context, -8, -8, W + 16, H + 16, { theme: 'castle', line, ground: true, seed: 7 });
    const attacker = 58 + 50 * smooth((t - 0.2) / 0.25) - 50 * smooth((t - 0.9) / 0.35);
    const knock = 22 * (1 - (1 - clamp01((t - IMPACT) / 0.25)) ** 3) - 22 * smooth((t - 1) / 0.4);
    const target = 160 + (t >= IMPACT ? knock : 0);
    const flash = frozen || (t >= IMPACT && t < IMPACT + 0.05);
    U.shadow(context, attacker, line);
    U.shadow(context, target, line);
    U.hero(context, attacker, line + 2, { h: 30, color: C.accent, face: 1, run: t > 0.2 && t < 0.45 ? t * 20 : undefined });
    U.hero(context, target, line + 2, { h: 30, color: flash ? C.ink : C.info, face: -1, sx: flash ? 1.15 : 1, sy: flash ? 0.9 : 1 });
    if (t >= IMPACT && t < IMPACT + 0.35) {
      const spread = (t - IMPACT) * 130;
      context.fillStyle = C.yellow;
      for (let spark = 0; spark < 7; spark += 1) {
        const angle = -Math.PI / 2 + (spark - 3) * 0.45;
        context.fillRect(Math.round(134 + Math.cos(angle) * spread), Math.round(line - 18 + Math.sin(angle) * spread), 3, 3);
      }
    }
    context.restore();
  };
}

export interface TuneState {
  shots: number[];
  launched: number;
}

export function tuneScene(U: PixelKit, round: TuneRound, state: TuneState): Draw {
  const C = U.C as Record<string, string>;
  const { width: W, height: H } = TUNE_SIZE;
  const line = 195;
  const start = 40;
  const { reference, referenceDistance: base, target, scene } = round;
  const referenceLabel = `${reference} px/s: ${base} px`;

  const shot = (time: number) => {
    const speed = state.shots.at(-1);
    if (speed == null) return null;
    const seconds = tuneSeconds(round, speed);
    const since = time - state.launched;
    return { speed, seconds, t: Math.min(since % (seconds + 1.2), seconds), landed: since >= seconds };
  };

  const landings = (context: Context, showLast: boolean) => {
    const shown = showLast ? state.shots : state.shots.slice(0, -1);
    shown.forEach((speed, index) => {
      const x = start + tuneDistance(round, speed);
      const last = index === shown.length - 1;
      context.fillStyle = last ? C.accent : C.ink;
      context.fillRect(Math.round(x) - 1, line - 8, 3, 12);
      if (last) label(context, `${speed} px/s: ${Math.round(x - start)} px`, Math.min(W - 80, Math.max(80, x)), line + 19, C.accent);
    });
  };

  if (scene === 'jump') {
    const gravity = reference ** 2 / (2 * base);
    const x = 170;
    const head = line - 30;
    return (context, time) => {
      U.world(context, 0, 0, W, H, { theme: 'dusk', line, ground: true, seed: 4 });
      dashed(context, 40, head - base, W - 40, head - base, C.ink);
      label(context, referenceLabel, W - 40, head - 8 - base, C.ink, 'right');
      U.prop(context, 'coin', x, line - 22 - target, 16);
      label(context, `${target} px`, x - 18, head - target + 5, C.ink, 'right');
      const now = shot(time);
      const lift = now ? now.speed * now.t - (gravity * now.t * now.t) / 2 : 0;
      const shown = now?.landed ? state.shots : state.shots.slice(0, -1);
      shown.forEach((speed, index) => {
        const top = head - tuneDistance(round, speed);
        const last = index === shown.length - 1;
        context.fillStyle = last ? C.accent : C.ink;
        context.fillRect(x + 22, Math.round(top), 14, 2);
        if (last) label(context, `${speed} px/s: ${Math.round(head - top)} px`, x + 44, Math.max(15, top + 5), C.accent, 'left');
      });
      U.shadow(context, x, line, lift);
      U.hero(context, x, line + 2 - lift, { h: 30, color: C.accent, air: lift > 0 });
    };
  }

  if (scene === 'throw') {
    const gravity = reference ** 2 / base;
    const hand = line - 18;
    return (context, time) => {
      U.world(context, 0, 0, W, H, { theme: 'desert', line, ground: true, seed: 6 });
      dashed(context, start + base, line - 70, start + base, line, C.ink);
      label(context, referenceLabel, start + base, line - 76, C.ink);
      const basket = start + target;
      context.fillStyle = C.ink;
      context.fillRect(basket - 13, hand, 3, line - hand);
      context.fillRect(basket + 10, hand, 3, line - hand);
      context.fillRect(basket - 13, line - 3, 26, 3);
      label(context, `${target} px`, basket, hand - 10, C.ink);
      U.hero(context, start - 14, line + 2, { h: 30, color: C.accent, face: 1 });
      const now = shot(time);
      landings(context, Boolean(now?.landed));
      if (!now) return;
      const along = now.speed / Math.SQRT2;
      context.fillStyle = C.yellow;
      context.fillRect(Math.round(start + along * now.t) - 4, Math.round(hand - (along * now.t - (gravity * now.t * now.t) / 2)) - 4, 8, 8);
    };
  }

  const friction = reference ** 2 / (2 * base);
  return (context, time) => {
    U.world(context, 0, 0, W, H, { theme: 'snow', line, ground: true, seed: 8 });
    dashed(context, start + base, line - 70, start + base, line, C.ink);
    label(context, referenceLabel, start + base, line - 76, C.ink);
    U.prop(context, 'flag', start + target, line, 36, { color: C.accent });
    label(context, `${target} px`, start + target, line - 44, C.ink);
    const now = shot(time);
    landings(context, Boolean(now?.landed));
    const x = start + (now ? now.speed * now.t - (friction * now.t * now.t) / 2 : 0);
    const moving = now != null && now.t < now.seconds;
    U.shadow(context, x, line);
    U.hero(context, x, line + 2, { h: 30, color: C.accent, face: 1, sx: moving ? 1.08 : 1, sy: moving ? 0.94 : 1 });
  };
}
