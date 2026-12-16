import type { Palette } from './scene';

const BODY = [
  '..wwwwwwww..',
  '.wwwwwwwwws.',
  '.wkkkkkkkks.',
  '.wkkkokkoks.',
  '.wkkkokkoks.',
  '.wkkkkkkkks.',
  '.wwwwwwwwss.',
  '..ssssssss..',
  '...oooood...',
  '..ooooooodd.',
  '..ooooooodd.',
  '...oooood...',
];

const LEGS = [
  ['...oo..dd...', '..oo....dd..', '..o......d..'],
  ['...oo.dd....', '...oo.dd....', '...o..d.....'],
  ['....dooo....', '...dd.oo....', '...d..o.....'],
  ['...oo.dd....', '...oo.dd....', '...o..d.....'],
];

const COLORS: Record<string, keyof Palette> = {
  w: 'hero-light',
  s: 'hero-shade',
  k: 'hero-visor',
  o: 'hero-accent',
  d: 'hero-accent-shade',
};

const WIDTH = BODY[0].length;
const HEIGHT = BODY.length + LEGS[0].length;
const frames = new WeakMap<Palette, HTMLCanvasElement[]>();

function paintFrames(palette: Palette) {
  return LEGS.map((legs) => {
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const context = canvas.getContext('2d')!;
    [...BODY, ...legs].forEach((row, y) => {
      [...row].forEach((key, x) => {
        if (!COLORS[key]) return;
        context.fillStyle = palette[COLORS[key]];
        context.fillRect(x, y, 1, 1);
      });
    });
    return canvas;
  });
}

interface Pose {
  x: number;
  y: number;
  stride: number;
  stretch: number;
}

export function drawSprite(context: CanvasRenderingContext2D, palette: Palette, { x, y, stride, stretch }: Pose) {
  if (!frames.has(palette)) frames.set(palette, paintFrames(palette));
  const width = Math.round(WIDTH * (1 - stretch * 0.28));
  const height = Math.round(HEIGHT * (1 + stretch * 0.28));
  context.imageSmoothingEnabled = false;
  context.drawImage(frames.get(palette)![stride], x - Math.round(width / 2), y - height, width, height);
}
