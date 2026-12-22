import type { PixelKit } from '../pixel-kit';
import { platforms, wrap, LAP } from './level';
import type { Runner } from './runner';

/** The level is this many units wide on screen. The canvas has more pixels than that, so the art stays sharp. */
const VIEW = 280;
const GROUND_LINE = 0.74;
const RUNNER_POSITION = 0.3;
const HERO = 21;
const STRETCH = 0.28;
const DUST = '#f3e6bd';
const SPIKES = 12;
const STRIDE = 0.13;

const props = [
  { name: 'tree', at: 52, size: 30 },
  { name: 'crate', at: 88, size: 13 },
  { name: 'rock', at: 220, size: 9 },
  { name: 'barrel', at: 352, size: 13 },
  { name: 'tree', at: 400, size: 26 },
  { name: 'flag', at: 640, size: 18 },
  { name: 'crate', at: 596, size: 13 },
  { name: 'tree', at: 730, size: 30 },
];

export class Scene {
  private readonly context: CanvasRenderingContext2D;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly kit: PixelKit,
  ) {
    this.context = canvas.getContext('2d')!;
  }

  draw(runner: Runner, distance: number) {
    const { context, canvas, kit } = this;
    const { width, height } = canvas;
    const zoom = width / VIEW;
    const line = Math.round(height * GROUND_LINE);
    const { parallax, squash } = runner.techniques;
    const camera = Math.round((distance - VIEW * RUNNER_POSITION) * zoom);
    const x = (at: number) => Math.round(at * zoom) - camera;
    /** Calls `show` for every copy of a place in the level that is on screen. */
    const repeat = (start: number, length: number, show: (left: number) => void) => {
      const left = Math.round((wrap(start - camera / zoom + length) - length) * zoom);
      for (let copy = left; copy < width; copy += LAP * zoom) show(Math.round(copy));
    };

    kit.world(context, 0, 0, width, height, { theme: 'dusk', line, camera, seed: 3, parallax });
    platforms.forEach(({ start, end, top }, index) => {
      const next = platforms[(index + 1) % platforms.length];
      const gap = (index === platforms.length - 1 ? LAP : next.start) - end;
      repeat(end, gap, (left) => {
        kit.pit(context, left, line, gap * zoom, height - line);
        for (let spike = SPIKES * 0.8; spike < gap; spike += SPIKES) kit.prop(context, 'spikes', left + spike * zoom, height + 2, SPIKES * zoom);
      });
      repeat(start, end - start, (left) => kit.platform(context, left, line + top * zoom, (end - start) * zoom, height - line - top * zoom));
    });
    for (const { name, at, size } of props) {
      const ground = platforms.find(({ start, end }) => at >= start && at < end)!;
      repeat(at - size, size * 2, (left) => kit.prop(context, name, left + size * zoom, line + ground.top * zoom + 1, size * zoom));
    }

    context.fillStyle = DUST;
    for (const { x: at, y, life } of runner.particles) {
      const size = life > 0.25 ? 6 : 4;
      context.fillRect(x(at), Math.round(line + y * zoom) - size, size, size);
    }

    const stretch = squash ? runner.stretch * STRETCH : 0;
    if (runner.grounded) kit.shadow(context, x(runner.x), line + runner.y * zoom, 0, 34);
    kit.hero(context, x(runner.x), line + runner.y * zoom + 2, {
      h: HERO * zoom,
      color: kit.C.accent,
      run: runner.grounded ? distance * STRIDE : undefined,
      air: !runner.grounded,
      hurt: runner.fallen,
      sx: 1 - stretch,
      sy: 1 + stretch,
    });
  }
}
