import { LAP, platforms, wrap } from './level';
import type { Runner } from './runner';
import { drawSprite } from './sprite';

const TILE = 512;
const GROUND_LINE = 0.7;
const RUNNER_POSITION = 0.3;
const SKY_STEPS = 14;

const SCENE_COLORS = [
  'sky-top', 'sky-high', 'sky-low', 'sky-horizon', 'sun', 'ridge-far', 'ridge-near', 'tree', 'tree-shade',
  'grass', 'grass-shade', 'rock', 'rock-light', 'rock-shade', 'dust',
  'hero-light', 'hero-shade', 'hero-visor', 'hero-accent', 'hero-accent-shade',
] as const;

export type Palette = Record<(typeof SCENE_COLORS)[number], string>;

interface Layer {
  image: HTMLCanvasElement;
  period: number;
  depth: number;
}

export function readPalette(element: Element): Palette {
  const style = getComputedStyle(element);
  return Object.fromEntries(
    SCENE_COLORS.map((name) => [name, style.getPropertyValue(`--scene-${name}`).trim()]),
  ) as Palette;
}

function hash(value: number) {
  const noise = Math.sin(value * 127.1) * 43758.5453;
  return noise - Math.floor(noise);
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, context: canvas.getContext('2d')! };
}

function paintSky(width: number, height: number, palette: Palette) {
  const { canvas, context } = createCanvas(width, height);
  const bands = [palette['sky-top'], palette['sky-high'], palette['sky-low'], palette['sky-horizon']];
  const horizon = height * GROUND_LINE;
  const sun = { x: Math.round(width * 0.74), y: Math.round(horizon * 0.56), radius: Math.round(height * 0.13) };

  for (let step = 0; step < SKY_STEPS; step += 1) {
    const position = (step / (SKY_STEPS - 1)) * (bands.length - 1);
    const band = Math.floor(position);
    const top = Math.round((horizon * step) / SKY_STEPS);
    context.fillStyle = bands[band];
    context.fillRect(0, top, width, height - top);
    context.globalAlpha = position - band;
    context.fillStyle = bands[Math.min(band + 1, bands.length - 1)];
    context.fillRect(0, top, width, height - top);
    context.globalAlpha = 1;
  }

  context.fillStyle = palette.sun;
  for (let y = -sun.radius; y <= sun.radius; y += 1) {
    const half = Math.round(Math.sqrt(sun.radius ** 2 - y ** 2));
    context.fillRect(sun.x - half, sun.y + y, half * 2, 1);
  }
  return canvas;
}

function paintRidge(height: number, base: number, amplitude: number, seed: number, color: string) {
  const { canvas, context } = createCanvas(TILE, height);
  context.fillStyle = color;
  for (let x = 0; x < TILE; x += 1) {
    const angle = (x / TILE) * Math.PI * 2;
    const shape =
      Math.sin(angle * 3 + seed) * 0.5 +
      Math.sin(angle * 7 + seed * 2.3) * 0.28 +
      Math.sin(angle * 17 + seed * 4.1) * 0.14;
    const top = Math.round(height * base - (shape * 0.5 + 0.5) * height * amplitude);
    context.fillRect(x, top, 1, height - top);
  }
  return canvas;
}

function paintTrees(height: number, palette: Palette) {
  const { canvas, context } = createCanvas(TILE, height);
  const base = Math.round(height * 0.78);
  context.fillStyle = palette['tree-shade'];
  context.fillRect(0, base, TILE, height - base);

  for (let x = 6; x < TILE - 12; x += 7 + Math.floor(hash(x) * 11)) {
    const treeHeight = 14 + Math.floor(hash(x + 0.5) * height * 0.22);
    for (let row = 0; row < treeHeight; row += 1) {
      const taper = (row / treeHeight) * 6;
      const half = Math.max(0, Math.round(taper - ((row % 5) / 5) * 1.6));
      const y = base - treeHeight + row;
      context.fillStyle = palette.tree;
      context.fillRect(x - half, y, half * 2 + 1, 1);
      context.fillStyle = palette['tree-shade'];
      context.fillRect(x + 1, y, half, 1);
    }
  }
  return canvas;
}

function paintGround(height: number, palette: Palette) {
  const { canvas, context } = createCanvas(LAP, height);
  const line = Math.round(height * GROUND_LINE);

  for (const { start, end, top } of platforms) {
    const surface = line + top;
    const depth = height - surface;
    context.fillStyle = palette.rock;
    context.fillRect(start, surface, end - start, depth);
    context.fillStyle = palette['rock-shade'];
    context.fillRect(start, surface + Math.round(depth * 0.55), end - start, depth);
    context.fillRect(start, surface, 2, depth);
    context.fillRect(end - 2, surface, 2, depth);
    context.fillStyle = palette['rock-light'];
    for (let x = start + 8; x < end - 12; x += 14 + Math.floor(hash(x) * 26)) {
      context.fillRect(x, surface + 7 + Math.floor(hash(x + 0.5) * depth * 0.3), 3 + Math.floor(hash(x + 2) * 4), 1);
    }
    for (let x = start; x < end; x += 1) {
      const edge = Math.min(x - start, end - 1 - x);
      context.fillStyle = palette['grass-shade'];
      context.fillRect(x, surface, 1, 3 + Math.floor(hash(x) * 3));
      context.fillStyle = palette.grass;
      context.fillRect(x, surface, 1, 2);
      if (hash(x + 7) > 0.86 && edge > 2) context.fillRect(x, surface - 1 - Math.floor(hash(x + 3) * 2), 1, 2);
    }
  }
  return canvas;
}

export class Scene {
  private readonly context: CanvasRenderingContext2D;
  private sky!: HTMLCanvasElement;
  private layers: Layer[] = [];

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly palette: Palette,
  ) {
    this.context = canvas.getContext('2d')!;
  }

  resize(width: number, height: number) {
    if (this.canvas.width === width && this.canvas.height === height) return;
    this.canvas.width = width;
    this.canvas.height = height;
    this.sky = paintSky(width, height, this.palette);
    this.layers = [
      { image: paintRidge(height, 0.66, 0.3, 1.2, this.palette['ridge-far']), period: TILE, depth: 0.08 },
      { image: paintRidge(height, 0.74, 0.2, 4.4, this.palette['ridge-near']), period: TILE, depth: 0.2 },
      { image: paintTrees(height, this.palette), period: TILE, depth: 0.45 },
      { image: paintGround(height, this.palette), period: LAP, depth: 1 },
    ];
  }

  draw(runner: Runner, distance: number) {
    const { context, canvas, palette } = this;
    const camera = distance - Math.round(canvas.width * RUNNER_POSITION);
    const line = Math.round(canvas.height * GROUND_LINE);

    context.drawImage(this.sky, 0, 0);
    for (const { image, period, depth } of this.layers) {
      const speed = runner.techniques.parallax ? depth : 1;
      for (let x = -Math.round(wrap(camera * speed, period)); x < canvas.width; x += period) {
        context.drawImage(image, x, 0);
      }
    }

    context.fillStyle = palette.dust;
    for (const { x, y, life } of runner.particles) {
      const size = life > 0.25 ? 2 : 1;
      context.fillRect(Math.round(x - camera), Math.round(line + y), size, size);
    }

    drawSprite(context, palette, {
      x: Math.round(runner.x - camera),
      y: Math.round(line + runner.y),
      stride: runner.grounded ? Math.floor(distance / 9) % 4 : 1,
      stretch: runner.techniques.squash ? runner.stretch : 0,
    });
  }
}
