import { loadEngine } from './pixel-kit';

const STEP = 1 / 60;
const MAX_FRAME = 0.1;
const MIN_SCALE = 0.5;
const TIMER_SLACK = 2;
const POSTER_WARMUP_SECONDS = 1.0;
const POSTER_BUDGET_MS = 28;

export function mountLessonDemo(canvas: HTMLCanvasElement) {
  const posterOnly = canvas.dataset.poster === 'true';
  const trigger = canvas.closest<HTMLElement>('a, li') ?? canvas;
  let play: ((shouldPlay: boolean) => void) | undefined;
  let visible = false;
  let hovered = false;
  let started = false;

  const shouldAnimate = () => visible && (!posterOnly || hovered);

  const start = async () => {
    const engine = await loadEngine(...canvas.dataset.scripts!.split(' '));
    const definition = engine.defs[canvas.dataset.demo!];
    if (!definition) return;
    const context = canvas.getContext('2d')!;
    const width = engine.U.W;
    const height = definition.h ?? 300;
    const scale = Math.min(Math.max((canvas.clientWidth * devicePixelRatio) / width, MIN_SCALE), 2);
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

    // Draw one crisp poster frame immediately (capped so a grid of cards never janks)
    const t0 = performance.now();
    engine._mouse = mouse;
    for (let elapsed = 0; elapsed < POSTER_WARMUP_SECONDS && performance.now() - t0 < POSTER_BUDGET_MS; elapsed += STEP) {
      definition.update(state, STEP, params, input);
    }
    definition.draw(context, state, params, width, height, input);

    const interval = canvas.dataset.rate ? 1000 / Number(canvas.dataset.rate) : 0;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - previous < interval - TIMER_SLACK) return;
      advance(Math.min((now - previous) / 1000, MAX_FRAME));
      previous = now;
    };

    play = (active) => {
      cancelAnimationFrame(frame);
      if (!active) return;
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    };
    play(shouldAnimate());
  };

  if (posterOnly) {
    const enter = () => {
      hovered = true;
      play?.(shouldAnimate());
    };
    const leave = () => {
      hovered = false;
      play?.(false);
    };
    trigger.addEventListener('pointerenter', enter);
    trigger.addEventListener('pointerleave', leave);
    trigger.addEventListener('focusin', enter);
    trigger.addEventListener('focusout', leave);
  }

  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      play?.(shouldAnimate());
      if (!visible || started) return;
      started = true;
      start().catch(console.error);
    },
    { rootMargin: '160px' },
  ).observe(canvas);
}
