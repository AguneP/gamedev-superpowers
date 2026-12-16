import type { PixelKit } from '../pixel-kit';
import { type PixelScene, mountPixelCanvas } from './pixel-canvas';

const SPEED = 150;
const SCROLL_BOOST = 0.35;
const MAX_BOOST = 420;
const GRAVITY = 1350;
const JUMP_SPEED = 430;
const ROBOT_POSITION = 0.3;
const ROBOT_HEIGHT = 30;
const STRIDE = 0.075;
const CRATE_SPACING = 520;
const CRATE_HEIGHT = 22;
const COIN_OFFSETS = [-56, -28, 0, 28, 56];
const SCENERY_TILE = 1400;
const GROUND_TILE = 640;
const SOIL_DEPTH = 120;
const FADE_DEPTH = 64;
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const BURIED = ['rock', 'key', 'rock', 'heart', 'rock', 'chest', 'rock', 'coin', 'rock', 'sword'];
const BURIED_SPACING = 190;

const wrap = (value: number, length: number) => ((value % length) + length) % length;

function createFade(context: CanvasRenderingContext2D) {
  const tile = document.createElement('canvas');
  tile.width = 4;
  tile.height = FADE_DEPTH / 2;
  const paint = tile.getContext('2d')!;
  for (let y = 0; y < tile.height; y += 1) {
    for (let x = 0; x < 4; x += 1) {
      if ((y + 1) / tile.height > (DITHER[(y % 4) * 4 + x] + 0.5) / 16) paint.fillRect(x, y, 1, 1);
    }
  }
  return context.createPattern(tile, 'repeat')!;
}

function drawBird(context: CanvasRenderingContext2D, x: number, y: number, flap: number) {
  const lift = Math.round(Math.sin(flap) * 2) * 2;
  context.fillRect(x, y, 2, 2);
  context.fillRect(x - 4, y - lift, 4, 2);
  context.fillRect(x + 2, y - lift, 4, 2);
}

function createHorizon(kit: PixelKit, canvas: HTMLCanvasElement, floor: HTMLElement): PixelScene {
  const theme = kit.themes.dawn;
  const soil = theme.ground[4];
  const fade = createFade(canvas.getContext('2d')!);
  let time = 0;
  let camera = 0;
  let boost = 0;
  let altitude = 0;
  let velocity = 0;
  let previousScroll = scrollY;

  const jump = () => {
    if (altitude === 0) velocity = JUMP_SPEED;
  };
  canvas.parentElement!.addEventListener('pointerdown', (event) => {
    if (!(event.target as Element).closest('a, button, input, [data-playground]')) jump();
  });

  const eachVisible = (spacing: number, width: number, position: number, paint: (x: number, index: number) => void) => {
    const first = Math.floor((camera - position) / spacing) - 1;
    const count = Math.ceil(width / spacing) + 3;
    for (let index = first; index < first + count; index += 1) paint(index * spacing - camera + position, index);
  };

  return {
    update(dt) {
      boost = Math.max(boost * Math.exp(-3 * dt), Math.min(Math.abs(scrollY - previousScroll) / dt, MAX_BOOST / SCROLL_BOOST) * SCROLL_BOOST);
      previousScroll = scrollY;
      const speed = SPEED + boost;
      time += dt;
      camera += speed * dt;
      velocity -= GRAVITY * dt;
      altitude = Math.max(0, altitude + velocity * dt);
      if (altitude === 0) velocity = 0;
      const untilCrate = CRATE_SPACING - wrap(camera, CRATE_SPACING);
      if (untilCrate < (speed * JUMP_SPEED) / GRAVITY) jump();
    },

    draw(context, width, height) {
      const line = floor.offsetTop;
      const robotX = Math.round(width * ROBOT_POSITION);

      context.clearRect(0, 0, width, height);
      kit.world(context, 0, 0, width, line, { theme: 'dawn', line, camera: camera * 0.3, seed: 4, tile: SCENERY_TILE / 2 });

      for (let index = 0; index < 6; index += 1) {
        const size = 90 + kit.hash(index, 1) * 130;
        const x = wrap(kit.hash(index, 2) * (width + 400) + time * -(4 + index), width + 400) - 200;
        kit.cloud(context, x, line * (0.12 + kit.hash(index, 3) * 0.3), size, theme.cloud!, index);
      }

      context.fillStyle = kit.C.ink;
      for (let index = 0; index < 7; index += 1) {
        const x = wrap(time * 34 + kit.hash(index, 5) * 170 - 60, width + 240) - 60;
        drawBird(context, Math.round(x), Math.round(line * 0.36 + kit.hash(index, 6) * 60 + Math.sin(time + index) * 6), time * 9 + index);
      }

      context.fillStyle = soil;
      context.fillRect(0, line, width, height - line);
      for (let x = -wrap(camera, GROUND_TILE); x < width; x += GROUND_TILE) {
        kit.platform(context, Math.round(x / 2) * 2, line, GROUND_TILE, SOIL_DEPTH, { open: true });
      }
      eachVisible(BURIED_SPACING, width, 0, (x, index) => {
        const depth = SOIL_DEPTH * 0.7 + kit.hash(index, 8) * Math.max(0, height - line - SOIL_DEPTH - FADE_DEPTH);
        kit.prop(context, BURIED[wrap(index, BURIED.length)], x, line + depth, 18, { alpha: 0.55 });
      });

      eachVisible(CRATE_SPACING, width, robotX, (x) => {
        kit.prop(context, 'crate', x, line + 2, CRATE_HEIGHT);
        for (const offset of COIN_OFFSETS) {
          const passed = robotX - (x + offset);
          const lift = 78 - (offset / 14) ** 2 * 2 + Math.max(0, passed) * 0.6;
          const alpha = Math.max(0, 1 - Math.max(0, passed) / 40);
          if (alpha > 0) kit.prop(context, 'coin', x + offset, line - lift, 12, { alpha });
        }
      });

      const stretch = Math.max(-1, Math.min(1, velocity / JUMP_SPEED)) * (altitude > 0 ? 0.14 : 0);
      kit.shadow(context, robotX, line, altitude);
      kit.hero(context, robotX, line + 2 - altitude, {
        h: ROBOT_HEIGHT,
        color: kit.C.accent,
        run: camera * STRIDE,
        air: altitude > 0,
        sx: 1 - Math.abs(stretch),
        sy: 1 + Math.abs(stretch),
      });

      context.save();
      context.globalCompositeOperation = 'destination-out';
      context.translate(0, height - FADE_DEPTH);
      context.scale(2, 2);
      context.fillStyle = fade;
      context.fillRect(0, 0, width / 2, FADE_DEPTH / 2);
      context.restore();
    },
  };
}

export function mountHorizon(canvas: HTMLCanvasElement) {
  const floor = canvas.parentElement!.querySelector<HTMLElement>('[data-floor]')!;
  mountPixelCanvas(canvas, (kit) => createHorizon(kit, canvas, floor));
}
