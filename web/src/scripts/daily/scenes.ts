import { type PixelKit, loadEngine } from '../pixel-kit';
import { type LookScene, type Round, tuneDistance, tuneSeconds } from './puzzle';

type Context = CanvasRenderingContext2D;
type Draw = (context: Context, time: number) => void;
type TuneRound = Extract<Round, { kind: 'tune' }>;

export const LOOK_SIZE = { width: 240, height: 150 };
export const TUNE_SIZE = { width: 480, height: 220 };
// Freeze both alternatives at the same revealing instant during review.
export const keyFrame: Record<LookScene, number> = {
  ledge: 1.08, landing: 1.16, hitstop: 0.8, fps: 0.49, network: 0.69,
  easing: 0.93, filtering: 0, bounce: 0.7, pointing: 0.84,
  deadzone: 0.65, parallax: 1.2, culling: 0.75, dithering: 0,
};
const BACKING = '#101112';

let kit: Promise<PixelKit> | undefined;
export const loadKit = () => (kit ??= loadEngine().then(({ U }) => U));

export function mountStage(canvas: HTMLCanvasElement, width: number, height: number, draw: Draw, autoplay = true) {
  const context = canvas.getContext('2d')!;
  let frame = 0;
  let start = performance.now();
  let paused = !autoplay;
  let time = 0;
  let visible = false;
  let stopped = false;

  const paint = (now: number) => {
    if (!canvas.width) return;
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    context.imageSmoothingEnabled = false;
    context.clearRect(0, 0, width, height);
    if (!paused) time = (now - start) / 1000;
    draw(context, time);
  };
  const tick = (now: number) => {
    paint(now);
    frame = requestAnimationFrame(tick);
  };
  const run = () => {
    cancelAnimationFrame(frame);
    if (visible && !paused && !stopped) frame = requestAnimationFrame(tick);
  };

  const resize = new ResizeObserver(() => {
    canvas.width = Math.round(canvas.clientWidth * devicePixelRatio);
    canvas.height = Math.round(canvas.clientHeight * devicePixelRatio);
    paint(performance.now());
    // A paused scene draws again when the art it asked for has arrived.
    window.Demo?.art.settled().then(() => !stopped && paint(performance.now()));
  });
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  });
  resize.observe(canvas);
  view.observe(canvas);

  return {
    play: (playing: boolean, position = time) => {
      paused = !playing;
      time = position;
      start = performance.now() - time * 1000;
      paint(performance.now());
      run();
    },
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

  if (scene === 'deadzone') {
    return (context, time) => {
      // Hero paces back and forth nervously near the center; direct follow shifts the whole world, deadzone holds steady.
      const pace = Math.sin(time * 4.4) * 18;
      const camX = variant === 'deadzone' ? 0 : pace;
      U.world(context, -Math.round(camX) - 24, 0, W + 48, H, { theme: 'city', line, ground: true, seed: 2 });
      // Draw a subtle landmark pillar so camera movement is unmistakable.
      const pillarX = Math.round(44 - camX);
      context.fillStyle = C.line;
      context.fillRect(pillarX, line - 44, 8, 44);
      context.fillStyle = C.ink;
      context.fillRect(pillarX - 2, line - 48, 12, 4);
      if (variant === 'deadzone') {
        dashed(context, W / 2 - 28, 34, W / 2 - 28, line - 2, C.info);
        dashed(context, W / 2 + 28, 34, W / 2 + 28, line - 2, C.info);
      }
      const heroX = Math.round(W / 2 + pace - camX);
      U.shadow(context, heroX, line);
      U.hero(context, heroX, line + 2, { h: 28, color: C.accent, run: time * 12, face: Math.cos(time * 4.4) >= 0 ? 1 : -1 });
    };
  }

  if (scene === 'parallax') {
    return (context, time) => {
      const cam = (time * 54) % 240;
      const farShift = variant === 'parallax' ? cam * 0.25 : cam;
      const midShift = variant === 'parallax' ? cam * 0.55 : cam;
      context.fillStyle = '#142934';
      context.fillRect(0, 0, W, H);
      // Far mountain ridge
      context.fillStyle = '#2d5762';
      for (let i = -1; i < 4; i++) {
        const bx = Math.round(i * 120 - (farShift % 120));
        context.beginPath();
        context.moveTo(bx, line);
        context.lineTo(bx + 60, 46);
        context.lineTo(bx + 120, line);
        context.closePath();
        context.fill();
      }
      // Mid trees
      context.fillStyle = '#1c4246';
      for (let i = -1; i < 6; i++) {
        const tx = Math.round(i * 60 - (midShift % 60));
        context.fillRect(tx + 8, line - 26, 6, 26);
        context.beginPath();
        context.moveTo(tx - 4, line - 18);
        context.lineTo(tx + 11, line - 52);
        context.lineTo(tx + 26, line - 18);
        context.closePath();
        context.fill();
      }
      // Foreground ground scrolling at 1x
      context.fillStyle = '#3f5b44';
      context.fillRect(0, line, W, H - line);
      context.fillStyle = C.good;
      for (let i = -1; i < 12; i++) {
        const gx = Math.round(i * 28 - (cam % 28));
        context.fillRect(gx, line, 14, 4);
      }
      U.shadow(context, 74, line);
      U.hero(context, 74, line + 2, { h: 28, color: C.accent, run: time * 14, face: 1 });
    };
  }

  if (scene === 'culling') {
    const props = [
      [42, 34], [96, 28], [156, 36], [206, 44],
      [34, 82], [92, 74], [148, 86], [202, 92],
      [54, 126], [122, 122], [184, 126], [214, 124],
    ];
    return (context, time) => {
      context.fillStyle = C.bg2;
      context.fillRect(0, 0, W, H);
      const cx = 36, cy = 76;
      const aim = Math.sin(time * 1.4) * 0.58;
      const halfFov = 0.42;
      const reach = 190;
      // Camera frustum cone
      context.save();
      context.fillStyle = 'rgba(111, 211, 207, 0.14)';
      context.beginPath();
      context.moveTo(cx, cy);
      context.lineTo(cx + Math.cos(aim - halfFov) * reach, cy + Math.sin(aim - halfFov) * reach);
      context.lineTo(cx + Math.cos(aim + halfFov) * reach, cy + Math.sin(aim + halfFov) * reach);
      context.closePath();
      context.fill();
      context.strokeStyle = C.info;
      context.lineWidth = 1.5;
      context.stroke();
      context.restore();
      let drawn = 0;
      for (const [px, py] of props) {
        const angle = Math.atan2(py - cy, px - cx);
        let diff = angle - aim;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const inside = Math.abs(diff) <= halfFov;
        const active = variant === 'culled' ? inside : true;
        if (active) drawn++;
        context.fillStyle = active ? C.accent : C.line;
        context.globalAlpha = active ? 1 : 0.35;
        context.fillRect(px - 5, py - 5, 10, 10);
      }
      context.globalAlpha = 1;
      context.fillStyle = C.ink;
      context.beginPath();
      context.arc(cx, cy, 5, 0, Math.PI * 2);
      context.fill();
      label(context, `DRAW ${drawn}/${props.length}`, W - 10, 20, variant === 'culled' ? C.good : C.accent, 'right');
    };
  }

  if (scene === 'dithering') {
    const bayer = [
      [0, 8, 2, 10],
      [12, 4, 14, 6],
      [3, 11, 1, 9],
      [15, 7, 13, 5],
    ];
    const palette = ['#0f1312', '#2b4744', '#6d9b85', '#f3d99b'];
    return (context) => {
      const cell = 3;
      const cols = Math.ceil(W / cell);
      const rows = Math.ceil(H / cell);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const t = x / (cols - 1);
          const scaled = t * (palette.length - 1);
          const base = Math.floor(scaled);
          const frac = scaled - base;
          let idx = base;
          if (variant === 'bayer') {
            const threshold = (bayer[y & 3][x & 3] + 0.5) / 16;
            if (frac > threshold && base < palette.length - 1) idx = base + 1;
          } else {
            idx = Math.round(scaled);
          }
          context.fillStyle = palette[Math.min(palette.length - 1, Math.max(0, idx))];
          context.fillRect(x * cell, y * cell, cell, cell);
        }
      }
    };
  }

  if (scene === 'bounce') {
    return (context, time) => {
      const t = Math.abs(time % 1.4 - 0.7);
      const height = 68 * (1 - ((0.7 - t) / 0.7) ** 2);
      const squash = variant === 'squash' ? 0.43 * (1 - smooth(t / 0.18)) : 0;
      const radius = 16 * (1 - squash);
      U.world(context, 0, 0, W, H, { theme: 'city', line, ground: true, seed: 6 });
      U.shadow(context, W / 2, line, height);
      context.fillStyle = C.accent;
      context.beginPath();
      context.ellipse(W / 2, line - height - radius, 16 / (1 - squash), radius, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = C.ink;
      context.fillRect(W / 2 - 7, line - height - radius * 1.55, 6, 4);
    };
  }

  if (scene === 'pointing') {
    return (context, time) => {
      const width = variant === 'wide' ? 84 : 24;
      const x = Math.round(28 + 152 * smooth((time % 1.8) / 0.9));
      context.fillStyle = C.bg2;
      context.fillRect(0, 0, W, H);
      dashed(context, 28, 75, 180, 75, C.ink);
      context.fillStyle = C.accent;
      context.fillRect(180 - width / 2, 51, width, 48);
      context.fillStyle = BACKING;
      context.fillRect(178, 73, 4, 4);
      context.beginPath();
      context.moveTo(x, 75);
      context.lineTo(x + 17, 87);
      context.lineTo(x + 7, 88);
      context.lineTo(x, 96);
      context.closePath();
      context.fillStyle = C.ink;
      context.fill();
      context.strokeStyle = BACKING;
      context.stroke();
    };
  }

  if (scene === 'ledge' || scene === 'landing') {
    const late = scene === 'ledge';
    return (context, time) => {
      const t = time % 2.2;
      const x = 30 + 90 * t;
      const fall = Math.max(0, t - 0.65);
      const launch = Math.max(0, t - (late ? 0.77 : 0.85));
      const jumping = variant !== 'strict' && launch > 0;
      const ground = late ? 96 : line;
      const drop = late ? 255 * (0.77 - 0.65) ** 2 : 0;
      const y = jumping ? ground + drop - 255 * launch + 255 * launch ** 2 :
        late ? ground + 255 * fall ** 2 : Math.min(line, 28 + 94 * (t / 0.85) ** 2);
      U.world(context, 0, 0, W, H, { theme: 'dusk', line: H + 20, ground: false, seed: 4 });
      if (late) {
        U.platform(context, 0, ground, 89, H - ground);
        U.platform(context, 168, ground, W - 168, H - ground);
      } else U.platform(context, 0, ground, W, H - ground);
      const landed = jumping && launch > 0.5 && y >= ground;
      U.hero(context, x, landed ? ground : Math.min(y, H + 40), { h: 28, color: C.accent, air: !landed && y !== ground, run: t * 14 });
      if (t > (late ? 0.77 : 0.73) && t < 1.12) label(context, 'JUMP', W / 2, 18, C.ink);
    };
  }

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
    const blockY = 74;
    const trackY = blockY + 32;
    return (context, time) => {
      const u = clamp01((time % 2) / 1.2);
      context.fillStyle = C.bg2;
      context.fillRect(0, 0, W, H);
      context.fillStyle = C.line;
      context.fillRect(24, trackY, W - 48, 2);
      context.fillRect(24, trackY - 6, 2, 10);
      context.fillRect(W - 26, trackY - 6, 2, 10);
      for (let step = 0; step <= 8; step += 1) {
        if (step / 8 > u) break;
        const gx = Math.round(at(curve(step / 8)));
        context.globalAlpha = 0.24;
        context.fillStyle = C.ink;
        context.fillRect(gx, blockY, 16, 28);
        context.globalAlpha = 0.45;
        context.fillRect(gx, blockY, 16, 2);
      }
      context.globalAlpha = 1;
      const bx = Math.round(at(curve(u)));
      context.fillStyle = C.accent;
      context.fillRect(bx, blockY, 16, 28);
      context.fillStyle = C.ink;
      context.fillRect(bx, blockY, 16, 2);
      context.fillRect(bx, blockY, 2, 28);
      context.fillStyle = BACKING;
      context.globalAlpha = 0.3;
      context.fillRect(bx, blockY + 26, 16, 2);
      context.fillRect(bx + 14, blockY, 2, 28);
      context.globalAlpha = 1;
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
    const pad = 38;
    const truth = (time: number) => pad + triangle((time * 0.6) % 1) * (W - pad * 2);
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
    const facing = (time: number) => {
      const index = Math.floor(time / STEP);
      if (variant === 'snap') {
        const delta = truth(index * STEP) - truth((index - 1) * STEP);
        return delta === 0 ? 1 : Math.sign(delta);
      }
      const delta = position(time) - position(time - 0.02);
      if (Math.abs(delta) > 0.01) return Math.sign(delta);
      const stepDelta = truth(index * STEP) - truth((index - 1) * STEP);
      return stepDelta === 0 ? 1 : Math.sign(stepDelta);
    };
    return (context, time) => {
      const t = time + 1;
      const x = position(t);
      U.world(context, 0, 0, W, H, { theme: 'snow', line, ground: true, seed: 5 });
      for (const post of [pad, W - pad]) {
        context.fillStyle = C.line;
        context.fillRect(post - 1, line - 14, 2, 16);
        context.fillStyle = C.ink;
        context.fillRect(post - 2, line - 16, 4, 3);
      }
      U.shadow(context, x, line);
      U.hero(context, x, line + 2, { h: 28, color: C.accent, run: t * 14, face: facing(t) });
    };
  }

  const CYCLE = 1.6;
  const SWING_START = 0.52;
  const SWING_END = 0.68;
  const IMPACT = 0.66;
  const FREEZE = 0.16;
  const swingAngle = (t: number) => {
    if (t < SWING_START) return -2.25 - 0.22 * Math.sin((t / SWING_START) * Math.PI);
    if (t < SWING_END) return -2.25 + ((t - SWING_START) / (SWING_END - SWING_START)) * 2.57;
    if (t < 1.06) return 0.32;
    return U.lerp(0.32, -2.25, smooth((t - 1.06) / 0.34));
  };
  return (context, time) => {
    const raw = time % CYCLE;
    let t = raw;
    let frozen = false;
    if (variant === 'hitstop' && raw > IMPACT) {
      frozen = raw < IMPACT + FREEZE;
      t = frozen ? IMPACT : raw - FREEZE;
    }
    const impactFlash = frozen || (t >= IMPACT && t < IMPACT + 0.06);
    context.save();
    if (variant === 'shake' && raw > IMPACT && raw < IMPACT + 0.32) {
      const strength = 1 - (raw - IMPACT) / 0.32;
      context.translate(Math.round(Math.sin(raw * 97) * 5 * strength), Math.round(Math.cos(raw * 71) * 4 * strength));
    }
    U.world(context, -8, -8, W + 16, H + 16, { theme: 'castle', line: line + 8, ground: true, seed: 7 });
    U.torch(context, 28, line - 34, raw, 0.72);
    U.torch(context, W - 28, line - 34, raw + 3.5, 0.72);
    if (impactFlash) {
      context.fillStyle = `${BACKING}77`;
      context.fillRect(-8, -8, W + 16, line + 8);
      U.glow(context, 148, line - 20, 58, C.accent, 0.65);
    }

    const angle = swingAngle(t);
    const lunge = 12 * smooth((t - SWING_START + 0.05) / 0.14) - 12 * smooth((t - 1.04) / 0.34);
    const attacker = 92 + lunge;
    const sinceImpact = t - IMPACT;
    const recoil = sinceImpact > 0 ? 18 * (1 - Math.exp(-sinceImpact * 14)) * Math.exp(-sinceImpact * 2.2) : 0;
    const jitter = frozen ? Math.sin(raw * 140) * 2 : 0;
    const target = 162 + recoil;

    U.shadow(context, target, line, 0, 32);
    U.hero(context, target + jitter, line + 2, {
      kind: 'brute',
      h: 44,
      color: C.violet,
      face: -1,
      lean: sinceImpact > 0 ? 0.28 * Math.exp(-sinceImpact * 7) : 0,
      flash: impactFlash,
    });
    U.shadow(context, attacker, line, 0, 20);
    U.hero(context, attacker, line + 2, {
      h: 30,
      color: C.accent,
      face: 1,
      lean: angle > -0.8 ? 0.16 : -0.1,
    });

    const handX = attacker + 8;
    const handY = line - 12;
    const reach = 50;
    if (t > SWING_START && t < SWING_END + 0.06) {
      const prev = swingAngle(Math.max(SWING_START, t - 0.07));
      for (let step = 0; step < 6; step += 1) {
        const a = U.lerp(prev, angle, step / 6);
        context.globalAlpha = ((step + 1) / 6) * 0.45;
        U.pixelLine(
          context,
          handX + Math.cos(a) * (reach * 0.45),
          handY + Math.sin(a) * (reach * 0.45),
          handX + Math.cos(a) * reach,
          handY + Math.sin(a) * reach,
          C.ink,
          3,
        );
      }
      context.globalAlpha = 1;
    }
    U.blade(context, handX, handY, angle, reach);

    if (impactFlash) {
      U.burst(context, 148, line - 20, 18, frozen ? C.accent : C.ink, 8, raw * 3);
    }
    const sparkAge = raw - IMPACT;
    if (sparkAge >= 0 && sparkAge < 0.36) {
      const fade = 1 - sparkAge / 0.36;
      context.globalAlpha = fade;
      context.fillStyle = C.accent;
      for (let spark = 0; spark < 8; spark += 1) {
        const dir = -Math.PI * 0.8 + (spark / 7) * Math.PI * 1.1;
        const speed = 75 + (spark % 3) * 32;
        const sx = 148 + Math.cos(dir) * speed * sparkAge;
        const sy = line - 20 + Math.sin(dir) * speed * sparkAge + 140 * sparkAge * sparkAge;
        context.fillRect(Math.round(sx), Math.round(sy), 3, 3);
      }
      context.globalAlpha = 1;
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
    return { speed, seconds, t: Math.min(since, seconds), landed: since >= seconds };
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
    const x = 200;
    const head = line - 30;
    return (context, time) => {
      U.world(context, 0, 0, W, H, { theme: 'dusk', line, ground: true, seed: 4 });
      dashed(context, 24, head - base, W - 24, head - base, C.ink);
      label(context, referenceLabel, 28, head - 8 - base, C.ink, 'left');
      U.prop(context, 'coin', x, line - 22 - target, 16);
      label(context, `${target} px`, x - 18, head - target + 5, C.ink, 'right');
      const now = shot(time);
      const lift = now ? now.speed * now.t - (gravity * now.t * now.t) / 2 : 0;
      if (now && now.t > 0) {
        const apexT = Math.min(now.t, now.seconds / 2);
        context.fillStyle = C.accent;
        context.globalAlpha = 0.45;
        for (let step = 1; step <= 8; step += 1) {
          const st = (step / 8) * apexT;
          const sl = now.speed * st - (gravity * st * st) / 2;
          context.fillRect(x - 1, Math.round(line - 14 - sl), 2, 2);
        }
        context.globalAlpha = 1;
      }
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
      context.fillStyle = BACKING;
      context.globalAlpha = 0.35;
      context.fillRect(basket - 11, hand + 2, 22, line - hand - 4);
      context.globalAlpha = 1;
      context.fillStyle = C.ink;
      context.fillRect(basket - 14, hand - 1, 28, 3);
      context.fillRect(basket - 13, hand, 3, line - hand);
      context.fillRect(basket + 10, hand, 3, line - hand);
      context.fillRect(basket - 13, line - 3, 26, 3);
      context.fillStyle = C.accent;
      context.fillRect(basket - 14, hand - 1, 28, 2);
      label(context, `${target} px`, basket, hand - 10, C.ink);
      const now = shot(time);
      const throwing = now != null && now.t < 0.16;
      U.shadow(context, start - 14, line);
      U.hero(context, start - 14, line + 2, { h: 30, color: C.accent, face: 1, lean: throwing ? 0.22 : 0 });
      landings(context, Boolean(now?.landed));
      if (!now) return;
      const along = now.speed / Math.SQRT2;
      context.fillStyle = C.yellow;
      context.globalAlpha = 0.5;
      const dots = Math.min(18, Math.floor(now.t / 0.05));
      for (let step = 1; step <= dots; step += 1) {
        const dt = step * 0.05;
        const dx = start + along * dt;
        const dy = hand - (along * dt - (gravity * dt * dt) / 2);
        context.fillRect(Math.round(dx) - 1, Math.round(dy) - 1, 3, 3);
      }
      context.globalAlpha = 1;
      const bx = Math.round(start + along * now.t);
      const by = Math.round(hand - (along * now.t - (gravity * now.t * now.t) / 2));
      context.fillStyle = C.accent;
      context.fillRect(bx - 4, by - 4, 8, 8);
      context.fillStyle = C.yellow;
      context.fillRect(bx - 3, by - 3, 6, 6);
      context.fillStyle = C.ink;
      context.fillRect(bx - 2, by - 2, 2, 2);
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
    if (moving) {
      const ratio = 1 - now.t / now.seconds;
      context.fillStyle = C.ink;
      context.globalAlpha = 0.55 * ratio;
      context.fillRect(Math.round(start), line - 1, Math.max(0, Math.round(x - start - 8)), 2);
      for (let flake = 0; flake < 4; flake += 1) {
        const lag = ((time * 40 + flake * 7) % 18) * ratio;
        context.fillRect(Math.round(x - 10 - lag), Math.round(line - 2 - (flake % 2) * 3 - lag * 0.25), 2, 2);
      }
      context.globalAlpha = 1;
    }
    U.shadow(context, x, line);
    U.hero(context, x, line + 2, { h: 30, color: C.accent, face: 1, lean: moving ? -0.14 : 0, sx: moving ? 1.08 : 1, sy: moving ? 0.94 : 1 });
  };
}

/**
 * Mounts any lesson's real interactive demo simulation inside a Daily round viewport,
 * passing live pointer position/clicks into the demo and disposing cleanly on round exit.
 */
export async function mountDailyDemo(
  canvas: HTMLCanvasElement,
  slug: string,
  scripts: string,
): Promise<{ play: (active: boolean) => void; restart: () => void; stop: () => void; interactive: boolean; paused: () => boolean } | null> {
  const engine = await loadEngine(...scripts.split(' ').filter(Boolean));
  const definition = engine.defs[slug] as
    | (typeof engine.defs)[string] & {
        prepare?: (params: Record<string, unknown>) => void;
        dispose?: (state: unknown) => void;
        play?: { controls?: string };
        tip?: string;
      }
    | undefined;
  if (!definition) return null;

  const context = canvas.getContext('2d')!;
  const width = engine.U.W;
  const height = definition.h ?? 300;
  const params = Object.fromEntries(definition.params.map(({ k, v }) => [k, v]));
  definition.prepare?.(params);

  const mouse = { x: -1, y: -1, down: false, clicked: false, inside: false };
  const input = { keys: new Set<string>(), pressed: new Set<string>(), mouse, auto: true };
  let state = definition.init(params);
  let frame = 0;
  let previous = 0;
  let accumulator = 0;
  let playing = true;
  let stopped = false;

  const fit = () => {
    const css = canvas.clientWidth || width;
    const scale = Math.min(2, Math.max(0.65, (css * (window.devicePixelRatio || 1)) / width));
    const w = Math.round(width * scale);
    const h = Math.round(height * scale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    context.setTransform(w / width, 0, 0, h / height, 0, 0);
  };
  fit();
  const resize = new ResizeObserver(() => {
    fit();
    if (!playing) drawFrame();
  });
  resize.observe(canvas);

  const mapPoint = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    mouse.x = ((event.clientX - rect.left) / rect.width) * width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * height;
  };
  const onMove = (event: PointerEvent) => {
    mouse.inside = true;
    mapPoint(event);
  };
  const onDown = (event: PointerEvent) => {
    mouse.inside = true;
    mouse.down = true;
    mouse.clicked = true;
    mapPoint(event);
  };
  const onUp = () => {
    mouse.down = false;
  };
  const onLeave = () => {
    mouse.inside = false;
    mouse.down = false;
  };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointerleave', onLeave);

  const STEP = 1 / 60;
  const drawFrame = () => {
    engine._mouse = mouse;
    definition.draw(context, state, params, width, height, input);
  };

  // Warm up briefly so the very first visible frame is mid-action instead of static/blank.
  const t0 = performance.now();
  engine._mouse = mouse;
  for (let elapsed = 0; elapsed < 0.8 && performance.now() - t0 < 24; elapsed += STEP) {
    definition.update(state, STEP, params, input);
  }
  drawFrame();

  const tick = (now: number) => {
    if (stopped || !playing) return;
    frame = requestAnimationFrame(tick);
    const dt = previous ? Math.min((now - previous) / 1000, 0.1) : STEP;
    previous = now;
    accumulator += dt;
    engine._mouse = mouse;
    for (; accumulator >= STEP; accumulator -= STEP) {
      definition.update(state, STEP, params, input);
      mouse.clicked = false;
      input.pressed.clear();
    }
    definition.draw(context, state, params, width, height, input);
  };

  const play = (active: boolean) => {
    if (stopped) return;
    playing = active;
    cancelAnimationFrame(frame);
    if (playing) {
      previous = 0;
      frame = requestAnimationFrame(tick);
    }
  };

  const restart = () => {
    if (stopped) return;
    definition.dispose?.(state);
    state = definition.init(params);
    accumulator = 0;
    drawFrame();
  };

  const stop = () => {
    stopped = true;
    playing = false;
    cancelAnimationFrame(frame);
    resize.disconnect();
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('pointerleave', onLeave);
    definition.dispose?.(state);
  };

  play(true);
  return {
    play,
    restart,
    stop,
    interactive: Boolean(definition.tip || definition.play),
    paused: () => !playing,
  };
}
