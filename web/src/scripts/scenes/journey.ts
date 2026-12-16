import { mountPixelCanvas } from './pixel-canvas';

const SECONDS_PER_STAGE = 4.5;
const ROBOT_HEIGHT = 30;
const GROUND_LINE = 0.8;
const DRIFT = 12;
const CAMERA_TRAVEL = 160;
const STRIDE = 0.075;
const HOP_HEIGHT = 26;

export function mountJourney(root: HTMLElement) {
  const cards = [...root.querySelectorAll<HTMLElement>('[data-stage-scene]')];
  let time = 0;
  let previous = performance.now();

  const stagesPassed = () => {
    const now = performance.now();
    if (now - previous > 4) {
      time += Math.min((now - previous) / 1000, 0.1);
      previous = now;
    }
    return time / SECONDS_PER_STAGE;
  };
  const clock = () => stagesPassed() % cards.length;

  // The camera speeds up during a visit and eases back to its drift.
  const visits = (index: number) => {
    const since = stagesPassed() - index;
    if (since < 0) return 0;
    const laps = Math.floor(since / cards.length);
    const within = Math.min(since - laps * cards.length, 1);
    return laps + within * within * (3 - 2 * within);
  };

  cards.forEach((card, index) => {
    mountPixelCanvas(card.querySelector('canvas')!, (kit) => ({
      update() {
        card.toggleAttribute('data-visiting', Math.floor(clock()) === index);
      },
      draw(context, width, height) {
        const line = Math.round((height * GROUND_LINE) / 2) * 2;
        const progress = clock() - index;
        const visiting = progress >= 0 && progress < 1;
        const camera = time * DRIFT + visits(index) * CAMERA_TRAVEL;
        kit.world(context, 0, 0, width, height, { theme: card.dataset.stageScene!, line, camera, seed: index + 2, ground: true });
        if (!visiting) return;

        const travelled = progress * (width + ROBOT_HEIGHT * 2);
        const hop = Math.max(0, Math.sin(((progress - 0.42) / 0.18) * Math.PI)) * Number(progress > 0.42 && progress < 0.6) * HOP_HEIGHT;
        kit.shadow(context, travelled - ROBOT_HEIGHT, line, hop);
        kit.hero(context, travelled - ROBOT_HEIGHT, line + 2 - hop, {
          h: ROBOT_HEIGHT,
          color: kit.C.accent,
          run: travelled * STRIDE,
          air: hop > 0,
        });
      },
    }));
  });
}
