import { mountPixelCanvas } from './pixel-canvas';

const FIREFLIES = 16;
const SCENERY_TILE = 1400;
const ROBOT_HEIGHT = 30;
const FPS = 30;
const MOON_MIN_WIDTH = 900;

export function mountCamp(canvas: HTMLCanvasElement) {
  mountPixelCanvas(canvas, (kit) => {
    let time = 0;
    return {
      update(dt) {
        time += dt;
      },
      draw(context, width, height) {
        const line = height - 56;
        const fire = Math.round(width / 2);
        kit.world(context, 0, 0, width, height, { theme: 'night', line, camera: time * 6, seed: 7, tile: SCENERY_TILE / 2, sun: width >= MOON_MIN_WIDTH });
        for (let x = 0; x < width; x += 640) kit.platform(context, x, line, 640, height - line, { open: true });

        kit.glow(context, fire, line - 10, 130 + Math.sin(time * 7) * 5, kit.C.accent, 0.4);
        for (const [offset, size] of [[-250, 64], [-205, 44], [214, 52], [262, 72]]) kit.prop(context, 'tree', fire + offset, line + 2, size, { color: kit.themes.night.ground[1] });
        kit.prop(context, 'chestOpen', fire + 92, line + 2, 20);
        kit.prop(context, 'rock', fire - 18, line + 4, 10);
        kit.prop(context, 'rock', fire + 18, line + 4, 10);
        kit.torch(context, fire, line + 8, time, 1.6);

        const breath = Math.sin(time * 2.2) * 0.03;
        kit.shadow(context, fire - 62, line);
        kit.hero(context, fire - 62, line + 2, { h: ROBOT_HEIGHT, color: kit.C.accent, sx: 1 - breath, sy: 1 + breath });

        for (let index = 0; index < FIREFLIES; index += 1) {
          const x = fire + (kit.hash(index, 1) - 0.5) * 760 + Math.sin(time * 0.6 + index * 2) * 24;
          const y = line - 14 - kit.hash(index, 2) * 100 + Math.sin(time * 0.9 + index) * 12;
          context.globalAlpha = 0.35 + 0.65 * Math.max(0, Math.sin(time * 2 + index * 1.7));
          context.fillStyle = kit.C.accent;
          context.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, 2, 2);
        }
        context.globalAlpha = 1;
      },
    };
  }, FPS);
}
