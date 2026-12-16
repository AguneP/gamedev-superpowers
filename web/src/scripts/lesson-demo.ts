import { loadEngine, prefersReducedMotion } from './pixel-kit';

const STEP = 1 / 60;
const MAX_FRAME = 0.1;
const STILL_TIME = 2;
const TIMER_SLACK = 2;

export function mountLessonDemo(canvas: HTMLCanvasElement) {
  let play: ((visible: boolean) => void) | undefined;
  let visible = false;
  let started = false;

  const start = async () => {
    const engine = await loadEngine(canvas.dataset.module!);
    const definition = engine.defs[canvas.dataset.demo!];
    const context = canvas.getContext('2d')!;
    const width = engine.U.W;
    const height = definition.h ?? 300;
    const scale = Math.min(Math.max((canvas.clientWidth * devicePixelRatio) / width, 1), 2);
    const params = Object.fromEntries(definition.params.map(({ k, v }) => [k, v]));
    const mouse = { x: -1, y: -1, down: false, clicked: false, inside: false };
    const input = { keys: new Set(), pressed: new Set(), mouse, auto: true };
    const state = definition.init(params);
    let frame = 0;
    let previous = 0;
    let accumulator = 0;

    canvas.width = width * scale;
    canvas.height = height * scale;
    context.scale(scale, scale);

    const advance = (seconds: number) => {
      engine._mouse = mouse;
      accumulator += seconds;
      for (; accumulator >= STEP; accumulator -= STEP) definition.update(state, STEP, params, input);
      definition.draw(context, state, params, width, height, input);
    };

    const interval = canvas.dataset.rate ? 1000 / Number(canvas.dataset.rate) : 0;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - previous < interval - TIMER_SLACK) return;
      advance(Math.min((now - previous) / 1000, MAX_FRAME));
      previous = now;
    };

    if (prefersReducedMotion()) return advance(STILL_TIME);

    play = (shouldPlay) => {
      cancelAnimationFrame(frame);
      if (!shouldPlay) return;
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    };
    play(visible);
  };

  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      play?.(visible);
      if (!visible || started) return;
      started = true;
      start().catch(console.error);
    },
    { rootMargin: '200px' },
  ).observe(canvas);
}
