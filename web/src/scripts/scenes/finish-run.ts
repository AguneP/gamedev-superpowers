import { mountPixelCanvas } from './pixel-canvas';

const GROUND_LINE = 0.8;
const HERO_HEIGHT = 34;
const FLAG_HEIGHT = 44;
const FLAG_PLACE = 0.72;
const FLAG_GAP = 30;
const RUN_SPEED = 260;
const STRIDE = 0.075;
const HOP_HEIGHT = 16;
const HOPS_PER_SECOND = 1.6;
const CONFETTI = 60;
const CONFETTI_SECONDS = 2.6;
const CONFETTI_SIZE = 4;
const GRAVITY = 190;

/** The hero runs up to the flag. With data-won on the canvas, they jump and confetti falls. */
export function mountFinishRun(canvas: HTMLCanvasElement) {
  mountPixelCanvas(canvas, (kit) => {
    const colors = [kit.C.accent, kit.C.good, kit.C.yellow, kit.C.blue, kit.C.ink];
    let time = 0;
    let arrived = 0;
    return {
      update(dt) {
        time += dt;
      },
      draw(context, width, height) {
        if (!width || !height) return;
        const line = Math.round((height * GROUND_LINE) / 2) * 2;
        const flagX = width * FLAG_PLACE;
        const goal = flagX - FLAG_GAP;
        const x = Math.min(goal, time * RUN_SPEED - HERO_HEIGHT);
        const there = x === goal;
        if (there && !arrived) arrived = time;
        const won = canvas.dataset.won !== undefined && there;
        const since = time - arrived;
        const hop = won ? Math.abs(Math.sin(since * Math.PI * HOPS_PER_SECOND)) * HOP_HEIGHT : 0;

        kit.world(context, 0, 0, width, height, {
          theme: canvas.dataset.worldTheme!,
          line,
          camera: 0,
          seed: Number(canvas.dataset.worldSeed),
          ground: true,
        });
        kit.prop(context, 'flag', flagX, line, FLAG_HEIGHT);
        kit.shadow(context, x, line, hop);
        kit.hero(context, x, line + 2 - hop, { h: HERO_HEIGHT, color: kit.C.accent, run: there ? 0 : x * STRIDE, air: hop > 2 });

        if (!won || since > CONFETTI_SECONDS) return;
        for (let i = 0; i < CONFETTI; i++) {
          const angle = -Math.PI * (0.2 + 0.6 * kit.hash(i, 1));
          const speed = 90 + 150 * kit.hash(i, 2);
          const px = flagX + Math.cos(angle) * speed * since;
          const py = line - FLAG_HEIGHT + Math.sin(angle) * speed * since + (GRAVITY * since * since) / 2;
          if (py > line) continue;
          context.fillStyle = colors[i % colors.length];
          context.fillRect(Math.round(px / 2) * 2, Math.round(py / 2) * 2, CONFETTI_SIZE, CONFETTI_SIZE);
        }
      },
    };
  });
}
